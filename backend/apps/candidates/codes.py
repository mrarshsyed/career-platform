"""Fixed code lists: ISO 3166-1 alpha-2 countries and ISO 4217 currencies.

The lists are data files generated once from the Unicode CLDR (via the ICU in
Node's Intl) and committed; they change only by an explicit commit."""

from __future__ import annotations

import json
from functools import cache
from pathlib import Path

_DATA = Path(__file__).resolve().parent / "data"


@cache
def countries() -> dict[str, str]:
    return {row["code"]: row["name"] for row in json.loads((_DATA / "countries.json").read_text())}


@cache
def currencies() -> dict[str, str]:
    return {row["code"]: row["name"] for row in json.loads((_DATA / "currencies.json").read_text())}
