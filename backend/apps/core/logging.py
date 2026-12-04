"""Log redaction: masks values whose keys look like credentials or tokens."""

from __future__ import annotations

import logging
import re

SENSITIVE = re.compile(r"password|token|secret|code|session|cookie|csrf|authorization", re.I)
MASK = "[REDACTED]"


def _redact(value):
    if isinstance(value, dict):
        return {k: (MASK if SENSITIVE.search(str(k)) else _redact(v)) for k, v in value.items()}
    if isinstance(value, list | tuple):
        return type(value)(_redact(v) for v in value)
    return value


class RedactingFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.args, dict):
            record.args = _redact(record.args)
        elif isinstance(record.args, tuple):
            record.args = tuple(_redact(arg) for arg in record.args)
        for key in list(vars(record)):
            if SENSITIVE.search(key) and key not in {"msg", "args"}:
                setattr(record, key, MASK)
        return True
