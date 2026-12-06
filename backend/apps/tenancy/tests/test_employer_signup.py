"""Employer self-signup and verification requests (LP-6, docs/launch/EMPLOYER_SIGNUP.md).

Synthetic data only (example.test addresses).
"""

from __future__ import annotations

import re
from datetime import datetime
from unittest import mock

from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from django_otp.plugins.otp_totp.models import TOTPDevice

from apps.audit.models import AuditEvent
from apps.core.testing import (
    DEFAULT_PASSWORD,
    ApiClient,
    ApiTestCase,
    TruncatingTestCase,
    dispatcher_stopped,
    link_params,
    run_email_dispatcher,
    totp_code,
)
from apps.identity.models import User
from apps.identity.tokens import employer_activation_tokens
from apps.jobs.tests.helpers import complete_fields
from apps.notifications.models import EmailMessage
from apps.tenancy.models import EmployerSignup, Membership, Organization, VerificationRequest
from apps.tenancy.testing import (
    add_member,
    grant_verify_employers,
    make_org,
    make_user,
    mfa_client,
)

EMAIL = "owner@northwind.example.test"
PASSWORD = "chosen-by-the-mailbox-owner-7"
SIGNUP = {"full_name": "Nadia Owner", "email": EMAIL, "organization_name": "Northwind (synthetic)"}
SHOWN = object()  # review(): name the request that is pending now
REQUEST = {
    "website": "https://northwind.example.test",
    "trade_licence_number": "TL-12345/2026",
    "contact_name": "Nadia Owner",
    "contact_email": "compliance@northwind.example.test",
    "contact_phone": "+971 4 000 0000",
}


def activation_params(message) -> dict:
    params = link_params(message)
    match = re.search(r"[?&]signup=([0-9a-f-]{36})", message.body)
    assert match, "no signup in link"
    assert "/employer/activate?" in message.body
    return {**params, "signup": match.group(1)}


def login(email, password=PASSWORD) -> ApiClient:
    client = ApiClient()
    response = client.post("/auth/login", {"email": email, "password": password})
    assert response.status_code == 200, response.content
    return client


@override_settings(PUBLIC_EMPLOYER_REGISTRATION_ENABLED=False)
class ClosedGateTests(ApiTestCase):
    def test_status_reports_closed(self):
        self.assertEqual(ApiClient().get("/auth/employer/registration").json(), {"open": False})

    def test_register_and_activate_are_closed_before_csrf_and_validation(self):
        client = ApiClient()
        self.assertError(client.post("/auth/employer/register", SIGNUP), 403, "registration_closed")
        self.assertError(
            client.post("/auth/employer/register", {}, csrf=False), 403, "registration_closed"
        )
        self.assertError(
            client.post("/auth/employer/activate", {"uid": "x"}), 403, "registration_closed"
        )
        self.assertFalse(User.objects.exists())
        self.assertFalse(EmployerSignup.objects.exists())
        self.assertEqual(mail.outbox, [])

    def test_candidate_registration_switch_is_independent(self):
        with override_settings(PUBLIC_REGISTRATION_ENABLED=True):
            self.assertEqual(ApiClient().get("/auth/registration").json(), {"open": True})
            self.assertEqual(ApiClient().get("/auth/employer/registration").json(), {"open": False})


