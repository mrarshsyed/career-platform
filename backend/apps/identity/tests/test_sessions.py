"""Session lifetimes, revocation of other sessions, and the session registry."""

from __future__ import annotations

from django.contrib.sessions.models import Session

from apps.audit.models import AuditEvent
from apps.core.testing import ApiTestCase
from apps.identity.models import UserSession
from apps.tenancy.testing import add_member, make_org, make_user, signed_in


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
        self.assertEqual(int(client.http.cookies["cp_session"]["max-age"]), 12 * 3600)
        session = Session.objects.get(session_key=client.session_key)
        self.assertEqual(session.get_decoded()["_session_expiry"], 12 * 3600)
