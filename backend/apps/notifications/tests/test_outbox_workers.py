"""Checkpoint 1 with real transactions: concurrent workers (E8) and a real Celery
worker over Redis (E12). Synthetic accounts only."""

from __future__ import annotations

import threading
import time
from collections import Counter
from urllib.parse import urlsplit

from django.conf import settings
from django.core import mail
from django.db import connection, connections
from django.test import TransactionTestCase, override_settings

from apps.core.testing import DEFAULT_PASSWORD, ApiClient, require_service
from apps.identity import emails
from apps.identity.models import User
from apps.notifications import outbox
from apps.notifications.models import EmailMessage
from apps.notifications.testing import RecordingBackend, celery_broker, unpublished

MESSAGES = 24
WORKERS = 4
ROUNDS = 3


class OutboxTransactionTestCase(TransactionTestCase):
    def _fixture_teardown(self):
        # TRUNCATE between tests; the append-only audit table rejects it by design
        # (audit.0002), so its trigger is suspended for this cleanup only.
        with connection.cursor() as cursor:
            cursor.execute("ALTER TABLE audit_auditevent DISABLE TRIGGER USER")
        try:
            super()._fixture_teardown()
        finally:
            with connection.cursor() as cursor:
                cursor.execute("ALTER TABLE audit_auditevent ENABLE TRIGGER USER")


@override_settings(EMAIL_BACKEND="apps.notifications.testing.RecordingBackend")
class ConcurrentWorkerTests(OutboxTransactionTestCase):
    def test_each_message_is_sent_exactly_once_by_concurrent_workers(self):  # E8
        for round_ in range(ROUNDS):
            with self.subTest(round=round_):
                RecordingBackend.reset()
                with unpublished():
                    for index in range(MESSAGES):
                        user = User.objects.create_user(
                            email=f"c{round_}-{index}@example.test",
                            password=DEFAULT_PASSWORD,
                            full_name="Candidate",
                            is_candidate=True,
                            email_verified_at=None,
                        )
                        user.email_verified_at = user.date_joined
                        user.save()
                        emails.send_password_reset(user)

                barrier = threading.Barrier(WORKERS)
                processed = [0] * WORKERS

                def worker(index, barrier=barrier, processed=processed):
                    try:
                        barrier.wait()
                        processed[index] = outbox.dispatch_due(limit=MESSAGES)
                    finally:
                        connections.close_all()

                threads = [threading.Thread(target=worker, args=(i,)) for i in range(WORKERS)]
                for thread in threads:
                    thread.start()
                for thread in threads:
                    thread.join(60)

                self.assertEqual(sum(processed), MESSAGES, processed)
                recipients = Counter(m.to[0] for m in RecordingBackend.sent)
                self.assertEqual(len(recipients), MESSAGES)
                self.assertEqual(set(recipients.values()), {1})  # nobody got two
                rows = EmailMessage.objects.filter(recipient__startswith=f"c{round_}-")
                self.assertEqual(
                    set(rows.values_list("state", "attempts")), {(EmailMessage.State.SENT, 1)}
                )


class RealWorkerTests(OutboxTransactionTestCase):
    def setUp(self):
        super().setUp()
        broker = urlsplit(settings.CELERY_BROKER_URL)
        require_service("Redis", broker.hostname or "127.0.0.1", broker.port or 6379)
        mail.outbox = []

    def test_a_celery_worker_over_redis_delivers_the_email(self):  # E12
        from celery.contrib.testing.worker import start_worker

        with (
            celery_broker() as app,
            start_worker(app, pool="solo", perform_ping_check=False, loglevel="WARNING"),
        ):
            response = ApiClient().post(
                "/auth/register", {"email": "worker@example.test", "full_name": "W"}
            )
            self.assertEqual(response.status_code, 202)
            deadline = time.monotonic() + 20
            while time.monotonic() < deadline and not mail.outbox:
                time.sleep(0.2)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/verify-email?uid=", mail.outbox[0].body)
        message = EmailMessage.objects.get()
        self.assertEqual((message.state, message.attempts), (EmailMessage.State.SENT, 1))
