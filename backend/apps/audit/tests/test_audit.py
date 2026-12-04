"""Audit events are append-only and never carry secrets."""

from __future__ import annotations

import json
import logging

from django.core import mail
from django.db import DatabaseError, connection, transaction

from apps.audit.models import AuditEvent
from apps.audit.services import record
from apps.core.logging import RedactingFilter
from apps.core.testing import DEFAULT_PASSWORD, ApiClient, ApiTestCase, delivered, link_params
from apps.identity import emails
from apps.tenancy.testing import make_user


class AuditTests(ApiTestCase):
    def test_metadata_is_allow_listed(self):
        event = record(
            "x.test",
            "success",
            metadata={"token": "s3cret", "count": 2, "password": "p", "code": "123456"},
        )
        self.assertEqual(event.metadata, {"count": 2})

    def test_model_refuses_update_and_delete(self):
        event = record("x.test", "success")
        with self.assertRaises(RuntimeError):
            event.save()
        with self.assertRaises(RuntimeError):
            event.delete()

    def test_database_trigger_refuses_update_delete_truncate(self):
        record("x.test", "success")
        for sql in (
            "UPDATE audit_auditevent SET outcome = 'denied'",
            "DELETE FROM audit_auditevent",
            "TRUNCATE audit_auditevent",
        ):
            with (
                self.subTest(sql=sql),
                self.assertRaises(DatabaseError),
                transaction.atomic(),
                connection.cursor() as cursor,
            ):
                cursor.execute(sql)
        with self.assertRaises(DatabaseError), transaction.atomic():
            AuditEvent.objects.all().update(outcome="denied")
        self.assertEqual(AuditEvent.objects.count(), 1)

    def test_no_secrets_in_any_audit_event_after_full_flow(self):
        user = make_user("ada@example.test", candidate=True, verified=False)
        delivered(emails.send_verification, user)
        verify = link_params(mail.outbox[-1])
        client = ApiClient()
        client.post("/auth/verify-email", verify)
        client.post("/auth/verify-email", verify)  # failure event
        client.post("/auth/login", {"email": user.email, "password": DEFAULT_PASSWORD})
        client.post("/auth/password-reset/request", {"email": user.email})
        reset = link_params(mail.outbox[-1])
        new_password = "brand-new-passphrase-31"
        client.post("/auth/password-reset/confirm", {**reset, "new_password": new_password})
        dump = json.dumps(
            list(AuditEvent.objects.values("event_type", "metadata", "request_id")), default=str
        )
        for secret in (
            verify["token"],
            reset["token"],
            DEFAULT_PASSWORD,
            new_password,
            client.session_key or "no-session",
        ):
            self.assertNotIn(secret, dump)
        for event in AuditEvent.objects.all():
            self.assertTrue(event.request_id)

    def test_log_redaction(self):
        record_ = logging.LogRecord("x", logging.INFO, __file__, 1, "msg %s", ({"a": 1},), None)
        record_.args = {"password": "p", "csrftoken": "c", "email": "e"}
        RedactingFilter().filter(record_)
        self.assertEqual(record_.args.get("password"), "[REDACTED]")
        self.assertEqual(record_.args.get("csrftoken"), "[REDACTED]")
        self.assertEqual(record_.args.get("email"), "e")
