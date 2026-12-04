"""Rate limits for authentication endpoints (docs/package-2a/IDENTITY_AND_SESSIONS.md)."""

from __future__ import annotations

import hashlib
import re

from rest_framework.throttling import SimpleRateThrottle

# "hour", "h", "15m", "15min": optional multiplier, then a unit whose first letter counts.
_PERIOD = re.compile(r"^(\d*)([smhd])[a-z]*$")
_UNITS = {"s": 1, "m": 60, "h": 3600, "d": 86400}


class _Throttle(SimpleRateThrottle):
    """Adds multi-unit periods such as ``10/15m`` (DRF reads only the first letter)."""

    def parse_rate(self, rate):
        if rate is None:
            return (None, None)
        num, period = rate.split("/")
        match = _PERIOD.match(period)
        if not match:
            raise ValueError(f"Invalid throttle period {period!r}")
        multiplier = int(match.group(1) or 1)
        return int(num), multiplier * _UNITS[match.group(2)]


class IpThrottle(_Throttle):
    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class EmailThrottle(_Throttle):
    """Keys on the normalized email in the body; the email itself is hashed in the key."""

    def get_cache_key(self, request, view):
        email = request.data.get("email") if hasattr(request.data, "get") else None
        if not isinstance(email, str) or not email.strip():
            return None
        digest = hashlib.sha256(email.strip().lower().encode()).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": digest}


class UserThrottle(_Throttle):
    def get_cache_key(self, request, view):
        if not request.user.is_authenticated:
            return None
        return self.cache_format % {"scope": self.scope, "ident": str(request.user.pk)}


def scoped(base: type[_Throttle], scope_name: str) -> type[_Throttle]:
    return type(f"{base.__name__}_{scope_name}", (base,), {"scope": scope_name})
