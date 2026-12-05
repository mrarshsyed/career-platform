"""Test infrastructure for storage and scanning: a local S3 server (moto, real HTTP),
a fake clamd speaking the INSTREAM protocol, and synthetic files. Never real data."""

from __future__ import annotations

import os
import socket
import socketserver
import struct
import threading
import time
import uuid
from unittest import mock

import boto3
from django.contrib.auth import get_user
from django.contrib.sessions.backends.db import SessionStore
from django.test import RequestFactory, override_settings
from django_otp.middleware import OTPMiddleware

PDF = b"%PDF-1.4\n% synthetic test document\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n"
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def eicar() -> bytes:
    """The industry-standard antivirus test string, assembled at runtime so this source
    file itself does not match the signature."""
    return b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$" + b"EICAR-STANDARD-ANTIVIRUS-" + b"TEST-FILE!$H+H*"


def _free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


_s3_lock = threading.Lock()
_s3_url: str | None = None
TEST_AWS_ENV = {
    "AWS_ACCESS_KEY_ID": "testing-only-access-key",
    "AWS_SECRET_ACCESS_KEY": "testing-only-secret-key",
    "AWS_SESSION_TOKEN": "testing-only",
    "AWS_DEFAULT_REGION": "eu-west-1",
}


def s3_server_url() -> str:
    """Start moto's threaded S3 server once per test process."""
    global _s3_url
    with _s3_lock:
        if _s3_url is None:
            from moto.server import ThreadedMotoServer

            port = _free_port()
            ThreadedMotoServer(ip_address="127.0.0.1", port=port, verbose=False).start()
            _s3_url = f"http://127.0.0.1:{port}"
        return _s3_url


class S3TestMixin:
    """Each test gets its own private bucket on the local S3 server."""

    def setUp(self):
        super().setUp()
        env = mock.patch.dict(os.environ, TEST_AWS_ENV)
        env.start()
        self.addCleanup(env.stop)
        self.bucket = f"cp-test-{uuid.uuid4().hex[:16]}"
        endpoint = s3_server_url()
        storage_settings = override_settings(
            S3_BUCKET=self.bucket, S3_REGION="eu-west-1", S3_ENDPOINT_URL=endpoint
        )
        storage_settings.enable()
        self.addCleanup(storage_settings.disable)
        self.s3 = boto3.client("s3", region_name="eu-west-1", endpoint_url=endpoint)
        self.s3.create_bucket(
            Bucket=self.bucket, CreateBucketConfiguration={"LocationConstraint": "eu-west-1"}
        )

    def keys(self) -> set[str]:
        listing = self.s3.list_objects_v2(Bucket=self.bucket)
        return {item["Key"] for item in listing.get("Contents", [])}


class FakeClamd:
    """Speaks clamd's INSTREAM protocol. ``mode``: clean, infected, error, garbage,
    close (drop the connection without a reply) or slow (never answer in time)."""

    def __init__(self, mode: str = "clean"):
        self.mode = mode
        self.received: list[bytes] = []
        fake = self

        class Handler(socketserver.BaseRequestHandler):
            def handle(self):
                sock = self.request
                command = b""
                while not command.endswith(b"\0"):
                    data = sock.recv(1)
                    if not data:
                        return
                    command += data
                payload = b""
                while True:
                    header = self._exactly(4)
                    if header is None:
                        return
                    (length,) = struct.unpack("!I", header)
                    if length == 0:
                        break
                    payload += self._exactly(length) or b""
                fake.received.append(payload)
                if fake.mode == "close":
                    return
                if fake.mode == "slow":
                    time.sleep(3)
                    return
                replies = {
                    "clean": b"stream: OK\0",
                    "infected": b"stream: Synthetic.Test.Signature FOUND\0",
                    "error": b"INSTREAM size limit exceeded. ERROR\0",
                    "garbage": b"hello\0",
                }
                sock.sendall(replies[fake.mode])

            def _exactly(self, count):
                data = b""
                while len(data) < count:
                    chunk = self.request.recv(count - len(data))
                    if not chunk:
                        return None
                    data += chunk
                return data

        self.server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Handler)
        self.server.daemon_threads = True
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()

    def settings(self, **extra):
        return override_settings(
            CLAMAV_HOST="127.0.0.1", CLAMAV_PORT=self.port, CLAMAV_READ_TIMEOUT=1, **extra
        )


def request_for(client):
    """A Django request carrying ``client``'s session, user and MFA state, for calling
    services that authorize the writer."""
    request = RequestFactory().get("/")
    request.session = SessionStore(session_key=client.session_key)
    request.user = get_user(request)
    OTPMiddleware(lambda r: r)(request)
    return request
