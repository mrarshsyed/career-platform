"""Session lifetimes, revocation of other sessions, and the session registry."""

from __future__ import annotations

from django.contrib.sessions.models import Session

from apps.audit.models import AuditEvent
from apps.core.testing import DEFAULT_PASSWORD, ApiTestCase, totp_code
from apps.identity.models import UserSession
from apps.tenancy.testing import (
    add_member,
    enroll_totp,
    make_org,
    make_user,
    mfa_client,
    signed_in,
)


class SessionTests(ApiTestCase):
    def test_revoke_other_sessions_keeps_current(self):
        user = make_user("lin@example.test", candidate=True)
        first, second, third = signed_in(user), signed_in(user), signed_in(user)
        response = second.post("/auth/sessions/revoke-others")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"revoked": 2})
        self.assertEqual(second.get("/me").status_code, 200)
        self.assertError(first.get("/me"), 401, "not_authenticated")
        self.assertError(third.get("/me"), 401, "not_authenticated")
        self.assertEqual(UserSession.objects.filter(user=user).count(), 1)
        event = AuditEvent.objects.get(event_type="session.revoked")
        self.assertEqual(event.actor, user)
        self.assertEqual(event.metadata, {"reason": "user_request", "count": 2})
        self.assertTrue(event.request_id)

    def test_revoke_others_requires_session(self):
        from apps.core.testing import ApiClient

        self.assertError(ApiClient().post("/auth/sessions/revoke-others"), 401, "not_authenticated")

    def test_privileged_session_lifetime_is_12_hours(self):
        user = make_user("emp@example.test")
        add_member(user, make_org("acme"))
        client = signed_in(user)
        self.assertAlmostEqual(
            int(client.http.cookies["cp_session"]["max-age"]), 12 * 3600, delta=2
        )
        session = Session.objects.get(session_key=client.session_key)
        started = session.get_decoded()["cp_authenticated_at"]
        self.assertAlmostEqual(session.expire_date.timestamp(), started + 12 * 3600, delta=1)


DAY = 24 * 3600


class AbsoluteDeadlineTests(ApiTestCase):
    """Review finding 3: 14-day candidate and 12-hour privileged absolute deadlines."""

    def stored(self, client) -> Session:
        return Session.objects.get(session_key=client.session_key)

    def backdate(self, client, seconds: float) -> None:
        """Move the recorded sign-in time into the past (as if time had passed)."""
        from django.contrib.sessions.backends.db import SessionStore

        store = SessionStore(session_key=client.session_key)
        store["cp_authenticated_at"] = store["cp_authenticated_at"] - seconds
        store.save()

    def test_candidate_session_ends_after_14_days(self):
        client = signed_in(make_user("cand@example.test", candidate=True))
        self.backdate(client, 14 * DAY - 60)
        self.assertEqual(client.get("/me").status_code, 200)
        self.backdate(client, 120)
        self.assertError(client.get("/me"), 401, "not_authenticated")
        self.assertFalse(UserSession.objects.exists())

    def test_privileged_session_ends_after_12_hours(self):
        user = make_user("emp@example.test")
        add_member(user, make_org("acme"), "owner")
        client = mfa_client(user)
        self.backdate(client, 12 * 3600 + 1)
        self.assertError(client.get("/organization/members"), 401, "not_authenticated")

    def test_session_without_a_recorded_sign_in_is_ended(self):
        from django.contrib.sessions.backends.db import SessionStore

        client = signed_in(make_user("cand@example.test", candidate=True))
        store = SessionStore(session_key=client.session_key)
        del store["cp_authenticated_at"]
        store.save()
        self.assertError(client.get("/me"), 401, "not_authenticated")

    def test_mfa_rotation_and_organization_switching_keep_the_deadline(self):
        user = make_user("emp@example.test")
        org_a, org_b = make_org("acme"), make_org("globex")
        add_member(user, org_a, "owner")
        add_member(user, org_b, "recruiter")
        client = signed_in(user)
        deadline = self.stored(client).expire_date
        first_key = client.session_key
        device = enroll_totp(user)
        self.assertEqual(
            client.post("/auth/mfa/verify", {"code": totp_code(device)}).status_code, 200
        )
        self.assertNotEqual(client.session_key, first_key)  # rotated
        self.assertEqual(self.stored(client).expire_date, deadline)
        for org in (org_a, org_b, org_a):
            response = client.put("/session/organization", {"organization_id": str(org.id)})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(self.stored(client).expire_date, deadline)
        self.assertEqual(client.delete("/session/organization").status_code, 204)
        self.assertEqual(self.stored(client).expire_date, deadline)
        self.assertEqual(client.post("/auth/sessions/revoke-others").status_code, 200)
        self.assertEqual(self.stored(client).expire_date, deadline)
        self.assertLessEqual(int(client.http.cookies["cp_session"]["max-age"]), 12 * 3600)

    def test_candidate_session_that_becomes_privileged_gets_the_privileged_limit(self):
        user = make_user("cand@example.test", candidate=True)
        client = signed_in(user)
        started = self.stored(client).get_decoded()["cp_authenticated_at"]
        self.assertAlmostEqual(
            self.stored(client).expire_date.timestamp(), started + 14 * DAY, delta=1
        )
        add_member(user, make_org("acme"), "recruiter")
        # The next request tightens the expiry to 12 hours from the original sign-in.
        self.assertEqual(client.get("/me").status_code, 200)
        self.assertAlmostEqual(
            self.stored(client).expire_date.timestamp(), started + 12 * 3600, delta=1
        )
        # MFA in that session does not extend it.
        device = enroll_totp(user)
        self.assertEqual(
            client.post("/auth/mfa/verify", {"code": totp_code(device)}).status_code, 200
        )
        self.assertAlmostEqual(
            self.stored(client).expire_date.timestamp(), started + 12 * 3600, delta=1
        )

    def test_old_candidate_session_ends_when_it_becomes_privileged(self):
        user = make_user("cand@example.test", candidate=True)
        client = signed_in(user)
        self.backdate(client, 13 * 3600)
        self.assertEqual(client.get("/me").status_code, 200)  # still a candidate: 14 days
        add_member(user, make_org("acme"), "owner")
        self.assertError(client.get("/me"), 401, "not_authenticated")

    def test_platform_role_grant_also_applies_the_privileged_limit(self):
        user = make_user("cand@example.test", candidate=True)
        client = signed_in(user)
        self.backdate(client, 12 * 3600 + 1)
        user.platform_role = "platform_admin"
        user.save(update_fields=["platform_role"])
        self.assertError(client.get("/me"), 401, "not_authenticated")

    def test_losing_privilege_never_extends_the_session(self):
        user = make_user("emp@example.test", candidate=True)
        membership = add_member(user, make_org("acme"))
        client = signed_in(user)
        deadline = self.stored(client).expire_date
        membership.status = "removed"
        membership.save()
        self.assertEqual(client.get("/me").status_code, 200)
        self.assertEqual(self.stored(client).expire_date, deadline)


