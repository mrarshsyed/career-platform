"""Package 6A (docs/package-6a/ACCEPTANCE_TESTS.md): A1 to A5, P1 and M1. Verifying or
revoking an employer needs a platform admin, MFA in the session and an explicit
``verify_employers`` grant."""

from __future__ import annotations

import json
from io import StringIO

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

from apps.audit.models import AuditEvent
from apps.core.testing import ApiClient, ApiTestCase, TruncatingTestCase
from apps.identity.models import PlatformPermissionGrant
from apps.jobs.tests.helpers import candidate_client, member_client
from apps.tenancy.models import Organization
from apps.tenancy.testing import (
    grant_verify_employers,
    make_org,
    make_user,
    mfa_client,
    signed_in,
)

VERIFY = PlatformPermissionGrant.Permission.VERIFY_EMPLOYERS


def run(command, *args) -> str:
    out = StringIO()
    call_command(command, *args, stdout=out)
    return out.getvalue()


class VerificationPermissionTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = make_org("acme")
        self.verifier_user = grant_verify_employers(
            make_user("verifier@example.test", platform_admin=True)
        )
        self.verifier = mfa_client(self.verifier_user)
        self.plain_user = make_user("plain-admin@example.test", platform_admin=True)
        self.plain = mfa_client(self.plain_user)

    def url(self, org=None):
        return f"/admin/organizations/{(org or self.org).id}/verification"

    def status(self):
        self.org.refresh_from_db()
        return self.org.verification_status

    def test_a1_authorized_admin_verifies_and_revokes_with_audit(self):
        listing = self.verifier.get("/admin/organizations").json()
        self.assertEqual(listing["permissions"], {"verify_organizations": True})
        self.assertEqual(self.verifier.post(self.url(), {"action": "verify"}).status_code, 200)
        self.assertEqual(self.verifier.post(self.url(), {"action": "revoke"}).status_code, 200)
        self.assertEqual(self.status(), "unverified")
        verified = AuditEvent.objects.get(event_type="organization.verified")
        revoked = AuditEvent.objects.get(event_type="organization.verification_revoked")
        for event, before, after in (
            (verified, "unverified", "verified"),
            (revoked, "verified", "unverified"),
        ):
            self.assertEqual(event.actor, self.verifier_user)
            self.assertEqual(event.organization, self.org)
            self.assertEqual(event.outcome, "success")
            self.assertIsNotNone(event.created_at)
            self.assertEqual(event.metadata["from_status"], before)
            self.assertEqual(event.metadata["to_status"], after)
            self.assertEqual(event.metadata["changes"], {"verification_status": [before, after]})

    def test_a2_admin_without_grant_is_refused_and_audited(self):
        listing = self.plain.get("/admin/organizations")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.json()["permissions"], {"verify_organizations": False})
        self.assertEqual(len(listing.json()["organizations"]), 1)
        for action in ("verify", "revoke"):
            with self.subTest(action=action):
                self.assertError(
                    self.plain.post(self.url(), {"action": action}), 403, "permission_denied"
                )
        self.assertEqual(self.status(), "unverified")
        self.assertFalse(
            AuditEvent.objects.filter(event_type__startswith="organization.verif")
            .exclude(event_type="organization.verification_denied")
            .exists()
        )
        denied = AuditEvent.objects.filter(event_type="organization.verification_denied")
        self.assertEqual(denied.count(), 2)
        self.assertEqual(
            {(e.actor_id, e.organization_id, e.outcome, json.dumps(e.metadata)) for e in denied},
            {(self.plain_user.id, self.org.id, "denied", '{"reason": "permission"}')},
        )
        # An unknown organization is refused the same way (no existence probe).
        self.assertError(
            self.plain.post(
                "/admin/organizations/00000000-0000-0000-0000-000000000000/verification",
                {"action": "verify"},
            ),
            403,
            "permission_denied",
        )

    def test_a2_revoking_needs_the_grant_too(self):
        self.verifier.post(self.url(), {"action": "verify"})
        self.assertError(
            self.plain.post(self.url(), {"action": "revoke"}), 403, "permission_denied"
        )
        self.assertEqual(self.status(), "verified")

    def test_a3_missing_mfa_and_non_admins(self):
        no_mfa = signed_in(self.verifier_user)
        self.assertError(no_mfa.post(self.url(), {"action": "verify"}), 403, "mfa_required")
        self.assertError(no_mfa.get("/admin/organizations"), 403, "mfa_required")
        # A grant on a non-admin account (only possible by direct database write) is inert.
        owner_client = member_client(self.org, "owner")
        owner = self.org.memberships.get().user
        grant_verify_employers(owner)
        self.assertError(
            owner_client.post(self.url(), {"action": "verify"}), 403, "permission_denied"
        )
        self.assertError(
            candidate_client().post(self.url(), {"action": "verify"}), 403, "permission_denied"
        )
        self.assertError(
            ApiClient().post(self.url(), {"action": "verify"}), 401, "not_authenticated"
        )
        self.assertEqual(self.status(), "unverified")

    def test_a4_removed_grant_and_role_take_effect_in_open_sessions(self):
        run(
            "revoke_platform_permission",
            "--email",
            self.verifier_user.email,
            "--permission",
            VERIFY,
        )
        self.assertError(
            self.verifier.post(self.url(), {"action": "verify"}), 403, "permission_denied"
        )
        self.assertEqual(
            self.verifier.get("/admin/organizations").json()["permissions"],
            {"verify_organizations": False},
        )
        grant_verify_employers(self.verifier_user)
        self.assertEqual(self.verifier.post(self.url(), {"action": "verify"}).status_code, 200)
        # Losing the platform-admin role makes the grant inert.
        self.verifier_user.platform_role = ""
        self.verifier_user.save(update_fields=["platform_role"])
        self.assertError(
            self.verifier.post(self.url(), {"action": "revoke"}), 403, "permission_denied"
        )
        self.assertEqual(self.status(), "verified")

    def test_a4_inactive_account_refused(self):
        self.verifier_user.is_active = False
        self.verifier_user.save(update_fields=["is_active"])
        response = self.verifier.post(self.url(), {"action": "verify"})
        self.assertIn(response.status_code, (401, 403))
        self.assertEqual(self.status(), "unverified")

    def test_a5_grant_and_revoke_commands(self):
        target = make_user("new-admin@example.test", platform_admin=True)
        out = run(
            "grant_platform_permission", "--email", "New-Admin@example.test", "--permission", VERIFY
        )
        self.assertIn("Granted verify_employers", out)
        self.assertIn(
            "already holds",
            run("grant_platform_permission", "--email", target.email, "--permission", VERIFY),
        )
        grants = AuditEvent.objects.filter(event_type="platform_permission.granted")
        self.assertEqual(grants.count(), 1)
        self.assertEqual(grants.get().target_user, target)
        self.assertIsNone(grants.get().actor)
        self.assertEqual(
            grants.get().metadata,
            {"permission": VERIFY, "source": "grant_platform_permission"},
        )
        self.assertIn(
            "Removed",
            run("revoke_platform_permission", "--email", target.email, "--permission", VERIFY),
        )
        self.assertIn(
            "does not hold",
            run("revoke_platform_permission", "--email", target.email, "--permission", VERIFY),
        )
        self.assertEqual(
            AuditEvent.objects.filter(event_type="platform_permission.revoked").count(), 1
        )
        self.assertFalse(PlatformPermissionGrant.objects.filter(user=target).exists())

    def test_a5_grant_refuses_non_admins_unknown_accounts_and_unknown_permissions(self):
        make_user("someone@example.test", candidate=True)
        with self.assertRaisesMessage(CommandError, "Only platform administrators"):
            run(
                "grant_platform_permission",
                "--email",
                "someone@example.test",
                "--permission",
                VERIFY,
            )
        with self.assertRaisesMessage(CommandError, "No account"):
            run(
                "grant_platform_permission",
                "--email",
                "nobody@example.test",
                "--permission",
                VERIFY,
            )
        with self.assertRaises(CommandError):
            run(
                "grant_platform_permission",
                "--email",
                "someone@example.test",
                "--permission",
                "superuser",
            )
        self.assertFalse(
            AuditEvent.objects.filter(event_type="platform_permission.granted").exists()
        )

    def test_a5_provisioning_an_admin_grants_nothing(self):
        run("provision_platform_admin", "--email", "fresh@example.test", "--name", "Fresh")
        fresh = type(self.verifier_user).objects.get(email="fresh@example.test")
        self.assertTrue(fresh.is_platform_admin)
        self.assertFalse(PlatformPermissionGrant.objects.filter(user=fresh).exists())

    def test_database_rejects_unknown_permission_and_duplicates(self):
        from django.db import IntegrityError, transaction

        with self.assertRaises(IntegrityError), transaction.atomic():
            PlatformPermissionGrant.objects.create(user=self.plain_user, permission="superuser")
        with self.assertRaises(IntegrityError), transaction.atomic():
            PlatformPermissionGrant.objects.create(user=self.verifier_user, permission=VERIFY)

    def test_p1_audit_metadata_has_no_personal_content(self):
        self.verifier.post(self.url(), {"action": "verify"})
        self.verifier.post(self.url(), {"action": "revoke"})
        self.plain.post(self.url(), {"action": "verify"})
        run("grant_platform_permission", "--email", self.plain_user.email, "--permission", VERIFY)
        allowed = {"from_status", "to_status", "changes", "reason", "permission", "source"}
        for event in AuditEvent.objects.filter(
            event_type__in=[
                "organization.verified",
                "organization.verification_revoked",
                "organization.verification_denied",
                "platform_permission.granted",
            ]
        ):
            with self.subTest(event=event.event_type):
                self.assertLessEqual(set(event.metadata), allowed)
                self.assertNotIn("@", json.dumps(event.metadata))
                self.assertNotIn(self.org.name, json.dumps(event.metadata))


class GrantMigrationTests(TruncatingTestCase):
    """M1: applying identity.0004 to a database with platform admins grants nothing."""

    def test_m1_migration_grants_nothing(self):
        executor = MigrationExecutor(connection)
        executor.migrate([("identity", "0003_usersession_lineage")])
        make_user("existing-admin@example.test", platform_admin=True)
        executor = MigrationExecutor(connection)
        executor.loader.build_graph()
        executor.migrate(executor.loader.graph.leaf_nodes())
        self.assertEqual(PlatformPermissionGrant.objects.count(), 0)
        self.assertEqual(Organization.objects.count(), 0)
