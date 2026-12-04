"""Controlled provisioning: commands create accounts, memberships and invitations."""

from __future__ import annotations

import io

from django.core import mail
from django.core.management import CommandError, call_command
from django.db import IntegrityError, transaction

from apps.audit.models import AuditEvent
from apps.core.testing import DEFAULT_PASSWORD, ApiClient, ApiTestCase, delivered, link_params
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

    def test_existing_verified_account_gets_no_invitation_and_still_needs_mfa(self):
        make_org("acme")
        user = make_user("cand@example.test", candidate=True)
        with self.captureOnCommitCallbacks(execute=True):
            run(
                "provision_member",
                organization="acme",
                email="cand@example.test",
                role="hiring_manager",
            )
        self.assertEqual(mail.outbox, [])
        user.refresh_from_db()
        self.assertTrue(user.has_usable_password())  # the mailbox owner's own password
        client = ApiClient()
        client.post("/auth/login", {"email": user.email, "password": DEFAULT_PASSWORD})
        self.assertError(client.get("/organization/members"), 403, "mfa_required")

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
            {"email": "owner@acme.test", "full_name": "x"},
        )
        owner.refresh_from_db()
        self.assertFalse(owner.is_candidate)


SQUATTER_PASSWORD = "chosen-before-verification-1"


class ExistingUnverifiedAccountTests(ApiTestCase):
    """Review finding 1: provisioning an existing unverified account must not grant
    effective privileged access until the invitation is completed."""

    def setUp(self):
        super().setUp()
        from apps.identity import emails

        # An unverified account holding a password set before verification, with an
        # outstanding verification link.
        self.user = User.objects.create_user(
            email="lead@acme.test",
            password=SQUATTER_PASSWORD,
            full_name="Lead",
            is_candidate=True,
        )
        delivered(emails.send_verification, self.user)
        self.verification = link_params(mail.outbox[-1])
        mail.outbox = []

    def login(self, password):
        client = ApiClient()
        return client, client.post("/auth/login", {"email": self.user.email, "password": password})

    def assert_locked_until_invitation(self):
        self.user.refresh_from_db()
        self.assertFalse(self.user.has_usable_password())
        # The earlier password is gone and the old verification link no longer works.
        self.assertError(self.login(SQUATTER_PASSWORD)[1], 400, "invalid_credentials")
        response = ApiClient().post(
            "/auth/verify-email", {**self.verification, "password": PASSWORD}
        )
        self.assertError(response, 400, "invalid_token")
        # Exactly one invitation was sent; completing it is the only way in.
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/password-reset/confirm?uid=", mail.outbox[0].body)
        invitation = link_params(mail.outbox[0])
        response = ApiClient().post(
            "/auth/password-reset/confirm", {**invitation, "new_password": PASSWORD}
        )
        self.assertEqual(response.status_code, 200, response.content)
        self.user.refresh_from_db()
        self.assertTrue(self.user.email_verified)
        client, response = self.login(PASSWORD)
        self.assertEqual(response.status_code, 200)
        return client, response.json()["user"]

    def test_provision_member(self):
        make_org("acme")
        with self.captureOnCommitCallbacks(execute=True):
            run("provision_member", organization="acme", email=self.user.email, role="owner")
        client, me = self.assert_locked_until_invitation()
        # Still behind MFA after the invitation.
        self.assertEqual(me["mfa"], {"required": True, "enrolled": False, "verified": False})
        self.assertFalse(me["access"]["employer"])
        self.assertError(client.get("/organization/members"), 403, "mfa_required")

    def test_provision_organization_owner(self):
        with self.captureOnCommitCallbacks(execute=True):
            run(
                "provision_organization",
                name="Acme",
                slug="acme",
                owner_email=self.user.email,
            )
        self.assert_locked_until_invitation()

    def test_provision_platform_admin(self):
        with self.captureOnCommitCallbacks(execute=True):
            run("provision_platform_admin", email=self.user.email)
        client, me = self.assert_locked_until_invitation()
        self.assertFalse(me["access"]["admin"])
        self.assertError(client.get("/admin/organizations"), 403, "mfa_required")

    def test_provisioning_revokes_existing_sessions_of_unverified_accounts(self):
        from apps.identity.models import UserSession

        UserSession.objects.create(session_key="x" * 32, user=self.user)
        make_org("acme")
        with self.captureOnCommitCallbacks(execute=True):
            run("provision_member", organization="acme", email=self.user.email, role="admin")
        self.assertFalse(UserSession.objects.filter(user=self.user).exists())

    def test_resend_invitation_replaces_the_previous_link(self):
        make_org("acme")
        with self.captureOnCommitCallbacks(execute=True):
            run("provision_member", organization="acme", email=self.user.email, role="admin")
        first = link_params(mail.outbox[-1])
        with self.captureOnCommitCallbacks(execute=True):
            run("resend_invitation", email=self.user.email)
        second = link_params(mail.outbox[-1])
        confirm = "/auth/password-reset/confirm"
        response = ApiClient().post(confirm, {**first, "new_password": PASSWORD})
        self.assertError(response, 400, "invalid_token")
        response = ApiClient().post(confirm, {**second, "new_password": PASSWORD})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(AuditEvent.objects.filter(event_type="invitation.resent").exists())
        with self.assertRaises(CommandError):
            run("resend_invitation", email=self.user.email)  # already completed

    def test_resend_invitation_refuses_unprovisioned_accounts(self):
        with self.assertRaises(CommandError):
            run("resend_invitation", email=self.user.email)
