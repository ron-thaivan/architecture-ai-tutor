"""Students get a plain message when the AI fails; the technical reason goes to the server log."""
import httpx
import openai
import pytest
from fastapi.testclient import TestClient

import deps
import main

TECHNICAL = ("openai", "api key", "api_key", "backend", "model", "billing", "quota", "credits", "sk-")


def provider_error(kind, status, code=None, headers=None):
    response = httpx.Response(status, headers=headers, request=httpx.Request("POST", "https://api.openai.com/v1/x"))
    return kind("secret detail about sk-test", response=response, body={"code": code, "type": code})


CASES = [
    (provider_error(openai.AuthenticationError, 401), 503, "not set up", "OPENAI_API_KEY"),
    (provider_error(openai.RateLimitError, 429, "insufficient_quota"), 503, "not available right now", "credit"),
    (provider_error(openai.RateLimitError, 429, headers={"retry-after": "20"}), 429, "wait 20 seconds", "rate limit"),
    (provider_error(openai.RateLimitError, 429, headers={"retry-after": "soon"}), 429, "try again in a minute", "rate limit"),
    (provider_error(openai.PermissionDeniedError, 403), 502, "not available right now", "model access"),
    (provider_error(openai.BadRequestError, 400), 502, "not available right now", "BadRequestError"),
    (openai.APITimeoutError(httpx.Request("POST", "https://api.openai.com/v1/x")), 502, "took too long", "APITimeoutError"),
]

REQUESTS = [
    ("/api/studio/learning-chat", {"message": "What is a parti?"}),
    ("/api/studio/chat-render", {"description": "A courtyard at dusk"}),
    ("/api/studio/analyze", {"brief": "Design a small library with a reading room and a garden."}),
]


class FailingClient:
    def __init__(self, error):
        self.error = error
        self.chat = self.completions = self.images = self

    def with_options(self, **_):
        return self

    def create(self, **_):
        raise self.error

    generate = create


@pytest.mark.parametrize("error,status,shown,logged", CASES)
@pytest.mark.parametrize("path,body", REQUESTS)
def test_ai_failures_are_explained_plainly(monkeypatch, caplog, error, status, shown, logged, path, body):
    monkeypatch.setattr(deps, "client", FailingClient(error))
    response = TestClient(main.app).post(path, json=body)
    detail = response.json()["detail"]
    assert response.status_code == status, detail
    assert shown in detail
    assert not [word for word in TECHNICAL if word in detail.lower()]
    assert logged.lower() in caplog.text.lower()
    assert "sk-test" not in caplog.text


@pytest.mark.parametrize("path,body", REQUESTS)
def test_a_missing_key_is_explained_to_the_student_and_in_the_log(monkeypatch, caplog, path, body):
    monkeypatch.setattr(deps, "client", None)
    response = TestClient(main.app).post(path, json=body)
    assert response.status_code == 503
    assert response.json()["detail"] == "The AI tutor is not set up on this site yet. You can keep working without it."
    assert "OPENAI_API_KEY is missing" in caplog.text
