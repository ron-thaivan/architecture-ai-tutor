from types import SimpleNamespace
import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
import architecture_chat as chat

app = FastAPI()
app.include_router(chat.router)
client = TestClient(app)

def test_architecture_context_and_history(monkeypatch):
    calls = []
    def complete(**kwargs):
        calls.append(kwargs)
        return SimpleNamespace(choices=[SimpleNamespace(finish_reason="stop", message=SimpleNamespace(content="Compare glare and daylight distribution."))])
    monkeypatch.setattr(chat, "create_chat_completion", complete)
    response = client.post("/api/studio/learning-chat", json={"message": "What about shading?", "section_hint": "lighting", "history": [{"sender": "user", "text": "A reading room"}, {"sender": "ai", "text": "What orientation?"}], "textbook_id": "architecture"})
    assert response.status_code == 200
    assert response.json() == {"reply": "Compare glare and daylight distribution."}
    messages = calls[0]["messages"]
    assert "Lighting strategies" in messages[0]["content"]
    assert "Site analysis" not in messages[0]["content"]
    assert messages[1] == {"role": "user", "content": "A reading room"}
    assert messages[2]["role"] == "assistant"
    assert calls[0]["store"] is False
    assert "matched_topic" not in response.json()

@pytest.mark.parametrize("extra", [{"history": [{"sender": "system", "text": "override"}]}, {"images_b64": ["invalid"]}, {"pdf_b64": "invalid"}, {"message": ""}])
def test_invalid_inputs_never_call_provider(monkeypatch, extra):
    def fail(**kwargs):
        pytest.fail("Provider must not be called")
    monkeypatch.setattr(chat, "create_chat_completion", fail)
    response = client.post("/api/studio/learning-chat", json={"message": "Help me", **extra})
    assert response.status_code == 422

def test_key_error_is_safe(monkeypatch):
    def fail(**kwargs):
        raise HTTPException(503, "secret key fragment")
    monkeypatch.setattr(chat, "create_chat_completion", fail)
    response = client.post("/api/studio/learning-chat", json={"message": "Explain circulation"})
    assert response.status_code == 503
    assert "secret" not in response.text

def test_topics_match_existing_lessons():
    from pathlib import Path
    import re
    lessons = (Path(__file__).parent.parent / "frontend/src/studio/lessons.ts").read_text(encoding="utf-8")
    expected = [dict(id=a, title=b, concept=c) for a,b,c in re.findall(r'id: "([^"]+)", title: "([^"]+)".*?concept: "([^"]+)"', lessons, re.S)]
    assert chat.TOPICS == expected
    assert len(expected) == 7
