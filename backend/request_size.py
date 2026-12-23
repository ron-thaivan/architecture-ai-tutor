"""Refuse requests that are too large to handle, before they fill the server's memory."""

import os

from fastapi import HTTPException
from fastapi.responses import JSONResponse

TOO_LARGE = "This upload is too large. Choose a smaller file."


def max_request_bytes() -> int:
    """MAX_REQUEST_MB. The default leaves room for a 100 MB PDF sent as text in a chat message."""
    raw = os.getenv("MAX_REQUEST_MB", "").strip()
    return (int(raw) if raw.isdecimal() and int(raw) > 0 else 150) * 1024 * 1024


class RequestSizeMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        limit = max_request_bytes()
        declared = next((value for key, value in scope["headers"] if key == b"content-length"), b"")
        if declared.isdigit() and int(declared) > limit:
            await JSONResponse({"detail": TOO_LARGE}, status_code=413)(scope, receive, send)
            return

        received = 0

        async def counted_receive():
            nonlocal received
            message = await receive()
            received += len(message.get("body", b""))
            if received > limit:
                raise HTTPException(413, TOO_LARGE)
            return message

        await self.app(scope, counted_receive, send)