@override_settings(PUBLIC_EMPLOYER_REGISTRATION_ENABLED=True)
class SignupTests(ApiTestCase):
    def register(self, body=None, client=None):
        return (client or ApiClient()).post("/auth/employer/register", body or SIGNUP)

    def activate(self, params, password=PASSWORD):
        return ApiClient().post("/auth/employer/activate", {**params, "password": password})

    def test_status_reports_open(self):
        self.assertEqual(ApiClient().get("/auth/employer/registration").json(), {"open": True})

    def test_signup_creates_nothing_employer_related_before_activation(self):
        response = self.register()
        self.assertEqual(response.status_code, 202, response.content)
        self.assertEqual(response.json(), {"status": "activation_sent"})
        user = User.objects.get(email=EMAIL)
        self.assertFalse(user.has_usable_password())
        self.assertFalse(user.email_verified)
        self.assertFalse(user.is_candidate)
        self.assertFalse(Organization.objects.exists())
        self.assertFalse(Membership.objects.exists())
        self.assertEqual(EmployerSignup.objects.get().state, "pending")
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("Northwind (synthetic)", mail.outbox[0].body)
        # Unverified: cannot sign in.
        self.assertError(
            ApiClient().post("/auth/login", {"email": EMAIL, "password": PASSWORD}),
            400,
            "invalid_credentials",
        )
        event = AuditEvent.objects.get(event_type="employer.signup_requested")
        self.assertEqual(event.metadata, {"source": "employer_signup"})

    def test_activation_then_mfa_then_employer_area(self):
        self.register()
        params = activation_params(mail.outbox[-1])
        response = self.activate(params)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["organization"], {"name": "Northwind (synthetic)"})
        user = User.objects.get(email=EMAIL)
        self.assertTrue(user.email_verified)
        organization = Organization.objects.get()
        self.assertEqual(organization.name, "Northwind (synthetic)")
        self.assertEqual(organization.verification_status, "unverified")
        self.assertTrue(organization.slug.startswith("northwind-synthetic-"))
        membership = Membership.objects.get()
        self.assertEqual((membership.user, membership.role), (user, "owner"))
        self.assertEqual(EmployerSignup.objects.get().state, "activated")

        # Signed in, the employer area stays closed until MFA is set up and verified.
        client = login(EMAIL)
        me = client.get("/me").json()
        self.assertEqual(me["mfa"], {"required": True, "enrolled": False, "verified": False})
        self.assertFalse(me["access"]["employer"])
        self.assertError(client.get("/organization/jobs"), 403, "mfa_required")
        self.assertError(client.get("/organization/verification"), 403, "mfa_required")
        setup = client.post("/auth/mfa/totp/setup")
        self.assertEqual(setup.status_code, 200, setup.content)
        device = TOTPDevice.objects.get(user=user, confirmed=False)
        confirm = client.post("/auth/mfa/totp/confirm", {"code": totp_code(device)})
        self.assertEqual(confirm.status_code, 200, confirm.content)
        me = client.get("/me").json()
        self.assertTrue(me["access"]["employer"])
        self.assertEqual(me["active_organization"]["name"], "Northwind (synthetic)")
        self.assertEqual(client.get("/organization/jobs").status_code, 200)
        types = set(AuditEvent.objects.values_list("event_type", flat=True))
        self.assertTrue(
            {"email.verified", "organization.created", "membership.created", "mfa.enrolled"}
            <= types
        )

    def test_link_works_once(self):
        self.register()
        params = activation_params(mail.outbox[-1])
        self.assertEqual(self.activate(params).status_code, 200)
        self.assertError(self.activate(params, "another-long-passphrase-9"), 400, "invalid_token")
        self.assertEqual(Organization.objects.count(), 1)

    def test_password_policy_failure_does_not_use_the_link(self):
        self.register()
        params = activation_params(mail.outbox[-1])
        self.assertError(self.activate(params, "short"), 400, "invalid_request")
        self.assertFalse(Organization.objects.exists())
        self.assertEqual(self.activate(params).status_code, 200)

    def test_tampered_signup_or_token_is_refused(self):
        self.register()
        params = activation_params(mail.outbox[-1])
        other = {**params, "signup": "00000000-0000-0000-0000-000000000000"}
        self.assertError(self.activate(other), 400, "invalid_token")
        self.assertError(self.activate({**params, "token": "1-abc"}), 400, "invalid_token")
        self.assertFalse(Organization.objects.exists())

    def test_repeat_signup_supersedes_the_earlier_link(self):
        self.register()
        first = activation_params(mail.outbox[-1])
        self.register({**SIGNUP, "organization_name": "Northwind Trading (synthetic)"})
        second = activation_params(mail.outbox[-1])
        self.assertNotEqual(first["signup"], second["signup"])
        self.assertEqual(User.objects.filter(email=EMAIL).count(), 1)
        self.assertEqual(EmployerSignup.objects.filter(state="pending").count(), 1)
        self.assertError(self.activate(first), 400, "invalid_token")
        self.assertEqual(self.activate(second).status_code, 200)
        self.assertEqual(
            list(Organization.objects.values_list("name", flat=True)),
            ["Northwind Trading (synthetic)"],
        )

    def test_superseded_token_cannot_activate_the_replacement_signup(self):
        self.register()
        first = activation_params(mail.outbox[-1])
        self.register({**SIGNUP, "organization_name": "Replacement (synthetic)"})
        second = activation_params(mail.outbox[-1])
        self.assertError(self.activate({**first, "signup": second["signup"]}), 400, "invalid_token")
        self.assertFalse(Organization.objects.exists())
        self.assertEqual(self.activate(second).status_code, 200)

    def test_same_second_tokens_are_bound_to_their_own_signup(self):
        # Two requests in the same second, with the account unchanged between them,
        # would sign identical account state; the signup ID tells the tokens apart.
        fixed = datetime(2026, 12, 6, 12, 0, 0)
        with mock.patch.object(PasswordResetTokenGenerator, "_now", return_value=fixed):
            self.register()
            first = activation_params(mail.outbox[-1])
            self.register({**SIGNUP, "organization_name": "Same second (synthetic)"})
            second = activation_params(mail.outbox[-1])
            self.assertNotEqual(first["token"], second["token"])
            self.assertEqual(first["token"].split("-")[0], second["token"].split("-")[0])
            self.assertError(
                self.activate({**first, "signup": second["signup"]}), 400, "invalid_token"
            )
            self.assertError(self.activate(first), 400, "invalid_token")
            self.assertFalse(Organization.objects.exists())
            self.assertEqual(self.activate(second).status_code, 200)
        self.assertEqual(
            list(Organization.objects.values_list("name", flat=True)), ["Same second (synthetic)"]
        )

    def test_unbound_activation_tokens_are_refused(self):
        user = make_user("unbound@example.test", verified=False)
        with self.assertRaises(RuntimeError):
            employer_activation_tokens.make_token(user)
        with self.assertRaises(RuntimeError):
            employer_activation_tokens.check_token(user, "abc-def")

    def test_an_outbox_message_renders_only_for_its_own_signup(self):
        # A queued message pointed at another pending signup of the same account must
        # not produce a link for it: the stored digest is of the token bound to its own.
        with dispatcher_stopped():
            self.register()
            message = EmailMessage.objects.get(kind="employer_activation")
            user = User.objects.get(email=EMAIL)
            EmployerSignup.objects.filter(user=user).update(state="superseded")
            other = EmployerSignup.objects.create(user=user, organization_name="Other (synthetic)")
            message.context = f"employer-signup:{other.id}"
            message.save(update_fields=["context"])
        run_email_dispatcher()
        self.assertEqual(mail.outbox, [])
        message.refresh_from_db()
        self.assertEqual(message.state, "superseded")

    def test_a_superseded_request_is_never_emailed(self):
        with dispatcher_stopped():
            self.register()
            self.register({**SIGNUP, "organization_name": "Second name (synthetic)"})
        run_email_dispatcher()
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("Second name (synthetic)", mail.outbox[0].body)
        states = sorted(
            EmailMessage.objects.filter(kind="employer_activation").values_list("state", flat=True)
        )
        self.assertEqual(states, ["sent", "superseded"])

    def test_verified_account_is_never_changed(self):
        candidate = make_user(EMAIL, candidate=True)
        response = self.register()
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"status": "activation_sent"})
        candidate.refresh_from_db()
        self.assertTrue(candidate.check_password(DEFAULT_PASSWORD))
        self.assertTrue(candidate.is_candidate)
        self.assertFalse(EmployerSignup.objects.exists())
        self.assertFalse(Organization.objects.exists())
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("already has an account", mail.outbox[0].body)
        self.assertNotIn("token=", mail.outbox[0].body)
        self.assertEqual(login(EMAIL, DEFAULT_PASSWORD).get("/me").json()["memberships"], [])

    def test_existing_owner_keeps_roles_and_gets_no_new_organization(self):
        owner = make_user(EMAIL)
        org = make_org("northwind")
        add_member(owner, org, role="owner")
        self.assertEqual(self.register().status_code, 202)
        self.assertEqual(list(Membership.objects.values_list("role", flat=True)), ["owner"])
        self.assertEqual(Organization.objects.count(), 1)

    def test_pending_invitation_is_not_replaced(self):
        """A provisioned account that has not completed its invitation activates only
        through that invitation (privileged accounts never activate by signup)."""
        invited = User.objects.create_user(email=EMAIL, password=None, full_name="Invited")
        add_member(invited, make_org("cedar"), role="admin")
        self.assertEqual(self.register().status_code, 202)
        self.assertFalse(EmployerSignup.objects.exists())
        self.assertEqual(EmailMessage.objects.get().kind, "employer_account_exists")

    def test_unverified_candidate_can_activate_and_keeps_candidate_role(self):
        User.objects.create_user(email=EMAIL, password=None, full_name="Cand", is_candidate=True)
        self.register()
        self.assertEqual(self.activate(activation_params(mail.outbox[-1])).status_code, 200)
        user = User.objects.get(email=EMAIL)
        self.assertTrue(user.is_candidate)
        self.assertEqual(user.memberships.get().role, "owner")

    def test_account_that_became_privileged_cannot_use_its_link(self):
        self.register()
        params = activation_params(mail.outbox[-1])
        add_member(User.objects.get(email=EMAIL), make_org("cedar"), role="recruiter")
        self.assertError(self.activate(params), 400, "invalid_token")
        self.assertEqual(Organization.objects.count(), 1)  # only the provisioned one

    def test_domain_or_matching_name_never_joins_an_existing_organization(self):
        existing = make_org("northwind")
        existing.name = "Northwind (synthetic)"
        existing.save()
        colleague = make_user("ceo@northwind.example.test")
        add_member(colleague, existing, role="owner")
        self.register()
        self.activate(activation_params(mail.outbox[-1]))
        user = User.objects.get(email=EMAIL)
        self.assertFalse(Membership.objects.filter(user=user, organization=existing).exists())
        self.assertEqual(Organization.objects.filter(name="Northwind (synthetic)").count(), 2)
        self.assertEqual(existing.memberships.count(), 1)

    def test_validation(self):
        for body in (
            {**SIGNUP, "organization_name": "x"},
            {**SIGNUP, "organization_name": "Visit https://spam.example.test"},
            {**SIGNUP, "full_name": "Bad\x00Name"},
            {**SIGNUP, "email": "not-an-email"},
            {**SIGNUP, "password": PASSWORD},
            {"email": EMAIL},
        ):
            cache.clear()  # each body checked on its own, not against the address limit
            self.assertError(self.register(body), 400, "invalid_request")
        self.assertFalse(User.objects.exists())

    def test_retries_are_throttled_per_address(self):
        for _ in range(3):
            self.assertEqual(self.register().status_code, 202)
        self.assertEqual(self.register().status_code, 429)
        self.assertEqual(EmployerSignup.objects.filter(state="pending").count(), 1)

    def test_email_is_case_insensitive(self):
        self.register()
        self.register({**SIGNUP, "email": EMAIL.upper()})
        self.assertEqual(User.objects.count(), 1)


