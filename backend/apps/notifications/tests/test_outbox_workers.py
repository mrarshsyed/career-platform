"""Checkpoint 1 with real transactions: concurrent workers (E8) and a real Celery
worker over Redis (E12). Synthetic accounts only."""

from __future__ import annotations

import os
import tempfile
import threading
import time
from collections import Counter
from contextlib import contextmanager
from urllib.parse import urlsplit

from django.conf import settings
from django.core import mail
from django.db import connections
from django.test import override_settings

from apps.core.testing import (
    DEFAULT_PASSWORD,
    ApiClient,
    TruncatingTestCase,
    dispatcher_stopped,
    require_service,
)
from apps.identity import emails
from apps.identity.models import User
from apps.notifications import outbox
from apps.notifications.models import EmailMessage
from apps.notifications.testing import RecordingBackend, celery_broker

MESSAGES = 24
WORKERS = 4
ROUNDS = 3


@override_settings(EMAIL_BACKEND="apps.notifications.testing.RecordingBackend")
class ConcurrentWorkerTests(TruncatingTestCase):
    def test_each_message_is_sent_exactly_once_by_concurrent_workers(self):  # E8
        for round_ in range(ROUNDS):
            with self.subTest(round=round_):
                RecordingBackend.reset()
                with dispatcher_stopped():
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


class RealWorkerTests(TruncatingTestCase):
    """A real dispatcher: Celery beat publishes the outbox sweep to Redis and a Celery
    worker runs it. Web requests publish nothing."""

    def setUp(self):
        super().setUp()
        broker = urlsplit(settings.CELERY_BROKER_URL)
        require_service("Redis", broker.hostname or "127.0.0.1", broker.port or 6379)
        mail.outbox = []

    @contextmanager
    def dispatcher(self):
        from celery.beat import EmbeddedService
        from celery.contrib.testing.worker import start_worker

        with (
            tempfile.TemporaryDirectory() as directory,
            celery_broker() as app,
            start_worker(app, pool="solo", perform_ping_check=False, loglevel="WARNING"),
        ):
            beat = EmbeddedService(
                app, thread=True, schedule_filename=os.path.join(directory, "beat-schedule")
            )
            beat.start()
            try:
                yield
            finally:
                beat.stop()
                beat.join(10)

    def wait_for_mail(self, count, seconds=30):
        deadline = time.monotonic() + seconds
        while time.monotonic() < deadline and len(mail.outbox) < count:
            time.sleep(0.2)

    def test_a_celery_worker_over_redis_delivers_the_email(self):  # E12
        with self.dispatcher():
            response = ApiClient(dispatch=False).post(
                "/auth/register", {"email": "worker@example.test", "full_name": "W"}
            )
            self.assertEqual(response.status_code, 202)
            self.wait_for_mail(1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/verify-email?uid=", mail.outbox[0].body)
        message = EmailMessage.objects.get()
        self.assertEqual((message.state, message.attempts), (EmailMessage.State.SENT, 1))

    def test_recovery_queued_during_a_redis_outage_is_delivered_by_the_dispatcher(self):  # E11
        user = User.objects.create_user(
            email="known@example.test",
            password=DEFAULT_PASSWORD,
            full_name="Known",
            is_candidate=True,
        )
        user.email_verified_at = user.date_joined
        user.save()
        client = ApiClient(dispatch=False)
        with celery_broker("redis://127.0.0.1:1/0"):  # Redis unreachable
            responses = [
                client.post("/auth/password-reset/request", {"email": email})
                for email in (user.email, "nobody@example.test")
            ]
        self.assertEqual(
            [(r.status_code, r.content) for r in responses],
            [(responses[0].status_code, responses[0].content)] * 2,
        )
        self.assertEqual(responses[0].status_code, 202)
        self.assertEqual(EmailMessage.objects.get().state, EmailMessage.State.PENDING)
        self.assertEqual(mail.outbox, [])
        with self.dispatcher():  # Redis back; beat and the worker start
            self.wait_for_mail(1)
            time.sleep(2 * settings.EMAIL_DISPATCH_INTERVAL_SECONDS)  # further sweeps
        self.assertEqual([m.to for m in mail.outbox], [[user.email]])
        message = EmailMessage.objects.get()
        self.assertEqual((message.state, message.attempts), (EmailMessage.State.SENT, 1))
