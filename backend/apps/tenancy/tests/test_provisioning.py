"""Controlled provisioning: commands create accounts, memberships and invitations."""

from __future__ import annotations

import io

from django.core import mail
from django.core.management import CommandError, call_command
from django.db import IntegrityError, transaction

from apps.audit.models import AuditEvent
from apps.core.testing import ApiClient, ApiTestCase, link_params
from apps.identity.models import User
from apps.tenancy.models import Membership, Organization
from apps.tenancy.testing import add_member, enroll_totp, make_org, make_user

PASSWORD = "owner-chosen-passphrase-64"


def run(*args, **kwargs) -> str:
    out = io.StringIO()
    call_command(*args, stdout=out, **kwargs)
    return out.getvalue()


class ProvisioningTests(ApiTestCase):
    def test_provision_organization_then_owner_onboards_with_mfa(self):
        with self.captureOnCommitCallbacks(execute=True):
            run(
                "provision_organization",
                name="Acme",
                slug="acme",
                owner_email="Owner@Acme.test",
                owner_name="Olive Owner",
            )
        org = Organization.objects.get(slug="acme")
        owner = User.objects.get(email="owner@acme.test")
        self.assertFalse(owner.is_candidate)
        self.assertFalse(owner.has_usable_password())
        self.assertEqual(Membership.objects.get(user=owner, organization=org).role, "owner")
        types = set(AuditEvent.objects.values_list("event_type", flat=True))
        self.assertTrue({"organization.created", "membership.created"} <= types)
        self.assertTrue(all(e.actor is None and e.request_id for e in AuditEvent.objects.all()))

        # Invitation link sets the password (72 h, single-use).
        self.assertEqual(len(mail.outbox), 1)
        params = link_params(mail.outbox[0])
        client = ApiClient()
        response = client.post("/auth/password-reset/confirm", {**params, "new_password": PASSWORD})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            AuditEvent.objects.get(event_type="password.reset_completed").metadata,
            {"source": "invitation"},
        )

        # Sign in: MFA required before any employer access.
        me = client.post("/auth/login", {"email": owner.email, "password": PASSWORD}).json()["user"]
        self.assertEqual(me["mfa"], {"required": True, "enrolled": False, "verified": False})
        self.assertError(client.get("/organization/members"), 403, "mfa_required")

    def test_provision_member_and_one_membership_per_org(self):
        org = make_org("acme")
        with self.captureOnCommitCallbacks(execute=True):
            run(
                "provision_member",
                organization="acme",
                email="rec@acme.test",
                name="Rec",
                role="recruiter",
            )
        user = User.objects.get(email="rec@acme.test")
        self.assertEqual(len(mail.outbox), 1)
        with self.assertRaises(CommandError):
            run("provision_member", organization="acme", email="rec@acme.test", role="admin")
        with self.assertRaises(IntegrityError), transaction.atomic():
            Membership.objects.create(user=user, organization=org, role="admin")
        self.assertEqual(Membership.objects.filter(user=user).count(), 1)

    def test_existing_account_with_password_gets_no_invitation(self):
        make_org("acme")
        make_user("cand@example.test", candidate=True)
        with self.captureOnCommitCallbacks(execute=True):
            run(
                "provision_member",
                organization="acme",
                email="cand@example.test",
                role="hiring_manager",
            )
        self.assertEqual(mail.outbox, [])

    def test_provision_platform_admin(self):
        with self.captureOnCommitCallbacks(execute=True):
            run("provision_platform_admin", email="root@platform.test", name="Root")
        admin = User.objects.get(email="root@platform.test")
        self.assertTrue(admin.is_platform_admin)
        event = AuditEvent.objects.get(event_type="platform_role.granted")
        self.assertEqual(event.target_user, admin)
        self.assertIsNone(event.actor)
        self.assertEqual(len(mail.outbox), 1)

    def test_failed_command_leaves_nothing(self):
        with self.assertRaises(CommandError):
            run("provision_organization", name="Acme", slug="acme", owner_email="o@acme.test")
        self.assertFalse(Organization.objects.exists())
        self.assertFalse(AuditEvent.objects.exists())

    def test_public_registration_never_upgrades_or_creates_member(self):
        owner = make_user("owner@acme.test")
        add_member(owner, make_org("acme"), "owner")
        enroll_totp(owner)
        ApiClient().post(
            "/auth/register",
            {"email": "owner@acme.test", "password": "a-strong-passphrase-99", "full_name": "x"},
        )
        owner.refresh_from_db()
        self.assertFalse(owner.is_candidate)
