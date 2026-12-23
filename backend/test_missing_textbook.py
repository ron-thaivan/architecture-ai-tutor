"""The math textbook is not part of this project, so the old math chat must work without it."""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import api_routes
import learning_resources
import main

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def no_textbook(monkeypatch, tmp_path):
    monkeypatch.setattr(learning_resources, "_focs_pdf_bytes", None)
    monkeypatch.setattr(learning_resources, "FOCS_PDF_PATH", str(tmp_path / "FOCS.pdf"))
    monkeypatch.setattr(learning_resources, "DATA_DIR", str(tmp_path))


def test_page_previews_are_empty():
    response = client.get("/api/textbook_pages", params={"textbook_id": "focs", "start_book": 41, "end_book": 42})
    assert response.status_code == 200
    assert response.json()["pages_b64"] == []


@pytest.mark.parametrize("message", ["Please explain section 5.1 to me in detail", "Why does induction need a base case here?"])
def test_math_chat_still_answers(monkeypatch, message):
    answer = SimpleNamespace(finish_reason="stop", message=SimpleNamespace(content="Start with the smallest case."))
    fake = lambda **_: SimpleNamespace(choices=[answer])
    monkeypatch.setattr(api_routes, "create_chat_completion", fake)
    monkeypatch.setattr(learning_resources, "create_chat_completion", fake)
    response = client.post("/api/chat", json={"message": message, "textbook_id": "focs"})
    assert response.status_code == 200
    assert "Start with the smallest case." in response.text
    assert not response.json().get("reference_section_pages_b64")
