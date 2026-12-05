"""Package 6B P1 to P4 and A1: permission, MFA, grant removal (including a real
concurrent race), migration and audit content."""

from __future__ import annotations

import json
import threading
from io import StringIO
from unittest import mock

from django.core.cache import cache
from django.core.management import call_command
from django.db import connection, connections
from django.db.migrations.executor import MigrationExecutor

from apps.audit.models import AuditEvent
from apps.candidates.models import CandidateProfile
from apps.candidates.models import Skill as CandidateSkill
from apps.catalogue.models import Occupation, Skill
from apps.core.testing import ApiClient, TruncatingTestCase
from apps.identity.models import PlatformPermissionGrant
from apps.jobs.tests.helpers import member_client
from apps.tenancy.testing import (
    grant_manage_catalogue,
    grant_verify_employers,
    make_org,
    make_user,
    mfa_client,
    signed_in,
)

from .helpers import BASE, CatalogueTestCase

MANAGE = PlatformPermissionGrant.Permission.MANAGE_CATALOGUE
OCCUPATION_ID = "00000000-0000-0000-0000-000000000001"


def run(command, *args) -> str:
    out = StringIO()
    call_command(command, *args, stdout=out)
    return out.getvalue()


def routes(entry_id=OCCUPATION_ID):
    """(method, path, body) for every catalogue route."""
    return [
        ("get", f"{BASE}/occupations", None),
        ("post", f"{BASE}/occupations", {"name": "Synthetic Refused"}),
        ("get", f"{BASE}/skills/{entry_id}", None),
        ("patch", f"{BASE}/occupations/{entry_id}", {"revision": 1, "name": "X"}),
        ("post", f"{BASE}/occupations/{entry_id}/approve", {"revision": 1}),
        ("post", f"{BASE}/skills/{entry_id}/retire", {"revision": 1}),
        ("get", f"{BASE}/links", None),
        ("post", f"{BASE}/links", {"occupation_id": entry_id, "skill_id": entry_id}),
        ("get", f"{BASE}/links/{entry_id}", None),
        ("patch", f"{BASE}/links/{entry_id}", {"revision": 1, "basis": "x"}),
        ("post", f"{BASE}/links/{entry_id}/approve", {"revision": 1}),
    ]


def call(client, method, path, body):
    return getattr(client, method)(path, body) if body is not None else client.get(path)


