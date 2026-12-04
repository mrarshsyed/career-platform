"""Email backends and helpers for outbox tests (synthetic data only)."""

from __future__ import annotations

import smtplib
import threading
from contextlib import contextmanager
from unittest import mock

from django.core.mail.backends.base import BaseEmailBackend

from . import outbox


class RecordingBackend(BaseEmailBackend):
    """Thread-safe record of sent messages, shared by every instance."""

    lock = threading.Lock()
    sent: list = []

    def send_messages(self, messages):
        with self.lock:
            self.sent.extend(messages)
        return len(messages)

    @classmethod
    def reset(cls):
        with cls.lock:
            cls.sent.clear()


class OutageBackend(BaseEmailBackend):
    """The SMTP server is unreachable."""

    def send_messages(self, messages):
        raise ConnectionRefusedError(111, "Connection refused to smtp.example.test")


class TemporaryRejectionBackend(BaseEmailBackend):
    def send_messages(self, messages):
        raise smtplib.SMTPDataError(451, b"try again later for grace@example.test")


class PermanentRejectionBackend(BaseEmailBackend):
    def send_messages(self, messages):
        address = messages[0].to[0]
        raise smtplib.SMTPRecipientsRefused({address: (550, b"no such user " + address.encode())})


@contextmanager
def celery_broker(url: str | None = None, *, eager: bool = False):
    """Run with a real broker (optionally another URL) instead of eager tasks. Celery
    and kombu cache connection and producer pools, so both are reset around the change."""
    from kombu import pools

    from config import celery_app

    conf = celery_app.conf
    saved = (conf.task_always_eager, conf.broker_url)

    def reset():
        if celery_app._pool is not None:
            celery_app._pool.force_close_all()
        celery_app._pool = None
        celery_app.amqp._producer_pool = None
        pools.reset()

    reset()
    conf.task_always_eager = eager
    if url:
        conf.broker_url = url
    try:
        yield celery_app
    finally:
        conf.task_always_eager, conf.broker_url = saved
        reset()


@contextmanager
def unpublished():
    """Queue messages without asking a worker to deliver them."""
    with mock.patch.object(outbox, "publish"):
        yield
