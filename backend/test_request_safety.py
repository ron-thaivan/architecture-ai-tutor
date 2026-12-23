"""What a visitor can reach, and what happens with bad input."""

import asyncio
import threading
import time
from types import SimpleNamespace

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

import api_routes
import auth
import database
import deps
import main


@pytest.fixture
def client():
    return TestClient(main.app, raise_server_exceptions=False)


# --- Built website files -----------------------------------------------------

@pytest.fixture
def site(tmp_path, monkeypatch):
    root = tmp_path / "frontend" / "dist"
    root.mkdir(parents=True)
    (root / "index.html").write_text("<html>app</html>")
    (root / "logo.svg").write_text("<svg/>")
    (tmp_path / "private.txt").write_text("private")
    monkeypatch.setattr(main, "STATIC_ROOT", root)
    return root


def test_site_files_are_served_and_app_routes_open_the_app(site):
    assert main.site_file("logo.svg") == site / "logo.svg"
    assert main.site_file("studio") == site / "index.html"
    assert main.site_file("") == site / "index.html"


@pytest.mark.parametrize("url", ["/..%2f..%2fprivate.txt", "/%2e%2e/%2e%2e/private.txt", "/%2fetc%2fhostname", "/studio", "/"])
def test_every_page_address_opens_the_app(site, url):
    app = FastAPI()
    main.serve_site(app)
    response = TestClient(app).get(url)
    assert response.status_code == 200 and response.text == "<html>app</html>"
    assert TestClient(app).get("/api/unknown").status_code == 404


@pytest.mark.parametrize("path", ["../../private.txt", "/etc/hostname", "a/../../../private.txt", "bad\x00name"])
def test_only_files_inside_the_built_site_are_served(site, path):
    assert main.site_file(path) == site / "index.html"


# --- Settings that should be safe without any configuration ------------------

def test_evaluation_endpoints_are_off_unless_enabled(client, monkeypatch):
    monkeypatch.delenv("EVAL_MODE", raising=False)
    assert client.get("/api/eval/health").status_code == 404


def test_evaluation_requests_cannot_choose_where_files_are_written(client, monkeypatch, tmp_path):
    monkeypatch.setenv("EVAL_MODE", "1")
    seen = {}
    monkeypatch.setattr("eval_routes.run_simulate_evaluate", lambda *a, **k: seen.update(k) or {})
    client.post("/api/eval/simulate-evaluate", json={"output_dir": str(tmp_path / "elsewhere")})
    assert "output_dir" not in seen


