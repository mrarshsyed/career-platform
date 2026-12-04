"""Privileged users cannot enter employer or admin areas until MFA succeeds."""

from __future__ import annotations

import io

from django_otp.oath import TOTP
from django_otp.plugins.otp_static.models import StaticToken
from django_otp.plugins.otp_totp.models import TOTPDevice

from apps.audit.models import AuditEvent
from apps.core.testing import ApiClient, ApiTestCase, totp_code
from apps.tenancy.testing import add_member, enroll_totp, make_org, make_user, signed_in


def code_from_secret(secret: str) -> str:
    import base64

    key = base64.b32decode(secret + "=" * (-len(secret) % 8))
    return f"{TOTP(key).token():06d}"


class MfaEnrollmentTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = make_org("acme")
        self.user = make_user("owner@example.test")
        add_member(self.user, self.org, role="owner")

    def test_employer_must_enroll_then_gets_access(self):
        client = signed_in(self.user)
        me = client.get("/me").json()
        self.assertEqual(me["mfa"], {"required": True, "enrolled": False, "verified": False})
        self.assertFalse(me["access"]["employer"])
        self.assertIsNone(me["active_organization"])

        # Employer endpoints refuse before MFA.
        self.assertError(client.get("/organization/members"), 403, "mfa_required")
        self.assertError(client.get("/session/organization"), 403, "mfa_required")
        self.assertError(client.post("/auth/mfa/verify", {"code": "123456"}), 409, "conflict")

        setup = client.post("/auth/mfa/totp/setup")
        self.assertEqual(setup.status_code, 200)
        body = setup.json()
        self.assertTrue(body["otpauth_uri"].startswith("otpauth://totp/"))
        self.assertIn("<svg", body["qr_svg"])

        self.assertError(
            client.post("/auth/mfa/totp/confirm", {"code": "000000"}), 400, "invalid_code"
        )
        # django-otp adds an exponential per-device delay after a failure (1 s, 2 s, ...).
        # Clear it rather than sleeping; the delay itself is django-otp's own behaviour.
        TOTPDevice.objects.filter(user=self.user).update(
            throttling_failure_timestamp=None, throttling_failure_count=0
        )
        session_before = client.session_key
        response = client.post("/auth/mfa/totp/confirm", {"code": code_from_secret(body["secret"])})
        self.assertEqual(response.status_code, 200, response.content)
        result = response.json()
        self.assertEqual(len(result["recovery_codes"]), 10)
        self.assertEqual(len(set(result["recovery_codes"])), 10)
        me = result["user"]
        self.assertEqual(me["mfa"], {"required": True, "enrolled": True, "verified": True})
        self.assertTrue(me["access"]["employer"])
        self.assertFalse(me["access"]["admin"])
        self.assertFalse(me["access"]["career"])
        # Single membership: the organization is selected automatically.
        self.assertEqual(me["active_organization"]["slug"], "acme")
        self.assertNotEqual(client.session_key, session_before)  # rotated at MFA

        self.assertEqual(client.get("/organization/members").status_code, 200)
        # Setup again is refused once enrolled.
        self.assertError(client.post("/auth/mfa/totp/setup"), 409, "conflict")

        events = set(
            AuditEvent.objects.filter(target_user=self.user).values_list("event_type", "outcome")
        )
        self.assertIn(("mfa.enrolled", "success"), events)
        self.assertIn(("mfa.verification_failed", "failure"), events)

    def test_mfa_verification_is_per_session(self):
        device = enroll_totp(self.user)
        first = signed_in(self.user)
        self.assertEqual(
            first.post("/auth/mfa/verify", {"code": totp_code(device)}).status_code, 200
        )
        second = signed_in(self.user)
        self.assertError(second.get("/organization/members"), 403, "mfa_required")
        self.assertEqual(first.get("/organization/members").status_code, 200)

    def test_totp_code_cannot_be_replayed(self):
        device = enroll_totp(self.user)
        code = totp_code(device)
        first = signed_in(self.user)
        self.assertEqual(first.post("/auth/mfa/verify", {"code": code}).status_code, 200)
        second = signed_in(self.user)
        self.assertError(second.post("/auth/mfa/verify", {"code": code}), 400, "invalid_code")

    def test_recovery_code_works_once(self):
        enroll_totp(self.user)
        client = signed_in(self.user)
        # Enrollment through the API issues the codes; here we create them directly.
        from django_otp.plugins.otp_static.models import StaticDevice

        static = StaticDevice.objects.create(user=self.user, name="recovery", confirmed=True)
        StaticToken.objects.create(device=static, token="abcd2345efgh6789")
        StaticToken.objects.create(device=static, token="zzzz2345efgh6789")
        response = client.post("/auth/mfa/verify", {"recovery_code": "ABCD-2345-EFGH-6789"})
        self.assertEqual(response.status_code, 200, response.content)
        self.assertTrue(response.json()["user"]["mfa"]["verified"])
        again = signed_in(self.user)
        self.assertError(
            again.post("/auth/mfa/verify", {"recovery_code": "abcd2345efgh6789"}),
            400,
            "invalid_code",
        )
        event = AuditEvent.objects.get(event_type="mfa.recovery_code_used")
        self.assertEqual(event.metadata, {"count": 1})

    def test_verify_requires_exactly_one_field_and_rejects_unknown(self):
        enroll_totp(self.user)
        client = signed_in(self.user)
        self.assertError(client.post("/auth/mfa/verify", {}), 400, "invalid_request")
        self.assertError(
            client.post("/auth/mfa/verify", {"code": "123456", "recovery_code": "x"}),
            400,
            "invalid_request",
        )
        self.assertError(
            client.post("/auth/mfa/verify", {"code": "123456", "trust": True}),
            400,
            "invalid_request",
        )

    def test_mfa_throttled_per_user(self):
        enroll_totp(self.user)
        client = signed_in(self.user)
        for _ in range(10):
            client.post("/auth/mfa/verify", {"code": "000000"})
        self.assertError(client.post("/auth/mfa/verify", {"code": "000000"}), 429, "throttled")

    def test_candidates_cannot_use_mfa_endpoints(self):
        candidate = make_user("cand@example.test", candidate=True)
        client = signed_in(candidate)
        self.assertError(client.post("/auth/mfa/totp/setup"), 403, "permission_denied")
        self.assertError(
            client.post("/auth/mfa/verify", {"code": "123456"}), 403, "permission_denied"
        )
        self.assertFalse(TOTPDevice.objects.filter(user=candidate).exists())

    def test_mfa_endpoints_require_session(self):
        self.assertError(ApiClient().post("/auth/mfa/totp/setup"), 401, "not_authenticated")

    def test_reset_mfa_command_removes_devices_and_sessions(self):
        from django.core.management import call_command

        enroll_totp(self.user)
        client = signed_in(self.user)
        call_command("reset_mfa", email=self.user.email, stdout=io.StringIO())
        self.assertFalse(TOTPDevice.objects.filter(user=self.user).exists())
        self.assertError(client.get("/me"), 401, "not_authenticated")
        event = AuditEvent.objects.get(event_type="mfa.reset")
        self.assertIsNone(event.actor)
        self.assertEqual(event.target_user, self.user)
        self.assertTrue(event.request_id)
