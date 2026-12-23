"""Saves chats for signed-in students."""

from datetime import datetime, timezone
from typing import Optional

from bson import ObjectId

import database


def save_turn(
    user_email: Optional[str],
    session_id: Optional[str],
    question: str,
    answer: str,
    textbook_id: Optional[str] = None,
) -> Optional[str]:
    """Add one question and answer to the student's chat, and return the chat's id.

    Starts a new chat when there is no id, or when that chat is gone or belongs to
    someone else. Returns None when nothing was saved. A database problem is logged
    and never raised, because the student already has their answer.
    """
    if not user_email:
        return None
    try:
        chats = database.chat_sessions()
        if chats is None:
            return None
        now = datetime.now(timezone.utc).isoformat()
        messages = [
            {"sender": "user", "text": question, "ts": now},
            {"sender": "ai", "text": answer, "ts": now},
        ]
        if session_id and ObjectId.is_valid(session_id):
            updated = chats.update_one(
                {"_id": ObjectId(session_id), "user_email": user_email},
                {"$push": {"messages": {"$each": messages}}, "$set": {"updated_at": now}},
            )
            if updated.matched_count:
                return session_id
        created = chats.insert_one({
            "user_email": user_email,
            "title": question[:80],
            "textbook_id": textbook_id,
            "created_at": now,
            "updated_at": now,
            "messages": messages,
        })
        return str(created.inserted_id)
    except Exception as error:
        print(f"[DB] chat could not be saved: {type(error).__name__}", flush=True)
        return None
