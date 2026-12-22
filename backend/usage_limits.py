"""Limits on paid AI calls, so one visitor or a bot cannot run up the OpenAI bill.

Using the tutor without signing in is intended, so the limits count calls instead of
asking people to log in. Each visitor has an hourly and a daily allowance, and the whole
site has a daily ceiling. Counts are kept in this process: they start again when the
backend restarts, and each worker process keeps its own.

The settings are described in .env.example.
"""

import contextvars
import ipaddress
import math
import os
import threading
import time
from contextlib import contextmanager
from typing import Iterator, Optional

from fastapi import HTTPException

from auth import verify_token

HOUR = 3600
DAY = 24 * HOUR

# (calls an hour, calls a day). Guests are counted by network address, so a classroom or
# a dorm shares one guest allowance. That is why it is not lower than a member's.
DEFAULT_LIMITS = {
    ("GUEST", "TEXT"): (120, 400),
    ("GUEST", "IMAGE"): (15, 40),
    ("MEMBER", "TEXT"): (120, 400),
    ("MEMBER", "IMAGE"): (15, 40),
}
DEFAULT_SITE_LIMITS = {"TEXT": 1500, "IMAGE": 150}

# One request can need several calls (an uploaded textbook needs 12). A request that
# started within the limit may finish, up to this many calls.
CALLS_PER_REQUEST = 15

_lock = threading.Lock()
_counts: dict[tuple, int] = {}
_counted_hour = 0
_warned_about_proxy = False
_current: contextvars.ContextVar[Optional["Visitor"]] = contextvars.ContextVar("visitor", default=None)


class UsageLimitReached(HTTPException):
    """Shown to the visitor as written, so keep it readable."""

    def __init__(self, kind: str, *, whole_site: bool, period: str, seconds: int):
        what = "image" if kind == "image" else "AI"
        who = "The tutor has" if whole_site else "You have"
        super().__init__(
            status_code=429,
            detail=(
                f"{who} reached the {what} limit for {period}. Try again in {_readable(seconds)}. "
                "Everything that does not use AI still works."
            ),
            headers={"Retry-After": str(seconds)},
        )


class Visitor:
    """Who is making the current request, and how many AI calls it has used."""

    def __init__(self, address: str, authorization: Optional[str]):
        self.address = address
        self.authorization = authorization
        self.calls = 0
        self._identity: Optional[tuple[str, str]] = None

    def identity(self) -> tuple[str, str]:
        if self._identity is None:
            user = verify_token(self.authorization) if self.authorization else None
            # Anonymous accounts are free to create, so they count as guests.
            if user and not user.startswith("anon:"):
                self._identity = ("member", user)
            else:
                self._identity = ("guest", self.address)
        return self._identity


@contextmanager
def visitor(address: str, authorization: Optional[str]) -> Iterator[Visitor]:
    person = Visitor(address, authorization)
    token = _current.set(person)
    try:
        yield person
    finally:
        _current.reset(token)


