"""Signed-in students can close the site and find their chats again."""

from types import SimpleNamespace

import mongomock
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import api_routes
import architecture_chat
import chat_history
import database

app = FastAPI()
app.include_router(architecture_chat.router)
app.include_router(api_routes.router)
client = TestClient(app)

ANA = {"Authorization": "Bearer ana@example.edu"}
BEN = {"Authorization": "Bearer ben@example.edu"}


@pytest.fixture(autouse=True)
def signed_in_app(monkeypatch):
    collection = mongomock.MongoClient()["aitutor"]["chat_sessions"]
    monkeypatch.setattr(database, "chat_sessions", lambda: collection)
    email = lambda header: header.removeprefix("Bearer ") if header else None
    monkeypatch.setattr(api_routes, "verify_token", email)
    monkeypatch.setattr(architecture_chat, "verify_token", email)
    answer = SimpleNamespace(finish_reason="stop", message=SimpleNamespace(content="Start with the entry."))
    monkeypatch.setattr(architecture_chat, "create_chat_completion", lambda **_: SimpleNamespace(choices=[answer]))
    return collection


def ask(headers=None, **extra):
    response = client.post("/api/studio/learning-chat", json={"message": "How do I plan circulation?", **extra}, headers=headers)
    assert response.status_code == 200
    return response.json()


def test_a_signed_in_chat_can_be_listed_opened_and_deleted():
    chat_id = ask(ANA)["session_id"]
    assert ask(ANA, message="And for wheelchairs?", session_id=chat_id)["session_id"] == chat_id

    listed = client.get("/api/sessions", headers=ANA).json()
    assert [(s["id"], s["title"]) for s in listed] == [(chat_id, "How do I plan circulation?")]
    opened = client.get(f"/api/sessions/{chat_id}", headers=ANA).json()
    assert opened["textbook_id"] == "architecture"
    assert [(m["sender"], m["text"]) for m in opened["messages"]] == [
        ("user", "How do I plan circulation?"), ("ai", "Start with the entry."),
        ("user", "And for wheelchairs?"), ("ai", "Start with the entry."),
    ]
    assert client.delete(f"/api/sessions/{chat_id}", headers=ANA).status_code == 200
    assert client.get("/api/sessions", headers=ANA).json() == []


def test_students_cannot_read_add_to_or_delete_each_others_chats(signed_in_app):
    chat_id = ask(ANA)["session_id"]
    assert client.get(f"/api/sessions/{chat_id}", headers=BEN).status_code == 404
    assert client.delete(f"/api/sessions/{chat_id}", headers=BEN).status_code == 404
    # Ben's message starts Ben's own chat instead of landing in Ana's.
    assert ask(BEN, session_id=chat_id)["session_id"] != chat_id
    assert len(client.get(f"/api/sessions/{chat_id}", headers=ANA).json()["messages"]) == 2


def test_nothing_is_saved_for_signed_out_students(signed_in_app):
    assert "session_id" not in ask()
    assert signed_in_app.count_documents({}) == 0


@pytest.mark.parametrize("lost_id", ["not-an-id", "6560f0a1b2c3d4e5f6a7b8c9"])
def test_a_chat_deleted_in_another_tab_continues_as_a_new_one(lost_id):
    chat_id = ask(ANA, session_id=lost_id)["session_id"]
    assert chat_id != lost_id
    assert len(client.get(f"/api/sessions/{chat_id}", headers=ANA).json()["messages"]) == 2


def test_the_saved_question_is_what_the_student_typed():
    chat_id = ask(ANA, message="什么是流线?\n\n[Reply in Chinese]", student_text="什么是流线?")["session_id"]
    opened = client.get(f"/api/sessions/{chat_id}", headers=ANA).json()
    assert opened["title"] == opened["messages"][0]["text"] == "什么是流线?"


def test_a_database_problem_never_costs_the_student_the_answer(monkeypatch):
    def unavailable():
        raise RuntimeError("database unavailable")
    monkeypatch.setattr(database, "chat_sessions", unavailable)
    assert ask(ANA) == {"reply": "Start with the entry."}


def test_the_textbook_chat_uses_the_same_storage(signed_in_app):
    chat_id = chat_history.save_turn("ana@example.edu", None, "What is a wall section?", "A cut.", "user_book1")
    assert client.get(f"/api/sessions/{chat_id}", headers=ANA).json()["textbook_id"] == "user_book1"