@override_settings(PUBLIC_EMPLOYER_REGISTRATION_ENABLED=True)
class SignupConcurrencyTests(TruncatingTestCase):
    """Real transactions: simultaneous requests and double-submitted links."""

    def setUp(self):
        super().setUp()
        import threading

        from django.core.cache import cache

        cache.clear()
        mail.outbox = []
        self.threading = threading

    def in_thread(self, fn):
        from django.db import connections

        results = {}

        def wrap():
            try:
                results["value"] = fn()
            finally:
                connections.close_all()

        thread = self.threading.Thread(target=wrap)
        thread.start()
        return thread, results

    def pause_at(self, event_type):
        from apps.tenancy import signup

        inside, release = self.threading.Event(), self.threading.Event()
        real = signup.record

        def slow(kind, *args, **kwargs):
            if kind == event_type and not inside.is_set():
                inside.set()
                release.wait(10)
            return real(kind, *args, **kwargs)

        patcher = mock.patch.object(signup, "record", side_effect=slow)
        patcher.start()
        self.addCleanup(patcher.stop)
        return inside, release

    def test_simultaneous_signups_for_one_address(self):
        inside, release = self.pause_at("employer.signup_requested")
        first, first_result = self.in_thread(
            lambda: ApiClient().post("/auth/employer/register", SIGNUP).status_code
        )
        self.assertTrue(inside.wait(10))
        second, second_result = self.in_thread(
            lambda: ApiClient().post("/auth/employer/register", SIGNUP).status_code
        )
        release.set()
        first.join(10)
        second.join(10)
        self.assertEqual((first_result["value"], second_result["value"]), (202, 202))
        self.assertEqual(User.objects.filter(email=EMAIL).count(), 1)
        self.assertEqual(EmployerSignup.objects.filter(state="pending").count(), 1)

    def test_double_submitted_link_creates_one_organization(self):
        ApiClient().post("/auth/employer/register", SIGNUP)
        params = activation_params(mail.outbox[-1])
        body = {**params, "password": PASSWORD}
        inside, release = self.pause_at("organization.created")
        first, first_result = self.in_thread(
            lambda: ApiClient().post("/auth/employer/activate", body).status_code
        )
        self.assertTrue(inside.wait(10))
        second, second_result = self.in_thread(
            lambda: ApiClient().post("/auth/employer/activate", body).status_code
        )
        release.set()
        first.join(10)
        second.join(10)
        self.assertEqual(sorted([first_result["value"], second_result["value"]]), [200, 400])
        self.assertEqual(Organization.objects.count(), 1)
        self.assertEqual(Membership.objects.count(), 1)


