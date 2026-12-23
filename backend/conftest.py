"""Shared test setup."""

import pytest

import deps
import grade_store
import student_bar_store
import usage_limits
import user_textbook_store


@pytest.fixture(autouse=True)
def no_paid_calls(request, monkeypatch):
    """Tests never reach OpenAI, even on a computer that has a real key.

    Tests marked `integration` are the exception.
    """
    if request.node.get_closest_marker("integration") is None:
        monkeypatch.setattr(deps, "client", None)


@pytest.fixture(autouse=True)
def fresh_usage_limits():
    usage_limits.reset()


@pytest.fixture(autouse=True)
def temporary_student_files(monkeypatch, tmp_path_factory):
    """Tests never add files to backend/data."""
    folder = tmp_path_factory.mktemp("student-files")
    for module, name in ((student_bar_store, "STUDENT_BAR_DIR"), (grade_store, "GRADE_DIR"), (user_textbook_store, "BASE_DIR")):
        monkeypatch.setattr(module, name, str(folder / name.lower()))
