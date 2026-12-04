"""Review finding 2: MFA verification and enrollment are concurrency-safe on PostgreSQL.

These tests commit real transactions and send simultaneous requests from separate
threads, each with its own database connection, released together by a barrier.
"""

from __future__ import annotations

import threading
from collections import Counter

from django.core.cache import cache
from django.db import IntegrityError, connection, connections, transaction
from django.test import TransactionTestCase
from django_otp.plugins.otp_static.models import StaticDevice, StaticToken
from django_otp.plugins.otp_totp.models import TOTPDevice

from apps.audit.models import AuditEvent
from apps.core.testing import totp_code
from apps.tenancy.testing import add_member, enroll_totp, make_org, make_user, signed_in

ATTEMPTS = 5  # repetitions per scenario, to give a race many chances to show
PARALLEL = 4  # simultaneous submissions per repetition


def simultaneously(calls):
    """Run each callable in its own thread, released at the same moment."""
    barrier = threading.Barrier(len(calls))
    results = [None] * len(calls)

    def worker(index, call):
        try:
            barrier.wait()
            results[index] = call()
        except Exception as exc:  # surfaced to the test as a result
            results[index] = exc
        finally:
            connections.close_all()

    threads = [threading.Thread(target=worker, args=pair) for pair in enumerate(calls)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(30)
    return results


class ConcurrencyTestCase(TransactionTestCase):
    def setUp(self):
        super().setUp()
        cache.clear()

    def _fixture_teardown(self):
        # TransactionTestCase empties every table with TRUNCATE between tests. The
        # append-only audit table rejects TRUNCATE by design (audit.0002), so the
        # trigger is suspended for this cleanup only and restored straight after.
        with connection.cursor() as cursor:
            cursor.execute("ALTER TABLE audit_auditevent DISABLE TRIGGER USER")
        try:
            super()._fixture_teardown()
        finally:
            with connection.cursor() as cursor:
                cursor.execute("ALTER TABLE audit_auditevent ENABLE TRIGGER USER")


class RecoveryCodeRaceTests(ConcurrencyTestCase):
    def test_one_recovery_code_is_accepted_exactly_once(self):
        for attempt in range(ATTEMPTS):
            with self.subTest(attempt=attempt):
                user = make_user(f"owner{attempt}@example.test")
                add_member(user, make_org(f"acme{attempt}"), "owner")
                enroll_totp(user)
                device = StaticDevice.objects.create(user=user, name="recovery", confirmed=True)
                StaticToken.objects.create(device=device, token="race1234")
                StaticToken.objects.create(device=device, token="spare5678")
                clients = [signed_in(user) for _ in range(PARALLEL)]

                responses = simultaneously(
                    [
                        (lambda c=c: c.post("/auth/mfa/verify", {"recovery_code": "race1234"}))
                        for c in clients
                    ]
                )

                statuses = Counter(getattr(r, "status_code", repr(r)) for r in responses)
                self.assertEqual(statuses, Counter({200: 1, 400: PARALLEL - 1}), statuses)
                remaining = list(device.token_set.values_list("token", flat=True))
                self.assertEqual(remaining, ["spare5678"])
                used = AuditEvent.objects.filter(
                    target_user=user, event_type="mfa.recovery_code_used"
                )
                self.assertEqual(used.count(), 1)


class TotpReplayRaceTests(ConcurrencyTestCase):
    def test_one_totp_code_is_accepted_exactly_once(self):
        for attempt in range(ATTEMPTS):
            with self.subTest(attempt=attempt):
                user = make_user(f"admin{attempt}@example.test", platform_admin=True)
                device = enroll_totp(user)
                clients = [signed_in(user) for _ in range(PARALLEL)]
                code = totp_code(device)

                responses = simultaneously(
                    [
                        (lambda c=c, code=code: c.post("/auth/mfa/verify", {"code": code}))
                        for c in clients
                    ]
                )

                statuses = Counter(getattr(r, "status_code", repr(r)) for r in responses)
                self.assertEqual(statuses[200], 1, statuses)


class EnrollmentRaceTests(ConcurrencyTestCase):
    def test_concurrent_confirmations_create_one_confirmed_device(self):
        for attempt in range(ATTEMPTS):
            with self.subTest(attempt=attempt):
                user = make_user(f"rec{attempt}@example.test")
                add_member(user, make_org(f"org{attempt}"), "recruiter")
                clients = [signed_in(user) for _ in range(PARALLEL)]
                self.assertEqual(clients[0].post("/auth/mfa/totp/setup").status_code, 200)
                pending = TOTPDevice.objects.get(user=user, confirmed=False)
                code = totp_code(pending)

                responses = simultaneously(
                    [
                        (lambda c=c, code=code: c.post("/auth/mfa/totp/confirm", {"code": code}))
                        for c in clients
                    ]
                )

                statuses = Counter(getattr(r, "status_code", repr(r)) for r in responses)
                self.assertEqual(statuses[200], 1, statuses)
                self.assertEqual(statuses[409], PARALLEL - 1, statuses)
                self.assertEqual(TOTPDevice.objects.filter(user=user, confirmed=True).count(), 1)
                self.assertEqual(StaticDevice.objects.filter(user=user).count(), 1)
                self.assertEqual(
                    AuditEvent.objects.filter(target_user=user, event_type="mfa.enrolled").count(),
                    1,
                )

    def test_concurrent_setup_leaves_one_pending_device(self):
        user = make_user("setup@example.test")
        add_member(user, make_org("acme"), "admin")
        clients = [signed_in(user) for _ in range(PARALLEL)]
        responses = simultaneously([(lambda c=c: c.post("/auth/mfa/totp/setup")) for c in clients])
        self.assertTrue(all(getattr(r, "status_code", None) == 200 for r in responses))
        self.assertEqual(TOTPDevice.objects.filter(user=user, confirmed=False).count(), 1)


class DeviceUniquenessConstraintTests(ConcurrencyTestCase):
    """The partial unique indexes (identity.0002) hold even without the application lock."""

    def test_second_confirmed_device_is_rejected_by_the_database(self):
        user = make_user("db@example.test")
        TOTPDevice.objects.create(user=user, name="a", confirmed=True)
        TOTPDevice.objects.create(user=user, name="pending", confirmed=False)  # allowed
        with self.assertRaises(IntegrityError), transaction.atomic():
            TOTPDevice.objects.create(user=user, name="b", confirmed=True)
        StaticDevice.objects.create(user=user, name="recovery", confirmed=True)
        with self.assertRaises(IntegrityError), transaction.atomic():
            StaticDevice.objects.create(user=user, name="recovery", confirmed=True)


class RotationAfterRevocationTests(ConcurrencyTestCase):
    """Review finding: an in-flight MFA request must not recreate a revoked session."""

    def setUp(self):
        super().setUp()
        self.user = make_user("emp@example.test")
        add_member(self.user, make_org("acme"), "owner")
        self.device = enroll_totp(self.user)
        self.client_ = signed_in(self.user)

    def assert_no_live_session(self):
        from django.contrib.sessions.models import Session

        from apps.identity.models import UserSession

        self.assertFalse(UserSession.objects.filter(user=self.user).exists())
        live = [s for s in Session.objects.all() if s.get_decoded().get("_auth_user_id")]
        self.assertEqual(live, [])
        self.assertEqual(self.client_.get("/me").status_code, 401)

    def test_revocation_before_rotation_is_not_undone(self):
        """The session is revoked after the MFA request was authenticated but before it
        rotates the session: the request must fail and create nothing."""
        from unittest import mock

        from apps.identity import sessions, views

        arrived, proceed = threading.Event(), threading.Event()
        real_lock = views._lock_user

        def paused_lock(user):
            arrived.set()
            proceed.wait(10)
            return real_lock(user)

        result = {}

        def mfa_request():
            try:
                result["response"] = self.client_.post(
                    "/auth/mfa/verify", {"code": totp_code(self.device)}
                )
            finally:
                connections.close_all()

        with mock.patch.object(views, "_lock_user", paused_lock):
            thread = threading.Thread(target=mfa_request)
            thread.start()
            self.assertTrue(arrived.wait(10))
            revoked = sessions.revoke(self.user)  # e.g. a password reset elsewhere
            proceed.set()
            thread.join(30)

        self.assertEqual(revoked, 1)
        self.assertEqual(result["response"].status_code, 401, result["response"].content)
        self.assert_no_live_session()
        self.device.refresh_from_db()
        self.assertEqual(self.device.last_t, -1)  # the code was not consumed either

    def test_revocation_during_rotation_waits_and_then_ends_the_new_session(self):
        """A revocation that starts while the MFA request holds the account lock waits for
        it, then revokes the rotated session too."""
        from unittest import mock

        from apps.identity import sessions

        rotated, proceed = threading.Event(), threading.Event()
        real_rotate = sessions.rotate

        def paused_rotate(request):
            real_rotate(request)
            rotated.set()
            proceed.wait(10)

        result = {}

        def mfa_request():
            try:
                result["response"] = self.client_.post(
                    "/auth/mfa/verify", {"code": totp_code(self.device)}
                )
            finally:
                connections.close_all()

        def revoke():
            try:
                result["revoked"] = sessions.revoke(self.user)
            finally:
                connections.close_all()

        with mock.patch.object(sessions, "rotate", paused_rotate):
            mfa = threading.Thread(target=mfa_request)
            mfa.start()
            self.assertTrue(rotated.wait(10))
            revoker = threading.Thread(target=revoke)
            revoker.start()
            revoker.join(1)
            self.assertTrue(revoker.is_alive(), "revocation must wait for the account lock")
            proceed.set()
            mfa.join(30)
            revoker.join(30)

        self.assertIn(result["response"].status_code, (200, 400))
        self.assertEqual(result["revoked"], 1)  # the rotated session, registered in time
        self.assert_no_live_session()