@override_settings(PUBLIC_EMPLOYER_REGISTRATION_ENABLED=True)
class VerificationRequestTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = make_org("northwind")
        self.owner_user = make_user("owner@example.test")
        add_member(self.owner_user, self.org, role="owner")
        self.owner = mfa_client(self.owner_user)
        self.admin_user = grant_verify_employers(
            make_user("verifier@example.test", platform_admin=True)
        )
        self.admin = mfa_client(self.admin_user)

    def submit(self, client=None, body=None):
        return (client or self.owner).post("/organization/verification", body or REQUEST)

    def review(self, action, client=None, request_id=SHOWN):
        """By default names the pending request, as the confirmation dialog does."""
        if request_id is SHOWN:
            shown = VerificationRequest.objects.filter(organization=self.org, state="pending")
            request_id = str(shown.first().id) if shown.exists() else None
        body = {"action": action}
        if request_id is not None:
            body["request_id"] = request_id
        return (client or self.admin).post(f"/admin/organizations/{self.org.id}/verification", body)

    def test_owner_submits_once_and_sees_the_state(self):
        before = self.owner.get("/organization/verification").json()
        self.assertEqual(before["request"], None)
        self.assertTrue(before["permissions"]["submit"])
        response = self.submit()
        self.assertEqual(response.status_code, 201, response.content)
        body = response.json()
        self.assertEqual(body["request"]["state"], "pending")
        self.assertEqual(body["request"]["trade_licence_number"], "TL-12345/2026")
        self.assertFalse(body["permissions"]["submit"])
        self.assertError(self.submit(), 409, "conflict")
        self.assertEqual(VerificationRequest.objects.count(), 1)
        event = AuditEvent.objects.get(event_type="organization.verification_requested")
        self.assertEqual(set(event.metadata), {"request_id"})
        # Submitting changes nothing about verification or publishing.
        self.org.refresh_from_db()
        self.assertEqual(self.org.verification_status, "unverified")

    def test_only_owners_and_admins_submit(self):
        recruiter = make_user("recruiter@example.test")
        add_member(recruiter, self.org, role="recruiter")
        client = mfa_client(recruiter)
        self.assertFalse(client.get("/organization/verification").json()["permissions"]["submit"])
        self.assertError(self.submit(client), 403, "permission_denied")
        self.assertFalse(VerificationRequest.objects.exists())

    def test_validation(self):
        for change in (
            {"website": "ftp://northwind.example.test"},
            {"website": "not a url"},
            {"trade_licence_number": "<script>"},
            {"contact_phone": "call me"},
            {"contact_email": "nope"},
            {"contact_name": ""},
            {"document": "licence.pdf"},
        ):
            self.assertError(self.submit(body={**REQUEST, **change}), 400, "invalid_request")
        self.assertFalse(VerificationRequest.objects.exists())

    def test_verified_organization_cannot_submit(self):
        self.review_and_verify_directly()
        self.assertError(self.submit(), 409, "invalid_transition")

    def review_and_verify_directly(self):
        self.assertEqual(self.review("verify").status_code, 200)

    def test_admin_queue_lists_pending_first_with_details_for_reviewers_only(self):
        for i in range(3):
            make_org(f"newer-{i}")
        self.submit()
        listing = self.admin.get("/admin/organizations").json()
        self.assertEqual(listing["pending_requests"], 1)
        first = listing["organizations"][0]
        self.assertEqual(first["id"], str(self.org.id))
        self.assertEqual(first["verification_request"]["website"], REQUEST["website"])
        viewer = mfa_client(make_user("viewer@example.test", platform_admin=True))
        row = viewer.get("/admin/organizations").json()["organizations"][0]
        self.assertEqual(set(row["verification_request"]), {"id", "state", "submitted_at"})

    def test_verifying_approves_the_request_and_opens_publishing(self):
        self.submit()
        job = self.owner.post("/organization/jobs", complete_fields()).json()
        self.assertError(
            self.owner.post(
                f"/organization/jobs/{job['id']}/publish", {"revision": job["revision"]}
            ),
            403,
            "organization_unverified",
        )
        response = self.review("verify")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["verification_request"]["state"], "approved")
        request = VerificationRequest.objects.get()
        self.assertEqual(request.reviewed_by, self.admin_user)
        event = AuditEvent.objects.get(event_type="organization.verified")
        self.assertEqual(event.metadata["request_id"], str(request.id))
        published = self.owner.post(
            f"/organization/jobs/{job['id']}/publish", {"revision": job["revision"]}
        )
        self.assertEqual(published.status_code, 200, published.content)

    def test_decline_keeps_the_organization_unverified_and_allows_a_new_request(self):
        self.submit()
        response = self.review("decline")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["verification_status"], "unverified")
        declined = response.json()["verification_request"]
        self.assertEqual(declined["state"], "declined")
        self.assertError(self.review("decline", request_id=declined["id"]), 409, "stale_request")
        state = self.owner.get("/organization/verification").json()
        self.assertEqual(state["request"]["state"], "declined")
        self.assertTrue(state["permissions"]["submit"])
        self.assertEqual(self.submit().status_code, 201)
        self.assertEqual(VerificationRequest.objects.filter(state="pending").count(), 1)

    def test_stale_decision_on_a_leaves_replacement_b_and_the_organization_unchanged(self):
        # The administrator opens the dialog for request A. Meanwhile A is declined
        # (by another reviewer) and the organization sends request B.
        self.submit()
        a = str(VerificationRequest.objects.get().id)
        self.assertEqual(self.review("decline", request_id=a).status_code, 200)
        self.submit(body={**REQUEST, "website": "https://b.northwind.example.test"})
        b = VerificationRequest.objects.get(state="pending")
        before = AuditEvent.objects.count()
        for action in ("verify", "decline"):
            self.assertError(self.review(action, request_id=a), 409, "stale_request")
        b.refresh_from_db()
        self.assertEqual(b.state, "pending")
        self.assertIsNone(b.reviewed_by)
        self.org.refresh_from_db()
        self.assertFalse(self.org.is_verified)
        self.assertIsNone(self.org.verified_by)
        self.assertEqual(AuditEvent.objects.count(), before)
        # Reviewing B by its own ID works.
        response = self.review("verify", request_id=str(b.id))
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["verification_request"]["id"], str(b.id))

    def test_manual_verification_cannot_approve_a_request_it_did_not_show(self):
        # The dialog was opened for an organization with no request; one arrives before
        # the administrator confirms.
        self.submit()
        self.assertError(self.review("verify", request_id=None), 409, "stale_request")
        self.assertEqual(VerificationRequest.objects.get().state, "pending")
        self.org.refresh_from_db()
        self.assertFalse(self.org.is_verified)

    def test_manual_verification_without_a_request_still_works(self):
        response = self.review("verify", request_id=None)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertIsNone(response.json()["verification_request"])
        event = AuditEvent.objects.get(event_type="organization.verified")
        self.assertNotIn("request_id", event.metadata)

    def test_named_request_must_exist_and_be_pending(self):
        missing = "00000000-0000-4000-8000-000000000000"
        self.assertError(self.review("verify", request_id=missing), 409, "stale_request")
        self.assertError(self.review("decline", request_id=missing), 409, "stale_request")
        self.submit()
        self.assertError(self.review("verify", request_id=missing), 409, "stale_request")
        self.assertEqual(VerificationRequest.objects.get().state, "pending")
        self.org.refresh_from_db()
        self.assertFalse(self.org.is_verified)

    def test_decline_must_name_a_request_and_revoke_must_not(self):
        self.submit()
        self.assertError(self.review("decline", request_id=None), 400, "invalid_request")
        self.assertError(self.review("verify", request_id="not-a-uuid"), 400, "invalid_request")
        self.assertEqual(self.review("verify").status_code, 200)
        some_id = str(VerificationRequest.objects.get().id)
        self.assertError(self.review("revoke", request_id=some_id), 400, "invalid_request")
        self.org.refresh_from_db()
        self.assertTrue(self.org.is_verified)

    def test_unauthorized_review_is_refused(self):
        self.submit()
        no_grant = mfa_client(make_user("viewer@example.test", platform_admin=True))
        self.assertError(self.review("decline", no_grant), 403, "permission_denied")
        self.assertError(self.review("verify", no_grant), 403, "permission_denied")
        denied = AuditEvent.objects.filter(event_type="organization.verification_denied")
        self.assertEqual(denied.count(), 2)
        self.assertError(self.review("verify", self.owner), 403, "permission_denied")
        no_mfa = ApiClient()
        no_mfa.post("/auth/login", {"email": self.admin_user.email, "password": DEFAULT_PASSWORD})
        self.assertError(self.review("verify", no_mfa), 403, "mfa_required")
        self.assertEqual(VerificationRequest.objects.get().state, "pending")
        self.org.refresh_from_db()
        self.assertFalse(self.org.is_verified)