class AccessTests(CatalogueTestCase):
    def test_p1_unauthorized_callers_refused_on_every_route(self):
        org = make_org("acme")
        admin_without_grant = mfa_client(make_user("plain@example.test", platform_admin=True))
        verifier = mfa_client(
            grant_verify_employers(make_user("verifier@example.test", platform_admin=True))
        )
        candidate = signed_in(make_user("candidate@example.test", candidate=True))
        callers = {
            "anonymous": (ApiClient(), 401, "not_authenticated"),
            "candidate": (candidate, 403, "permission_denied"),
            "employer owner": (member_client(org, "owner"), 403, "permission_denied"),
            "admin without grant": (admin_without_grant, 403, "permission_denied"),
            "verify_employers holder": (verifier, 403, "permission_denied"),
        }
        for name, (client, code, error) in callers.items():
            for method, path, body in routes():
                with self.subTest(caller=name, method=method, path=path):
                    self.assertError(call(client, method, path, body), code, error)
        self.assertFalse(Occupation.objects.exists())
        # Only writes by platform admins without the grant are audited (DEC-6B-2).
        denied = AuditEvent.objects.filter(event_type="catalogue.access_denied")
        writes = sum(1 for method, _, _ in routes() if method != "get")
        self.assertEqual(denied.count(), 2 * writes)
        self.assertEqual({e.metadata["reason"] for e in denied}, {"permission"})
        self.assertEqual({e.outcome for e in denied}, {"denied"})

    def test_p2_missing_mfa(self):
        no_mfa = signed_in(self.admin_user)
        for method, path, body in routes():
            with self.subTest(method=method, path=path):
                self.assertError(call(no_mfa, method, path, body), 403, "mfa_required")
        self.assertFalse(Occupation.objects.exists())

    def test_p3_removed_grant_takes_effect_in_open_session(self):
        entry = self.created("occupations", "Synthetic Keeper")
        run("revoke_platform_permission", "--email", self.admin_user.email, "--permission", MANAGE)
        for method, path, body in routes(entry["id"]):
            with self.subTest(method=method, path=path):
                self.assertError(call(self.admin, method, path, body), 403, "permission_denied")
        self.assertEqual(Occupation.objects.get().status, "draft")
        # Granting again restores access in the same session.
        run("grant_platform_permission", "--email", self.admin_user.email, "--permission", MANAGE)
        self.assertEqual(self.action("occupations", entry, "approve").status_code, 200)
        # Losing the platform-admin role makes the grant inert.
        self.admin_user.platform_role = ""
        self.admin_user.save(update_fields=["platform_role"])
        self.assertError(self.admin.get(f"{BASE}/occupations"), 403, "permission_denied")

    def test_p4_existing_admins_get_nothing_and_grants_are_explicit(self):
        run("provision_platform_admin", "--email", "fresh@example.test", "--name", "Fresh")
        fresh = type(self.admin_user).objects.get(email="fresh@example.test")
        self.assertFalse(PlatformPermissionGrant.objects.filter(user=fresh).exists())
        out = run("grant_platform_permission", "--email", fresh.email, "--permission", MANAGE)
        self.assertIn("Granted manage_catalogue", out)
        event = AuditEvent.objects.filter(event_type="platform_permission.granted").latest(
            "created_at"
        )
        self.assertEqual(event.metadata["permission"], MANAGE)
        self.assertEqual(event.target_user, fresh)

    def test_a1_audit_holds_catalogue_data_only_and_candidate_data_is_untouched(self):
        candidate_user = make_user("ada@example.test", candidate=True)
        profile = CandidateProfile.objects.create(
            user=candidate_user, target_role="synthetic  DATA analyst"
        )
        CandidateSkill.objects.create(profile=profile, name="pythn (self-taught)")
        before = list(CandidateSkill.objects.values_list("id", "name"))

        occupation = self.approved("occupations", "Synthetic Data Analyst")
        skill = self.approved("skills", "Pythn (self-taught)")
        link = self.link(occupation, skill).json()
        self.link_action(link, "approve")
        self.admin.patch(
            f"{BASE}/skills/{skill['id']}",
            {"revision": skill["revision"], "name": "Synthetic Python"},
        )
        self.action(
            "occupations", self.admin.get(f"{BASE}/occupations/{occupation['id']}").json(), "retire"
        )

        profile.refresh_from_db()
        self.assertEqual(profile.target_role, "synthetic  DATA analyst")
        self.assertEqual(list(CandidateSkill.objects.values_list("id", "name")), before)

        allowed = {
            "entry_type",
            "entry_id",
            "occupation_id",
            "skill_id",
            "from_status",
            "to_status",
            "changes",
            "reason",
        }
        events = AuditEvent.objects.filter(event_type__startswith="catalogue.")
        self.assertGreaterEqual(events.count(), 8)
        for event in events:
            with self.subTest(event=event.event_type):
                self.assertLessEqual(set(event.metadata), allowed)
                self.assertIsNone(event.organization)
                self.assertIsNone(event.target_user)
                dumped = json.dumps(event.metadata)
                self.assertNotIn("@", dumped)
                self.assertNotIn(str(candidate_user.id), dumped)
                self.assertNotIn(str(profile.id), dumped)


class GrantMigrationTests(TruncatingTestCase):
    """P4: identity.0005 and catalogue.0001 grant nothing and create no catalogue data."""

    def test_migrations_grant_nothing(self):
        executor = MigrationExecutor(connection)
        executor.migrate([("identity", "0004_platformpermissiongrant"), ("catalogue", None)])
        admin = make_user("existing-admin@example.test", platform_admin=True)
        grant_verify_employers(admin)
        executor = MigrationExecutor(connection)
        executor.loader.build_graph()
        executor.migrate(executor.loader.graph.leaf_nodes())
        self.assertEqual(
            list(PlatformPermissionGrant.objects.values_list("permission", flat=True)),
            ["verify_employers"],
        )
        self.assertFalse(Occupation.objects.exists())
        self.assertFalse(Skill.objects.exists())


