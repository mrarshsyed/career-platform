"""Extract plain text from an uploaded CV (docs/package-3/CV_PIPELINE.md).

Runs as a separate process: ``python -I textextract.py pdf|docx`` with the file's
bytes on stdin; prints one JSON object on stdout:
``{"ok": true, "text": "..."}`` or ``{"ok": false, "code": "..."}``.

The input is untrusted. This script imports no Django code, applies resource limits
to itself before reading anything, and never writes files. The caller enforces a
wall-clock timeout and treats any crash as a failed extraction.
"""

from __future__ import annotations

import io
import json
import re
import sys
import unicodedata
import zipfile

CPU_SECONDS = 20
ADDRESS_SPACE = 768 * 1024 * 1024
MAX_WRITE = 1024 * 1024
MAX_INPUT = 10 * 1024 * 1024
MAX_PDF_PAGES = 50
MAX_ZIP_MEMBERS = 200
MAX_ZIP_UNCOMPRESSED = 20 * 1024 * 1024
MAX_TEXT = 200_000
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


class Refused(Exception):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


def limit_resources() -> None:
    import resource

    resource.setrlimit(resource.RLIMIT_CPU, (CPU_SECONDS, CPU_SECONDS))
    resource.setrlimit(resource.RLIMIT_AS, (ADDRESS_SPACE, ADDRESS_SPACE))
    resource.setrlimit(resource.RLIMIT_FSIZE, (MAX_WRITE, MAX_WRITE))
    resource.setrlimit(resource.RLIMIT_NOFILE, (64, 64))


def normalise(text: str) -> str:
    text = unicodedata.normalize("NFC", text)
    text = "".join(ch if ch in "\n\t" or unicodedata.category(ch)[0] != "C" else " " for ch in text)
    text = re.sub(r"[ \t\u00a0]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()[:MAX_TEXT]


def pdf_text(data: bytes) -> str:
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError

    try:
        reader = PdfReader(io.BytesIO(data), strict=False)
        if reader.is_encrypted:
            raise Refused("encrypted")
        parts = []
        for index, page in enumerate(reader.pages):
            if index >= MAX_PDF_PAGES:
                break
            parts.append(page.extract_text() or "")
            if sum(len(p) for p in parts) > MAX_TEXT:
                break
    except Refused:
        raise
    except MemoryError:
        raise Refused("parser_limit") from None
    except (PdfReadError, ValueError, KeyError, TypeError, AttributeError, IndexError, OSError):
        raise Refused("unreadable") from None
    except Exception:
        raise Refused("unreadable") from None
    return "\n".join(parts)


def docx_text(data: bytes) -> str:
    from xml.etree import ElementTree

    try:
        archive = zipfile.ZipFile(io.BytesIO(data))
        members = archive.infolist()
    except (zipfile.BadZipFile, ValueError, OSError):
        raise Refused("unreadable") from None
    if len(members) > MAX_ZIP_MEMBERS:
        raise Refused("parser_limit")
    if sum(m.file_size for m in members) > MAX_ZIP_UNCOMPRESSED:
        raise Refused("parser_limit")
    try:
        info = archive.getinfo("word/document.xml")
    except KeyError:
        raise Refused("unreadable") from None
    try:
        with archive.open(info) as handle:
            xml = handle.read(MAX_ZIP_UNCOMPRESSED + 1)
    except (zipfile.BadZipFile, ValueError, OSError, RuntimeError):
        raise Refused("unreadable") from None
    if len(xml) > MAX_ZIP_UNCOMPRESSED:  # the declared size was wrong
        raise Refused("parser_limit")
    if re.search(rb"<!\s*(DOCTYPE|ENTITY)", xml, re.IGNORECASE):
        raise Refused("unreadable")
    try:
        root = ElementTree.fromstring(xml)  # noqa: S314 (DTDs refused above)
    except ElementTree.ParseError:
        raise Refused("unreadable") from None
    paragraphs = []
    for paragraph in root.iter(f"{W}p"):
        pieces = []
        for node in paragraph.iter():
            if node.tag == f"{W}t" and node.text:
                pieces.append(node.text)
            elif node.tag == f"{W}tab":
                pieces.append("\t")
            elif node.tag in (f"{W}br", f"{W}cr"):
                pieces.append("\n")
        paragraphs.append("".join(pieces))
    return "\n".join(paragraphs)


def extract(kind: str, data: bytes) -> dict:
    try:
        if not data or len(data) > MAX_INPUT:
            raise Refused("unreadable")
        if kind == "pdf":
            raw = pdf_text(data)
        elif kind == "docx":
            raw = docx_text(data)
        else:
            raise Refused("unreadable")
        text = normalise(raw)
        if len(re.sub(r"\W", "", text)) < 20:
            raise Refused("no_text")
        return {"ok": True, "text": text}
    except Refused as refused:
        return {"ok": False, "code": refused.code}
    except MemoryError:
        return {"ok": False, "code": "parser_limit"}


def main() -> int:
    limit_resources()
    kind = sys.argv[1] if len(sys.argv) > 1 else ""
    data = sys.stdin.buffer.read(MAX_INPUT + 1)
    sys.stdout.write(json.dumps(extract(kind, data)))
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main())
