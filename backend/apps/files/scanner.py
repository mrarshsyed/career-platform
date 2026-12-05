"""ClamAV clamd client using the documented INSTREAM command over TCP.

Any reply other than ``stream: OK`` or ``stream: <signature> FOUND`` is an error,
so the caller keeps the file quarantined and retries. The file is never parsed in
this process: clamd does the scanning.
"""

from __future__ import annotations

import socket
import struct
from collections.abc import Iterable
from dataclasses import dataclass

from django.conf import settings

MAX_REPLY = 4096


class ScannerUnavailable(Exception):
    """clamd is not configured or cannot be reached."""


class ScannerError(Exception):
    """clamd answered with an error or something unexpected, or timed out."""


@dataclass(frozen=True)
class ScanResult:
    clean: bool
    signature: str = ""


class ClamdScanner:
    def __init__(self, host: str, port: int, connect_timeout: float, read_timeout: float):
        self.host = host
        self.port = port
        self.connect_timeout = connect_timeout
        self.read_timeout = read_timeout

    def scan(self, chunks: Iterable[bytes]) -> ScanResult:
        if not self.host:
            raise ScannerUnavailable("not_configured")
        try:
            sock = socket.create_connection((self.host, self.port), timeout=self.connect_timeout)
        except OSError as exc:
            raise ScannerUnavailable(type(exc).__name__) from exc
        try:
            sock.settimeout(self.read_timeout)
            sock.sendall(b"zINSTREAM\0")
            for chunk in chunks:
                if chunk:
                    sock.sendall(struct.pack("!I", len(chunk)) + chunk)
            sock.sendall(struct.pack("!I", 0))
            reply = self._read_reply(sock)
        except TimeoutError as exc:
            raise ScannerError("timeout") from exc
        except OSError as exc:  # clamd closes the socket early, e.g. at its size limit
            raise ScannerError(type(exc).__name__) from exc
        finally:
            sock.close()
        return self._parse(reply)

    @staticmethod
    def _read_reply(sock: socket.socket) -> bytes:
        reply = b""
        while not reply.endswith(b"\0"):
            data = sock.recv(MAX_REPLY)
            if not data:
                break
            reply += data
            if len(reply) > MAX_REPLY:
                raise ScannerError("reply_too_long")
        return reply

    @staticmethod
    def _parse(reply: bytes) -> ScanResult:
        text = reply.rstrip(b"\0").decode("utf-8", "replace").strip()
        if text == "stream: OK":
            return ScanResult(clean=True)
        if text.startswith("stream: ") and text.endswith(" FOUND"):
            signature = text[len("stream: ") : -len(" FOUND")].strip()
            if signature:
                return ScanResult(clean=False, signature=signature[:200])
        raise ScannerError("unexpected_reply")


def default_scanner() -> ClamdScanner:
    return ClamdScanner(
        settings.CLAMAV_HOST,
        settings.CLAMAV_PORT,
        settings.CLAMAV_CONNECT_TIMEOUT,
        settings.CLAMAV_READ_TIMEOUT,
    )
