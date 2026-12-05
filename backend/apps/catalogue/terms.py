"""Term normalization for catalogue names and aliases (DEC-6B-4)."""

from __future__ import annotations

import re
import unicodedata

_SPACE = re.compile(r"\s+")


def clean_label(value: str) -> str:
    """The label as written, with surrounding and repeated whitespace removed."""
    return _SPACE.sub(" ", unicodedata.normalize("NFC", value)).strip()


def normalize(value: str) -> str:
    """Comparison form: NFKC, case-folded, whitespace collapsed; punctuation kept."""
    return _SPACE.sub(" ", unicodedata.normalize("NFKC", value).casefold()).strip()
