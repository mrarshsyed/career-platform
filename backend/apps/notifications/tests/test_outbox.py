"""Checkpoint 1: the email outbox (docs/package-2b/ACCEPTANCE_TESTS.md, E1 to E7, E9 to
E11, E13, E14). Synthetic accounts and addresses only."""

from __future__ import annotations

import contextlib
import hashlib
import io
import time
from datetime import datetime, timedelta
from unittest import mock

from django.conf import settings
from django.core import mail
from django.core.management import CommandError, call_command
from django.test import override_settings
from django.utils import timezone

from apps.core.testing import (
    DEFAULT_PASSWORD,
    ApiClient,
    ApiTestCase,
    dispatcher_stopped,
    link_params,
)
from apps.identity import emails
from apps.identity.models import User
from apps.identity.tokens import email_verification_tokens, password_reset_tokens
from apps.notifications import outbox
from apps.notifications.models import EmailMessage
from apps.notifications.testing import RecordingBackend, celery_broker

State = EmailMessage.State
NEW_PASSWORD = "another-strong-passphrase-19"


def later(hours: float):
    return datetime.now() + timedelta(hours=hours)


def make_candidate(email="grace@example.test", verified=True) -> User:
    user = User.objects.create_user(
        email=email, password=DEFAULT_PASSWORD, full_name="Grace", is_candidate=True
    )
    if verified:
        user.email_verified_at = user.date_joined
        user.save()
    else:
        user.set_unusable_password()
        user.save()
    return user


def make_due(message: EmailMessage) -> None:
    EmailMessage.objects.filter(pk=message.pk).update(
        next_attempt_at=timezone.now() - timedelta(seconds=1)
    )


class OutboxTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.client_ = ApiClient()

    def queue_reset(self, user) -> EmailMessage:
        with dispatcher_stopped():
            emails.send_password_reset(user)
        return EmailMessage.objects.latest("created_at")

    def reset_with(self, params, password=NEW_PASSWORD):
        return self.client_.post(
            "/auth/password-reset/confirm", {**params, "new_password": password}
        )


class RequestPathTests(OutboxTestCase):
    def test_request_writes_the_outbox_and_does_no_smtp(self):  # E1
        user = make_candidate()
        with dispatcher_stopped():
            response = self.client_.post("/auth/password-reset/request", {"email": user.email})
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"status": "reset_requested"})
        self.assertEqual(mail.outbox, [])  # nothing sent during the request
        message = EmailMessage.objects.get()
        self.assertEqual(
            (message.kind, message.state, message.attempts, message.recipient),
            ("password_reset", State.PENDING, 0, user.email),
        )

        self.assertEqual(outbox.dispatch_due(), 1)
        message.refresh_from_db()
        self.assertEqual((message.state, message.attempts), (State.SENT, 1))
        params = link_params(mail.outbox[0])
        self.assertEqual(self.reset_with(params).status_code, 200)
        self.assertError(self.reset_with(params, "yet-another-passphrase-27"), 400, "invalid_token")

    def test_each_public_flow_queues_its_message(self):  # E1
        with dispatcher_stopped():
            self.client_.post("/auth/register", {"email": "new@example.test", "full_name": "N"})
            self.client_.post("/auth/verify-email/resend", {"email": "new@example.test"})
            make_candidate("known@example.test")
            self.client_.post("/auth/register", {"email": "known@example.test", "full_name": "K"})
            self.client_.post("/auth/password-reset/request", {"email": "known@example.test"})
        kinds = list(EmailMessage.objects.order_by("created_at").values_list("kind", flat=True))
        self.assertEqual(
            kinds, ["verification", "verification", "account_exists", "password_reset"]
        )
        self.assertEqual(mail.outbox, [])
        self.assertEqual(outbox.dispatch_due(), 4)
        self.assertEqual(len(mail.outbox), 4)

    def test_known_and_unknown_addresses_get_identical_responses(self):  # E2
        make_candidate()
        with dispatcher_stopped():
            known = self.client_.post(
                "/auth/password-reset/request", {"email": "grace@example.test"}
            )
            unknown = self.client_.post(
                "/auth/password-reset/request", {"email": "nobody@example.test"}
            )
        self.assertEqual((known.status_code, known.json()), (unknown.status_code, unknown.json()))
        self.assertEqual(EmailMessage.objects.count(), 1)  # only where 2A sent an email