class GrantRemovalConcurrencyTests(TruncatingTestCase):
    """P3: a catalogue write and the removal of the admin's grant are serialized on the
    admin's user row (6A review fix 1 pattern), with real transactions in both orders."""

    def setUp(self):
        super().setUp()
        cache.clear()
        self.admin_user = grant_manage_catalogue(
            make_user("curator@example.test", platform_admin=True)
        )
        self.admin = mfa_client(self.admin_user)

    def run_thread(self, fn):
        results, errors = {}, {}

        def wrap():
            try:
                results["value"] = fn()
            except Exception as exc:
                errors["value"] = exc
            finally:
                connections.close_all()

        thread = threading.Thread(target=wrap)
        thread.start()
        return thread, results, errors

    def pause_in(self, module, event_type):
        inside, release = threading.Event(), threading.Event()
        real = module.record

        def slow(kind, *args, **kwargs):
            if kind == event_type:
                inside.set()
                release.wait(10)
            return real(kind, *args, **kwargs)

        patcher = mock.patch.object(module, "record", side_effect=slow)
        patcher.start()
        self.addCleanup(patcher.stop)
        return inside, release

    def remove_grant(self):
        return run(
            "revoke_platform_permission", "--email", self.admin_user.email, "--permission", MANAGE
        )

    def create(self):
        response = self.admin.post(f"{BASE}/occupations", {"name": "Synthetic Raced"})
        return response.status_code, response.json()

    def test_removal_first_write_waits_then_denied_and_audited(self):
        from apps.identity.management.commands import revoke_platform_permission as command

        inside, release = self.pause_in(command, "platform_permission.revoked")
        removal, _, removal_errors = self.run_thread(self.remove_grant)
        self.assertTrue(inside.wait(10), removal_errors)
        attempt, results, errors = self.run_thread(self.create)
        attempt.join(1)
        self.assertTrue(attempt.is_alive(), "the write must wait for the grant removal")
        release.set()
        removal.join(10)
        attempt.join(10)
        self.assertEqual((errors, removal_errors), ({}, {}))
        code, body = results["value"]
        self.assertEqual((code, body["error"]["code"]), (403, "permission_denied"))
        self.assertFalse(Occupation.objects.exists())
        self.assertFalse(
            AuditEvent.objects.filter(event_type="catalogue.occupation.created").exists()
        )
        denied = AuditEvent.objects.get(event_type="catalogue.access_denied")
        self.assertEqual(
            (denied.actor_id, denied.metadata), (self.admin_user.id, {"reason": "permission"})
        )

    def test_write_first_removal_waits_and_change_stands(self):
        from apps.catalogue import services

        inside, release = self.pause_in(services, "catalogue.occupation.created")
        attempt, results, errors = self.run_thread(self.create)
        self.assertTrue(inside.wait(10), errors)
        removal, _, removal_errors = self.run_thread(self.remove_grant)
        removal.join(1)
        self.assertTrue(removal.is_alive(), "the grant removal must wait for the write")
        release.set()
        attempt.join(10)
        removal.join(10)
        self.assertEqual((errors, removal_errors), ({}, {}))
        self.assertEqual(results["value"][0], 201)
        self.assertEqual(Occupation.objects.get().name, "Synthetic Raced")
        self.assertFalse(PlatformPermissionGrant.objects.filter(user=self.admin_user).exists())
        self.assertEqual(self.admin.get(f"{BASE}/occupations").status_code, 403)


class DuplicateConcurrencyTests(TruncatingTestCase):
    """C4: two concurrent creations of the same name; the partial unique index lets
    exactly one succeed."""

    def test_c4_concurrent_duplicate_creation(self):
        cache.clear()
        # Two admins: writes by one admin are already serialized on that admin's row.
        clients = [
            mfa_client(
                grant_manage_catalogue(make_user(f"curator{i}@example.test", platform_admin=True))
            )
            for i in (1, 2)
        ]
        from apps.catalogue import services

        # Both requests pass the pre-check before either inserts its terms.
        barrier = threading.Barrier(2, timeout=10)
        real = services._conflicts

        calls = []

        def synchronized(*args, **kwargs):
            found = real(*args, **kwargs)
            calls.append(1)
            if len(calls) <= 2:  # the two pre-checks, not the 409 path's re-read
                barrier.wait()
            return found

        statuses = []

        def attempt(client):
            try:
                statuses.append(
                    client.post(f"{BASE}/skills", {"name": "Synthetic Race"}).status_code
                )
            finally:
                connections.close_all()

        with mock.patch.object(services, "_conflicts", side_effect=synchronized):
            threads = [threading.Thread(target=attempt, args=(c,)) for c in clients]
            for t in threads:
                t.start()
            for t in threads:
                t.join(20)
        self.assertEqual(sorted(statuses), [201, 409])
        self.assertEqual(Skill.objects.count(), 1)
