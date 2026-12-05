"""SMTP test sink for the private staging stack (docs/infrastructure/STAGING.md).

Standard library only (asyncio). Accepts every message on the private container
network and writes it, unchanged, to MAIL_DIR as one .eml file. It never relays,
never authenticates and has no other output. Use with synthetic accounts only.
Logs one line per message: the file name and size, never addresses or content.
"""

from __future__ import annotations

import asyncio
import os
import sys
import uuid
from datetime import UTC, datetime
from pathlib import Path

MAIL_DIR = Path(os.environ.get("MAIL_DIR", "/mail"))
PORT = int(os.environ.get("SMTP_PORT", "1025"))
MAX_BYTES = 10 * 1024 * 1024
IDLE_SECONDS = 60


def log(message: str) -> None:
    print(f"{datetime.now(UTC).isoformat()} smtp-sink {message}", flush=True)


async def handle(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
    async def reply(line: str) -> None:
        writer.write(f"{line}\r\n".encode("ascii"))
        await writer.drain()

    try:
        await reply("220 smtp-sink ESMTP test sink")
        while True:
            raw = await asyncio.wait_for(reader.readline(), IDLE_SECONDS)
            if not raw:
                return
            command = raw.decode("ascii", "replace").strip()
            verb = command.split(" ", 1)[0].upper()
            if verb == "EHLO":
                await reply(f"250-smtp-sink\r\n250 SIZE {MAX_BYTES}")
            elif verb == "HELO":
                await reply("250 smtp-sink")
            elif verb in ("MAIL", "RCPT", "RSET", "NOOP"):
                await reply("250 OK")
            elif verb == "DATA":
                await reply("354 End data with <CR><LF>.<CR><LF>")
                lines: list[bytes] = []
                size = 0
                while True:
                    line = await asyncio.wait_for(reader.readline(), IDLE_SECONDS)
                    if not line or line in (b".\r\n", b".\n"):
                        break
                    if line.startswith(b".."):
                        line = line[1:]  # undo dot-stuffing (RFC 5321 4.5.2)
                    size += len(line)
                    if size > MAX_BYTES:
                        await reply("552 Message too large")
                        return
                    lines.append(line)
                name = f"{datetime.now(UTC):%Y%m%dT%H%M%S}-{uuid.uuid4().hex[:8]}.eml"
                (MAIL_DIR / name).write_bytes(b"".join(lines))
                log(f"stored {name} bytes={size}")
                await reply("250 OK: stored")
            elif verb == "QUIT":
                await reply("221 Bye")
                return
            elif verb == "STARTTLS":
                await reply("454 TLS not available")  # private network only
            else:
                await reply("502 Command not implemented")
    except (TimeoutError, ConnectionError):
        return
    finally:
        writer.close()


async def main() -> None:
    MAIL_DIR.mkdir(parents=True, exist_ok=True)
    server = await asyncio.start_server(handle, "0.0.0.0", PORT)  # noqa: S104 (private network)
    log(f"listening on port {PORT}, writing to {MAIL_DIR}")
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    if sys.argv[1:] == ["--check"]:
        import socket

        with socket.create_connection(("127.0.0.1", PORT), timeout=3) as sock:
            sys.exit(0 if sock.recv(64).startswith(b"220") else 1)
    asyncio.run(main())