def test_other_websites_cannot_call_the_api_by_default(client, monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    assert "*" not in main.allowed_origins()
    assert "http://localhost:5173" in main.allowed_origins()
    monkeypatch.setenv("CORS_ORIGINS", "https://studio.example, ")
    assert main.allowed_origins() == ["https://studio.example"]


# --- Errors ------------------------------------------------------------------

def test_a_rejected_key_is_not_described_to_visitors(monkeypatch):
    import httpx
    from openai import AuthenticationError

    response = httpx.Response(401, request=httpx.Request("POST", "https://api.openai.com"))

    class Rejects:
        class chat:
            class completions:
                @staticmethod
                def create(**_):
                    raise AuthenticationError("bad key", response=response, body=None)

    monkeypatch.setattr(deps, "client", Rejects)
    monkeypatch.setattr(deps, "API_KEY", "sk-test-1234567890abcd")
    with pytest.raises(HTTPException) as error:
        deps.create_chat_completion(model="m", messages=[])
    assert error.value.status_code == 503
    assert "sk-" not in error.value.detail and "abcd" not in error.value.detail
    assert "key=" not in error.value.detail


@pytest.mark.parametrize("method", ["get", "delete"])
def test_a_malformed_chat_id_is_not_found(client, monkeypatch, method):
    monkeypatch.setattr(api_routes, "verify_token", lambda _: "a@example.edu")
    monkeypatch.setattr(database, "chat_sessions", lambda: SimpleNamespace(find_one=None, delete_one=None))
    assert getattr(client, method)("/api/sessions/not-an-id").status_code == 404


def test_a_file_that_is_not_a_pdf_gets_a_clear_message(client, monkeypatch):
    monkeypatch.setattr(api_routes, "verify_token", lambda _: "a@example.edu")
    response = client.post("/api/user_textbooks/from_pdf", files={"file": ("x.pdf", b"hello", "application/pdf")})
    assert response.status_code == 400
    assert "PDF" in response.json()["detail"]


def test_very_large_requests_are_refused(client, monkeypatch):
    monkeypatch.setenv("MAX_REQUEST_MB", "1")
    response = client.post("/api/studio/analyze", json={"brief": "x" * (2 * 1024 * 1024)})
    assert response.status_code == 413
    chunks = (b"x" * 65536 for _ in range(40))
    assert client.post("/api/studio/analyze", content=chunks).status_code == 413


# --- One student's request must not affect another's -------------------------

def test_a_slow_answer_does_not_block_other_students(monkeypatch):
    """/api/chat used to hold the whole server until OpenAI replied."""
    started, release = threading.Event(), threading.Event()

    def slow(**_):
        started.set()
        release.wait(5)
        raise HTTPException(502, "slow")

    monkeypatch.setattr(api_routes, "create_chat_completion", slow)
    with TestClient(main.app) as client:
        waiting = threading.Thread(target=lambda: client.post("/api/chat", json={"message": "what is induction"}))
        waiting.start()
        assert started.wait(5)
        begun = time.perf_counter()
        assert client.get("/api/version").status_code == 200
        elapsed = time.perf_counter() - begun
        release.set()
        waiting.join()
    assert elapsed < 2


def test_uploaded_textbooks_of_similar_emails_stay_separate(monkeypatch, tmp_path):
    import user_textbook_store as store

    monkeypatch.setattr(store, "BASE_DIR", str(tmp_path))
    book = store.new_book_id()
    store.save_user_textbook("ana+studio@example.edu", book, {}, b"%PDF-", label="Ana", pdf_page_offset=0)
    assert store.user_owns_book("ana+studio@example.edu", book)
    assert not store.user_owns_book("ana_studio@example.edu", book)
    # Ordinary addresses keep the folder they already have.
    assert store.user_dir("Ana@example.edu").endswith("ana@example.edu")


def test_auth_is_off_without_firebase(monkeypatch):
    monkeypatch.delenv("FIREBASE_SERVICE_ACCOUNT", raising=False)
    monkeypatch.setattr(auth, "_initialized", False)
    assert auth.verify_token("Bearer something") is None


# --- Requests handled at the same time ---------------------------------------

def test_two_students_keep_their_own_textbook_topics():
    import learning_resources as lr

    def book(name):
        return lr.ActiveTextbook(book_id=name, raw={name: {"start": 1, "end": 2}}, pdf_bytes=None, pdf_page_offset=0)

    both_open = threading.Barrier(2)
    topics = {}

    def study(name):
        lr.set_request_book(book(name))
        both_open.wait(5)
        topics[name] = [lr.load_focs_topic_list() for _ in range(2)][-1][0]["name"]
        both_open.wait(5)
        lr.clear_request_book()

    threads = [threading.Thread(target=study, args=(name,)) for name in ("Drawing", "Structures")]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert topics == {"Drawing": "Drawing", "Structures": "Structures"}


def test_progress_saved_at_the_same_time_is_not_lost(monkeypatch, tmp_path):
    import student_bar_store as bars

    monkeypatch.setattr(bars, "STUDENT_BAR_DIR", str(tmp_path))
    monkeypatch.setattr(bars.lr, "load_outline_dict", lambda *_: {"1 Sets": {"start": 1, "end": 2, "1.1 Basics": {"start": 1, "end": 2}}})
    threads = [
        threading.Thread(target=bars.update_bar_from_message, args=("ana", "I don't understand 1.1"))
        for _ in range(12)
    ]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert bars.load_bar("ana")["confusion_counts"]["1.1"] == 12


@pytest.mark.parametrize("paper_id", ["web-paper", "../../elsewhere"])
def test_failed_grading_leaves_no_files_behind(monkeypatch, tmp_path, paper_id):
    from AutoGrader import grader, public_api
    from AutoGrader.models import QuestionAnswerPdfPair

    monkeypatch.setattr(grader.tempfile, "tempdir", str(tmp_path))
    question = tmp_path / "question.png"
    question.write_bytes(b"image")

    async def pairs(*_, **__):
        return [QuestionAnswerPdfPair(question_label="1", question_pdf=b"q", answer_pdf=b"a")]

    async def fails(*_, **__):
        assert list(tmp_path.glob("autograder_*"))
        raise RuntimeError("no answer from OpenAI")

    monkeypatch.setattr(grader.AutoGraderEntry, "_load_document_bytes", staticmethod(lambda _: b"pdf"))
    monkeypatch.setattr(grader.DocumentSplitter, "build_question_answer_pairs", pairs)
    monkeypatch.setattr(grader.AutoGraderEntry, "score_paper", fails)
    request = public_api.AutoGraderGradeRequest(paper_id=paper_id, question_source=str(question), answer_source=str(question))
    with pytest.raises(RuntimeError):
        asyncio.run(public_api.grade_paper_once(request))
    assert not list(tmp_path.glob("autograder_*"))