class OutageAndRetryTests(OutboxTestCase):
    @override_settings(EMAIL_BACKEND="apps.notifications.testing.OutageBackend")
    def test_smtp_outage_keeps_the_message_queued_without_leaking(self):  # E3, E13
        user = make_candidate()
        with self.assertLogs("apps.notifications", "INFO") as logs:
            # Eager Celery: the worker runs right after the request commits.
            response = self.client_.post("/auth/password-reset/request", {"email": user.email})
        self.assertEqual(response.status_code, 202)
        message = EmailMessage.objects.get()
        self.assertEqual((message.state, message.attempts), (State.PENDING, 1))
        self.assertGreater(message.next_attempt_at, timezone.now())
        self.assertEqual(message.last_error, "ConnectionRefusedError")
        output = "\n".join(logs.output)
        self.assertIn(f"message_id={message.pk}", output)
        self.assertNotIn("grace", output)
        self.assertNotIn("smtp.example.test", output)  # server text is not logged
        self.assertNotIn("token", output)

    def test_delivery_resumes_after_the_outage(self):  # E4
        user = make_candidate()
        message = self.queue_reset(user)
        with override_settings(EMAIL_BACKEND="apps.notifications.testing.OutageBackend"):
            outbox.dispatch_due()
        message.refresh_from_db()
        self.assertEqual(message.state, State.PENDING)
        self.assertEqual(outbox.dispatch_due(), 0)  # backing off: not due yet
        make_due(message)
        self.assertEqual(outbox.dispatch_due(), 1)
        message.refresh_from_db()
        self.assertEqual((message.state, message.attempts), (State.SENT, 2))
        self.assertEqual(self.reset_with(link_params(mail.outbox[0])).status_code, 200)

    def test_retries_are_bounded(self):  # E5
        message = self.queue_reset(make_candidate())
        with override_settings(EMAIL_BACKEND="apps.notifications.testing.OutageBackend"):
            for _ in range(message.max_attempts):
                make_due(message)
                self.assertEqual(outbox.dispatch_due(), 1)
            make_due(message)
            self.assertEqual(outbox.dispatch_due(), 0)
        message.refresh_from_db()
        self.assertEqual(
            (message.state, message.attempts, message.last_error),
            (State.FAILED, message.max_attempts, "ConnectionRefusedError"),
        )
        self.assertIsNotNone(message.finished_at)
        self.assertEqual(mail.outbox, [])

    def test_backoff_grows_and_is_capped(self):  # E5
        minutes = [outbox.backoff(n).total_seconds() / 60 for n in range(1, 10)]
        for expected, actual in zip([1, 2, 4, 8, 16, 32, 60, 60, 60], minutes, strict=True):
            self.assertGreaterEqual(actual, expected)
            self.assertLessEqual(actual, expected * 1.1)

    @override_settings(EMAIL_BACKEND="apps.notifications.testing.TemporaryRejectionBackend")
    def test_temporary_smtp_rejection_is_retried(self):  # E3
        message = self.queue_reset(make_candidate())
        outbox.dispatch_due()
        message.refresh_from_db()
        self.assertEqual((message.state, message.last_error), (State.PENDING, "SMTPDataError 451"))

    @override_settings(EMAIL_BACKEND="apps.notifications.testing.PermanentRejectionBackend")
    def test_permanent_rejection_fails_at_once(self):  # E5
        message = self.queue_reset(make_candidate())
        with self.assertLogs("apps.notifications", "WARNING") as logs:
            outbox.dispatch_due()
        message.refresh_from_db()
        self.assertEqual(
            (message.state, message.attempts, message.last_error),
            (State.FAILED, 1, "SMTPRecipientsRefused 550"),
        )
        self.assertNotIn("grace", "\n".join(logs.output))