class FreshSignInTests(ApiTestCase):
    """Review finding: signing in again must start a fresh session without MFA state."""

    def assert_needs_fresh_mfa(self, user, protected_path):
        from django_otp.plugins.otp_totp.models import TOTPDevice

        client = mfa_client(user)
        self.assertEqual(client.get(protected_path).status_code, 200)
        verified_key = client.session_key

        # Sign in again with the password from the same, MFA-verified browser session.
        response = client.post("/auth/login", {"email": user.email, "password": DEFAULT_PASSWORD})
        self.assertEqual(response.status_code, 200)
        me = response.json()["user"]
        self.assertFalse(me["mfa"]["verified"])
        self.assertIsNone(me["active_organization"])
        self.assertNotEqual(client.session_key, verified_key)
        self.assertFalse(Session.objects.filter(session_key=verified_key).exists())
        self.assertFalse(UserSession.objects.filter(session_key=verified_key).exists())
        data = self.stored_data(client)
        self.assertNotIn("otp_device_id", data)
        self.assertNotIn("cp_active_organization", data)

        # Privileged access is denied until fresh MFA succeeds in the new session.
        self.assertError(client.get(protected_path), 403, "mfa_required")
        device = TOTPDevice.objects.get(user=user, confirmed=True)
        device.last_t = -1  # allow the current time step again (replay is tested elsewhere)
        device.save(update_fields=["last_t"])
        response = client.post("/auth/mfa/verify", {"code": totp_code(device)})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(client.get(protected_path).status_code, 200)

    def stored_data(self, client) -> dict:
        return Session.objects.get(session_key=client.session_key).get_decoded()

    def test_employer_sign_in_again_requires_fresh_mfa(self):
        user = make_user("emp@example.test")
        add_member(user, make_org("acme"), "owner")
        self.assert_needs_fresh_mfa(user, "/organization/members")

    def test_platform_admin_sign_in_again_requires_fresh_mfa(self):
        user = make_user("root@example.test", platform_admin=True)
        self.assert_needs_fresh_mfa(user, "/admin/organizations")

    def test_new_deadline_starts_from_the_new_sign_in(self):
        user = make_user("emp@example.test")
        add_member(user, make_org("acme"), "owner")
        client = mfa_client(user)
        before = self.stored_data(client)["cp_authenticated_at"]
        client.post("/auth/login", {"email": user.email, "password": DEFAULT_PASSWORD})
        data = self.stored_data(client)
        self.assertGreaterEqual(data["cp_authenticated_at"], before)
        self.assertNotIn("otp_device_id", data)