class VisitorMiddleware:
    """Remembers who is asking, for charge() to use further down."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        with visitor(visitor_address(scope), _header(scope, b"authorization")):
            await self.app(scope, receive, send)


def charge(kind: str) -> None:
    """Count one AI call ("text" or "image"), or raise if the visitor has none left.

    Command-line tools have no visitor and are not limited.
    """
    person = _current.get()
    if person is None:
        return
    role, name = person.identity()
    hourly, daily = visitor_limits(role, kind)
    now = time.time()
    hour, day = int(now // HOUR), int(now // DAY)
    until_hour, until_day = math.ceil((hour + 1) * HOUR - now), math.ceil((day + 1) * DAY - now)
    windows = [
        ((role, name, kind, HOUR, hour), hourly, dict(whole_site=False, period="this hour", seconds=until_hour)),
        ((role, name, kind, DAY, day), daily, dict(whole_site=False, period="today", seconds=until_day)),
        (("site", "", kind, DAY, day), site_limit(kind), dict(whole_site=True, period="today", seconds=until_day)),
    ]
    with _lock:
        _forget_finished_windows(hour, day)
        may_finish = 0 < person.calls < CALLS_PER_REQUEST
        # The longest wait is the honest one, so check it first.
        for key, limit, message in reversed(windows):
            if limit is not None and _counts.get(key, 0) >= limit and not may_finish:
                print(f"[Limits] {role} {kind} limit reached for {message['period']}, site={message['whole_site']}", flush=True)
                raise UsageLimitReached(kind, **message)
        person.calls += 1
        for key, _, _ in windows:
            _counts[key] = _counts.get(key, 0) + 1


def reset() -> None:
    with _lock:
        _counts.clear()


def _forget_finished_windows(hour: int, day: int) -> None:
    global _counted_hour
    if hour == _counted_hour:
        return
    _counted_hour = hour
    for key in [key for key in _counts if key[4] != (hour if key[3] == HOUR else day)]:
        del _counts[key]


# --- Settings ---------------------------------------------------------------

def visitor_limits(role: str, kind: str) -> tuple[Optional[int], Optional[int]]:
    """AI_LIMIT_<GUEST|MEMBER>_<TEXT|IMAGE>, written as hour/day or "off"."""
    name = (role.upper(), kind.upper())
    raw = os.getenv(f"AI_LIMIT_{name[0]}_{name[1]}", "").strip().lower()
    if raw == "off":
        return None, None
    hourly, _, daily = raw.partition("/")
    if hourly.strip().isdecimal() and daily.strip().isdecimal():
        return int(hourly), int(daily)
    return DEFAULT_LIMITS[name]


def site_limit(kind: str) -> Optional[int]:
    """AI_LIMIT_SITE_<TEXT|IMAGE>, written as calls a day or "off"."""
    raw = os.getenv(f"AI_LIMIT_SITE_{kind.upper()}", "").strip().lower()
    if raw == "off":
        return None
    return int(raw) if raw.isdecimal() else DEFAULT_SITE_LIMITS[kind.upper()]


# --- Who is asking ------------------------------------------------------------

def visitor_address(scope) -> str:
    """The visitor's network address.

    Behind a proxy the connection comes from the proxy, which adds the real address to
    X-Forwarded-For. Visitors can write that header too, so it is only used when
    TRUSTED_PROXY_HOPS says how many proxies stand in front of this backend.
    """
    global _warned_about_proxy
    address = (scope.get("client") or ("unknown",))[0]
    forwarded = [part.strip() for part in (_header(scope, b"x-forwarded-for") or "").split(",") if part.strip()]
    hops = os.getenv("TRUSTED_PROXY_HOPS", "").strip()
    if hops.isdecimal() and int(hops) > 0:
        if len(forwarded) >= int(hops):
            address = forwarded[-int(hops)]
    elif forwarded and not hops and not _warned_about_proxy:
        _warned_about_proxy = True
        print(
            f"[Limits] This backend is behind a proxy ({len(forwarded)} forwarded addresses) but TRUSTED_PROXY_HOPS "
            "is not set, so all signed-out visitors share one AI allowance. See .env.example.",
            flush=True,
        )
    return _normalized(address)


def _normalized(address: str) -> str:
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address[:100]
    if ip.version == 6:
        if ip.ipv4_mapped:
            return str(ip.ipv4_mapped)
        # One home connection has a whole /64 block of addresses.
        return str(ipaddress.ip_network((ip, 64), strict=False))
    return str(ip)


def _header(scope, name: bytes) -> Optional[str]:
    values = [value.decode("latin-1") for key, value in scope.get("headers", []) if key == name]
    return ", ".join(values) if values else None


def _readable(seconds: int) -> str:
    minutes = math.ceil(seconds / 60)
    if minutes <= 1:
        return "a minute"
    if minutes < 90:
        return f"{minutes} minutes"
    return f"about {round(minutes / 60)} hours"
