"""Test helpers: a CSRF-enforcing JSON client and account factories."""

from __future__ import annotations

import json
import re

from django.core import mail
from django.core.cache import cache
from django.test import Client, TestCase
from django_otp.oath import TOTP

API = "/api/v1"
DEFAULT_PASSWORD = "correct-horse-battery-staple-42"


class ApiClient:
    """Behaves like the browser frontend: session cookie plus the CSRF header."""

    def __init__(self):
        self.http = Client(enforce_csrf_checks=True)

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
        return getattr(self.http, method)(f"{API}{path}", **kwargs, **headers)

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


def link_params(message) -> dict:
    match = re.search(r"\?uid=([^&\s]+)&token=([^\s]+)", message.body)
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