class LinkSafetyTests(OutboxTestCase):
    def test_a_message_past_its_link_lifetime_is_expired_not_sent(self):  # E6
        message = self.queue_reset(make_candidate())
        with mock.patch.object(password_reset_tokens, "_now", return_value=later(1.1)):
            outbox.dispatch_due()
        message.refresh_from_db()
        self.assertEqual((message.state, message.last_error), (State.EXPIRED, "link_expired"))
        self.assertEqual(mail.outbox, [])

    def test_link_expiry_counts_from_the_request(self):  # E6
        message = self.queue_reset(make_candidate())
        # Delivered half an hour late, the link still expires one hour after the request.
        with mock.patch.object(password_reset_tokens, "_now", return_value=later(0.5)):
            outbox.dispatch_due()
        message.refresh_from_db()
        self.assertEqual(message.state, State.SENT)
        params = link_params(mail.outbox[0])
        with mock.patch.object(password_reset_tokens, "_now", return_value=later(1.05)):
            self.assertError(self.reset_with(params), 400, "invalid_token")
        with mock.patch.object(password_reset_tokens, "_now", return_value=later(0.95)):
            self.assertEqual(self.reset_with(params).status_code, 200)

    def test_account_state_change_supersedes_a_queued_link(self):  # E7
        user = make_candidate()
        message = self.queue_reset(user)
        user.set_password(NEW_PASSWORD)  # e.g. reset completed through an earlier link
        user.save()
        outbox.dispatch_due()
        message.refresh_from_db()
        self.assertEqual((message.state, message.last_error), (State.SUPERSEDED, "state_changed"))
        self.assertEqual(mail.outbox, [])

    def test_verification_is_not_sent_once_the_account_is_verified(self):  # E7
        user = make_candidate(verified=False)
        with dispatcher_stopped():
            emails.send_verification(user)
        user.email_verified_at = timezone.now()
        user.save()
        outbox.dispatch_due()
        message = EmailMessage.objects.get()
        self.assertEqual((message.state, message.last_error), (State.SUPERSEDED, "recipient_rule"))
        self.assertEqual(mail.outbox, [])

    def test_changed_address_supersedes_the_message(self):  # E7
        user = make_candidate()
        message = self.queue_reset(user)
        User.objects.filter(pk=user.pk).update(email="other@example.test")
        outbox.dispatch_due()
        message.refresh_from_db()
        self.assertEqual(message.state, State.SUPERSEDED)
        self.assertEqual(mail.outbox, [])

    def test_inactive_account_gets_no_reset_link(self):  # E7
        user = make_candidate()
        message = self.queue_reset(user)
        User.objects.filter(pk=user.pk).update(is_active=False)
        outbox.dispatch_due()
        message.refresh_from_db()
        self.assertEqual(message.state, State.SUPERSEDED)

    def test_outbox_stores_a_digest_never_the_token_or_body(self):  # E13
        user = make_candidate(verified=False)
        with dispatcher_stopped():
            emails.send_verification(user)
        outbox.dispatch_due()
        message = EmailMessage.objects.get()
        token = link_params(mail.outbox[0])["token"]
        self.assertEqual(message.token_digest, hashlib.sha256(token.encode()).hexdigest())
        stored = " ".join(
            str(value) for value in EmailMessage.objects.values().get(pk=message.pk).values()
        )
        self.assertNotIn(token, stored)
        self.assertNotIn("verify-email", stored)
        self.assertTrue(email_verification_tokens.check_token(user, token))

    def test_duplicate_deliveries_share_a_message_id(self):  # E9 support
        message = self.queue_reset(make_candidate())
        outbox.dispatch_due()
        self.assertEqual(mail.outbox[0].extra_headers["Message-ID"], f"<{message.pk}@localhost>")


@override_settings(EMAIL_BACKEND="apps.notifications.testing.RecordingBackend")
class WorkerFailureTests(OutboxTestCase):
    def setUp(self):
        super().setUp()
        RecordingBackend.reset()

    def test_failure_after_dispatch_is_resent_once_the_lease_expires(self):  # E9
        message = self.queue_reset(make_candidate())
        claimed = outbox.claim()
        real_finish = outbox._finish

        def crash(*args, **kwargs):
            raise SystemExit("worker killed after SMTP accepted the message")

        with mock.patch.object(outbox, "_finish", crash), self.assertRaises(SystemExit):
            outbox.deliver(claimed)
        self.assertEqual(len(RecordingBackend.sent), 1)  # the server accepted it
        message.refresh_from_db()
        self.assertEqual(message.state, State.SENDING)  # outcome never recorded

        # While the lease is valid no other worker touches it.
        self.assertEqual(outbox.dispatch_due(), 0)
        self.assertIsNone(outbox.claim(pk=message.pk))

        # After the lease expires the sweep resends it: a documented duplicate.
        EmailMessage.objects.filter(pk=message.pk).update(
            lease_expires_at=timezone.now() - timedelta(seconds=1)
        )
        self.assertIs(outbox._finish, real_finish)
        self.assertEqual(outbox.dispatch_due(), 1)
        message.refresh_from_db()
        self.assertEqual((message.state, message.attempts), (State.SENT, 2))
        self.assertEqual(len(RecordingBackend.sent), 2)
        ids = {m.extra_headers["Message-ID"] for m in RecordingBackend.sent}
        self.assertEqual(len(ids), 1)

    def test_a_worker_that_lost_its_lease_cannot_overwrite_the_outcome(self):  # E10
        message = self.queue_reset(make_candidate())
        stale = outbox.claim()
        EmailMessage.objects.filter(pk=message.pk).update(
            lease_expires_at=timezone.now() - timedelta(seconds=1)
        )
        fresh = outbox.claim()
        self.assertNotEqual(stale.claim_token, fresh.claim_token)
        outbox._finish(stale, State.FAILED, error="Stale")  # too late: no effect
        message.refresh_from_db()
        self.assertEqual((message.state, message.claim_token), (State.SENDING, fresh.claim_token))
        self.assertEqual(outbox.deliver(fresh), State.SENT)
        message.refresh_from_db()
        self.assertEqual((message.state, message.last_error), (State.SENT, ""))


