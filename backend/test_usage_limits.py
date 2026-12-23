"""Limits on paid AI calls."""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import deps
import main
import usage_limits


@pytest.fixture
def ai(monkeypatch):
    """A free stand-in for OpenAI that counts calls."""
    calls = []

    def create(**kwargs):
        calls.append(kwargs)
        message = SimpleNamespace(content="An answer.", refusal=None, tool_calls=None)
        return SimpleNamespace(choices=[SimpleNamespace(message=message, finish_reason="stop")])

    monkeypatch.setattr(deps, "client", SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create))))
    return calls


@pytest.fixture
def client():
    return TestClient(main.app)


def ask(client, **headers):
    return client.post("/api/studio/learning-chat", json={"message": "What is a parti?"}, headers=headers)


def test_a_visitor_can_use_ai_up_to_the_limit_then_gets_a_clear_message(client, ai, monkeypatch):
    monkeypatch.setenv("AI_LIMIT_GUEST_TEXT", "2/10")
    assert [ask(client).status_code for _ in range(3)] == [200, 200, 429]
    assert len(ai) == 2
    refused = ask(client)
    assert "this hour" in refused.json()["detail"]
    assert int(refused.headers["retry-after"]) > 0


def test_the_limit_lifts_when_the_hour_passes_but_the_day_still_counts(client, ai, monkeypatch):
    monkeypatch.setenv("AI_LIMIT_GUEST_TEXT", "1/2")
    clock = SimpleNamespace(now=1_000_000 * 3600.0)
    monkeypatch.setattr(usage_limits.time, "time", lambda: clock.now)
    assert ask(client).status_code == 200
    assert ask(client).status_code == 429
    clock.now += 3600
    assert ask(client).status_code == 200
    clock.now += 3600
    refused = ask(client)
    assert refused.status_code == 429 and "today" in refused.json()["detail"]


def test_signed_in_students_have_their_own_allowance(client, ai, monkeypatch):
    monkeypatch.setenv("AI_LIMIT_GUEST_TEXT", "1/1")
    monkeypatch.setenv("AI_LIMIT_MEMBER_TEXT", "2/2")
    monkeypatch.setattr(usage_limits, "verify_token", lambda header: {"Bearer a": "a@x.edu", "Bearer b": "b@x.edu", "Bearer n": "anon:1"}.get(header))
    assert [ask(client, Authorization="Bearer a").status_code for _ in range(3)] == [200, 200, 429]
    assert ask(client, Authorization="Bearer b").status_code == 200
    # Anonymous accounts are free to create, so they count as guests.
    assert ask(client, Authorization="Bearer n").status_code == 200
    assert ask(client).status_code == 429


def test_the_whole_site_has_a_daily_ceiling(client, ai, monkeypatch):
    monkeypatch.setenv("AI_LIMIT_SITE_TEXT", "1")
    assert ask(client).status_code == 200
    refused = ask(client)
    assert refused.status_code == 429 and "The tutor" in refused.json()["detail"]


def test_images_have_their_own_limit(client, monkeypatch):
    monkeypatch.setenv("AI_LIMIT_GUEST_IMAGE", "0/0")
    # Has no `images`, so reaching OpenAI would raise instead of returning 429.
    monkeypatch.setattr("studio_inspiration.require_openai_client", lambda: SimpleNamespace(with_options=lambda **_: None))
    refused = client.post("/api/studio/chat-render", json={"description": "A courtyard"})
    assert refused.status_code == 429 and "image" in refused.json()["detail"]


def test_an_answer_already_paid_for_is_not_thrown_away(client, ai, monkeypatch):
    """One chat message can take several AI calls; the limit applies between messages."""
    monkeypatch.setenv("AI_LIMIT_GUEST_TEXT", "1/1")
    history = [{"sender": "user", "text": "Hello"}, {"sender": "ai", "text": "Hi"}]
    reply = client.post("/api/chat", json={"message": "Explain why this tall wall needs a wide footing here", "history": history})
    assert reply.status_code == 200 and reply.json()["reply"] == "An answer."
    assert len(ai) > 1
    assert client.post("/api/chat", json={"message": "And another one please?"}).status_code == 429


def test_one_request_cannot_make_unlimited_calls(ai, monkeypatch):
    monkeypatch.setenv("AI_LIMIT_GUEST_TEXT", "1/1")
    with usage_limits.visitor("203.0.113.9", None):
        for _ in range(usage_limits.CALLS_PER_REQUEST):
            usage_limits.charge("text")
        with pytest.raises(usage_limits.UsageLimitReached):
            usage_limits.charge("text")


def test_command_line_evaluations_are_not_limited(ai, monkeypatch):
    monkeypatch.setenv("AI_LIMIT_SITE_TEXT", "0")
    assert deps.create_chat_completion(model="m", messages=[])


def test_forwarded_addresses_are_only_trusted_when_configured(monkeypatch):
    def scope(peer, forwarded):
        return {"client": (peer, 1), "headers": [(b"x-forwarded-for", forwarded.encode())]}

    monkeypatch.delenv("TRUSTED_PROXY_HOPS", raising=False)
    assert usage_limits.visitor_address(scope("10.0.0.1", "203.0.113.7")) == "10.0.0.1"
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "1")
    assert usage_limits.visitor_address(scope("10.0.0.1", "1.1.1.1, 203.0.113.7")) == "203.0.113.7"
    # One home connection has a whole IPv6 block, so the block counts as one visitor.
    a = usage_limits.visitor_address(scope("10.0.0.1", "2001:db8:1:2::1"))
    b = usage_limits.visitor_address(scope("10.0.0.1", "2001:db8:1:2:ffff::9"))
    assert a == b


@pytest.mark.parametrize("value,expected", [("5/50", (5, 50)), ("off", (None, None)), ("nonsense", (120, 400)), ("", (120, 400))])
def test_limit_settings(monkeypatch, value, expected):
    monkeypatch.setenv("AI_LIMIT_GUEST_TEXT", value)
    assert usage_limits.visitor_limits("guest", "text") == expected