@override_settings(PUBLIC_EMPLOYER_REGISTRATION_ENABLED=True)
class SignupToPublishTests(ApiTestCase):
    """Signup → activation → MFA → draft → verification request → admin verify → publish."""

    def test_whole_journey(self):
        ApiClient().post("/auth/employer/register", SIGNUP)
        params = activation_params(mail.outbox[-1])
        ApiClient().post("/auth/employer/activate", {**params, "password": PASSWORD})
        user = User.objects.get(email=EMAIL)
        user.set_password(DEFAULT_PASSWORD)  # mfa_client signs in with the default
        user.save(update_fields=["password"])
        owner = mfa_client(user)
        job = owner.post("/organization/jobs", complete_fields()).json()
        self.assertError(
            owner.post(f"/organization/jobs/{job['id']}/publish", {"revision": job["revision"]}),
            403,
            "organization_unverified",
        )
        self.assertEqual(owner.post("/organization/verification", REQUEST).status_code, 201)
        admin = mfa_client(
            grant_verify_employers(make_user("verifier@example.test", platform_admin=True))
        )
        organization = Organization.objects.get()
        shown = VerificationRequest.objects.get(organization=organization)
        verified = admin.post(
            f"/admin/organizations/{organization.id}/verification",
            {"action": "verify", "request_id": str(shown.id)},
        )
        self.assertEqual(verified.status_code, 200, verified.content)
        published = owner.post(
            f"/organization/jobs/{job['id']}/publish", {"revision": job["revision"]}
        )
        self.assertEqual(published.status_code, 200, published.content)
        self.assertTrue(published.json()["visible"])
