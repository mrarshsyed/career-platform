"""Test helpers: a CSRF-enforcing JSON client and account factories."""

from __future__ import annotations

import json
import os
import re
import socket
import unittest
from contextlib import contextmanager

from django.core import mail
from django.core.cache import cache
from django.db import connection
from django.test import Client, TestCase, TransactionTestCase
from django_otp.oath import TOTP

API = "/api/v1"
DEFAULT_PASSWORD = "correct-horse-battery-staple-42"


# The separate email dispatcher, modelled in tests: one pass after each test request
# has returned its response (in production, the beat sweep run by a worker). Tests of
# the request path itself stop it with ``dispatcher_stopped()`` or ``dispatch=False``.
_DISPATCHER = {"running": True}


def run_email_dispatcher() -> int:
    from apps.notifications import outbox

    return outbox.dispatch_due() if _DISPATCHER["running"] else 0


@contextmanager
def dispatcher_stopped():
    """Leave queued emails in the outbox: no dispatcher pass after requests."""
    previous = _DISPATCHER["running"]
    _DISPATCHER["running"] = False
    try:
        yield
    finally:
        _DISPATCHER["running"] = previous


@contextmanager
def then_dispatched():
    """Run the block (for example an operator command), then one dispatcher pass."""
    yield
    run_email_dispatcher()


class ApiClient:
    """Behaves like the browser frontend: session cookie plus the CSRF header."""

    def __init__(self, *, dispatch: bool = True):
        self.http = Client(enforce_csrf_checks=True)
        self.dispatch = dispatch

    def csrf(self) -> str:
        self.http.get(f"{API}/auth/csrf")
        return self.http.cookies["cp_csrftoken"].value

    def request(self, method: str, path: str, body=None, *, csrf: bool = True, raw=None, **extra):
        headers = dict(extra)
        if csrf and method != "get":
            headers["HTTP_X_CSRFTOKEN"] = self.csrf()
        payload = raw if raw is not None else (json.dumps(body) if body is not None else None)
        kwargs = {}
        if payload is not None:
            kwargs = {"data": payload, "content_type": "application/json"}
        elif method != "get":
            # Like fetch() without a body: empty body (the test client would otherwise
            # send an empty multipart form).
            kwargs = {"data": b"", "content_type": "application/json"}
        response = getattr(self.http, method)(f"{API}{path}", **kwargs, **headers)
        if self.dispatch:
            run_email_dispatcher()  # after the response, never inside the request
        return response

    def get(self, path, **extra):
        return self.request("get", path, **extra)

    def post(self, path, body=None, **kwargs):
        return self.request("post", path, body, **kwargs)

    def put(self, path, body=None, **kwargs):
        return self.request("put", path, body, **kwargs)

    def patch(self, path, body=None, **kwargs):
        return self.request("patch", path, body, **kwargs)

    def delete(self, path, **kwargs):
        return self.request("delete", path, **kwargs)

    @property
    def session_key(self) -> str | None:
        cookie = self.http.cookies.get("cp_session")
        return cookie.value if cookie and cookie.value else None


def delivered(send, *args):
    """Queue an email with ``send``, then let the dispatcher deliver it."""
    send(*args)
    run_email_dispatcher()


def link_params(message) -> dict:
    match = re.search(r"\?uid=([^&\s]+)&token=([^&\s]+)", message.body)
    assert match, "no link in email"
    return {"uid": match.group(1), "token": match.group(2)}


def totp_code(device) -> str:
    totp = TOTP(device.bin_key, device.step, device.t0, device.digits, device.drift)
    return f"{totp.token():0{device.digits}d}"


class ApiTestCase(TestCase):
    def setUp(self):
        super().setUp()
        cache.clear()  # rate-limit counters must not leak between tests
        mail.outbox = []

    def assertError(self, response, http_status: int, code: str):
        self.assertEqual(response.status_code, http_status, response.content)
        body = response.json()
        self.assertEqual(body["error"]["code"], code, body)
        self.assertEqual(body["error"]["request_id"], response["X-Request-ID"])
        return body


# Real test services (docs/package-2b/ACCEPTANCE_TESTS.md): tests that need Redis or
# clamd run when it is reachable. With REQUIRE_TEST_SERVICES=1 (CI), an unreachable
# service fails the test instead of skipping it.
def require_service(name: str, host: str, port: int) -> None:
    try:
        with socket.create_connection((host, port), timeout=2):
            return
    except OSError as exc:
        message = f"{name} is not reachable at {host}:{port} ({type(exc).__name__})"
        if os.environ.get("REQUIRE_TEST_SERVICES") == "1":
            raise AssertionError(f"{message}; REQUIRE_TEST_SERVICES=1 forbids skipping") from exc
        raise unittest.SkipTest(message) from exc


class TruncatingTestCase(TransactionTestCase):
    """Real transactions (for concurrency tests). Tables are emptied with TRUNCATE between
    tests; the append-only audit table rejects that by design (audit.0002), so its
    trigger is suspended for this cleanup only and restored straight after."""

    def _fixture_teardown(self):
        with connection.cursor() as cursor:
            cursor.execute("ALTER TABLE audit_auditevent DISABLE TRIGGER USER")
        try:
            super()._fixture_teardown()
        finally:
            with connection.cursor() as cursor:
                cursor.execute("ALTER TABLE audit_auditevent ENABLE TRIGGER USER")