class AbandonedFinalAttemptTests(OutboxTestCase):
    def test_a_dead_worker_on_the_last_attempt_ends_in_failed(self):
        message = self.queue_reset(make_candidate())
        EmailMessage.objects.filter(pk=message.pk).update(
            state=State.SENDING,
            attempts=message.max_attempts,
            lease_expires_at=timezone.now() - timedelta(seconds=1),
        )
        self.assertEqual(outbox.dispatch_due(), 0)  # never exceeds the attempt limit
        message.refresh_from_db()
        self.assertEqual((message.state, message.last_error), (State.FAILED, "lease_expired"))
        self.assertEqual(mail.outbox, [])


class BrokerOutageTests(OutboxTestCase):
    """Review finding 2: the public request path never touches the broker."""

    @staticmethod
    def broker_spies():
        from celery import Celery
        from celery.app.task import Task
        from kombu import Connection
        from kombu.messaging import Producer

        return [
            mock.patch.object(Task, "apply_async", autospec=True),
            mock.patch.object(Celery, "send_task", autospec=True),
            mock.patch.object(Producer, "publish", autospec=True),
            mock.patch.object(Connection, "connect", autospec=True),
        ]

    def test_recovery_during_redis_outage_is_identical_and_makes_no_broker_call(self):  # E11
        known = make_candidate()
        client = ApiClient(dispatch=False)
        spies = self.broker_spies()
        # Nothing listens on port 1: any broker use would fail or hang.
        with celery_broker("redis://127.0.0.1:1/0"), contextlib.ExitStack() as stack:
            mocks = [stack.enter_context(spy) for spy in spies]
            responses, callbacks = [], []
            for email in (known.email, "nobody@example.test"):
                with self.captureOnCommitCallbacks(execute=False) as hooks:
                    started = time.monotonic()
                    responses.append(client.post("/auth/password-reset/request", {"email": email}))
                    elapsed = time.monotonic() - started
                callbacks.extend(hooks)
                self.assertLess(elapsed, 2)
        for spy in mocks:
            self.assertEqual(spy.call_count, 0, spy)  # no broker call from either request
        self.assertEqual(callbacks, [])  # nothing deferred to run after the commit
        known_response, unknown_response = responses
        self.assertEqual(known_response.status_code, 202)
        self.assertEqual(
            (known_response.status_code, known_response.content),
            (unknown_response.status_code, unknown_response.content),
        )
        message = EmailMessage.objects.get()  # only the known address has a message
        self.assertEqual((message.state, message.attempts), (State.PENDING, 0))
        self.assertEqual(mail.outbox, [])
        # Once the dispatcher is available it delivers the committed row, once.
        self.assertEqual(outbox.dispatch_due(), 1)
        self.assertEqual(outbox.dispatch_due(), 0)
        self.assertEqual([m.to for m in mail.outbox], [[known.email]])
        params = link_params(mail.outbox[0])
        confirm = {**params, "new_password": "a-new-synthetic-passphrase-77"}
        self.assertEqual(client.post("/auth/password-reset/confirm", confirm).status_code, 200)

    def test_the_dispatcher_runs_every_few_seconds(self):
        entry = settings.CELERY_BEAT_SCHEDULE["dispatch-due-emails"]
        self.assertEqual(entry["task"], "notifications.dispatch_due_emails")
        self.assertLessEqual(entry["schedule"], 5)


class OperatorCommandTests(OutboxTestCase):
    def run_command(self, *args) -> str:
        out = io.StringIO()
        call_command("email_outbox", *args, stdout=out)
        return out.getvalue()

    def test_failed_messages_are_listed_masked_and_can_be_retried(self):  # E14
        message = self.queue_reset(make_candidate())
        sent = self.queue_reset(make_candidate("ada@example.test"))
        outbox.dispatch_due()  # sends both
        EmailMessage.objects.filter(pk=message.pk).update(
            state=State.FAILED, last_error="SMTPDataError 554"
        )

        listing = self.run_command("list", "--state", "failed")
        self.assertIn(str(message.pk), listing)
        self.assertIn("g***@example.test", listing)
        self.assertNotIn("grace@example.test", listing)
        self.assertNotIn(str(sent.pk), listing)
        self.assertIn("grace@example.test", self.run_command("list", "--show-recipient"))
        self.assertIn("attempts=", self.run_command("show", str(message.pk)))

        with self.assertRaises(CommandError):
            self.run_command("retry", str(sent.pk))  # only failed messages
        with dispatcher_stopped():
            self.assertIn("Re-queued", self.run_command("retry", str(message.pk)))
        message.refresh_from_db()
        self.assertEqual((message.state, message.attempts), (State.PENDING, 0))
        with self.assertRaises(CommandError):
            self.run_command("show", "not-a-uuid")
