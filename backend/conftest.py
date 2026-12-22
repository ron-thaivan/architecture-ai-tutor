"""Shared test setup."""

import pytest

import deps


@pytest.fixture(autouse=True)
def no_paid_calls(request, monkeypatch):
    """Tests never reach OpenAI, even on a computer that has a real key.

    Tests marked `integration` are the exception.
    """
    if request.node.get_closest_marker("integration") is None:
        monkeypatch.setattr(deps, "client", None)
