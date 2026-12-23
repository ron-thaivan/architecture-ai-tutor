"""Textbook / FOCS data helpers and PDF utilities."""

import base64
import json
import os
import re
import threading
from contextlib import contextmanager
from dataclasses import dataclass, field
from typing import Any, Dict, Iterator, List, Optional

import user_textbook_store as uts

import pymupdf

from deps import create_chat_completion
from pdf_lock import one_pdf_at_a_time

# PDF 前 15 页无内容，教材第 "1" 页对应 PDF 第 16 页
PDF_PAGE_OFFSET = 15

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
FOCS_JSON_PATH = os.path.join(DATA_DIR, "FOCS.json")
FOCS_PDF_PATH = os.path.join(DATA_DIR, "FOCS.pdf")  # 或 data 下首个 .pdf

_focs_pdf_bytes: Optional[bytes] = None
_focs_json_disk_cache: Optional[Dict[str, Any]] = None

_tls = threading.local()


@dataclass
class ActiveTextbook:
    book_id: str
    raw: Dict[str, Any]
    pdf_bytes: Optional[bytes]
    pdf_page_offset: int
    topics: List[Dict[str, Any]] = field(default_factory=list)  # [{name, start, end}, ...], filled when first needed


def _load_focs_json_from_disk() -> Dict[str, Any]:
    global _focs_json_disk_cache
    if _focs_json_disk_cache is not None:
        return _focs_json_disk_cache
    if os.path.exists(FOCS_JSON_PATH):
        with open(FOCS_JSON_PATH, encoding="utf-8") as f:
            _focs_json_disk_cache = json.load(f)
    else:
        _focs_json_disk_cache = {}
    return _focs_json_disk_cache


def get_effective_raw() -> Dict[str, Any]:
    ctx = getattr(_tls, "book", None)
    if ctx is not None:
        return ctx.raw
    return _load_focs_json_from_disk()


def effective_pdf_page_offset() -> int:
    ctx = getattr(_tls, "book", None)
    if ctx is not None:
        return int(ctx.pdf_page_offset)
    return PDF_PAGE_OFFSET


def get_effective_pdf_bytes() -> Optional[bytes]:
    ctx = getattr(_tls, "book", None)
    if ctx is not None and ctx.pdf_bytes is not None:
        return ctx.pdf_bytes
    return load_focs_pdf()


def set_request_book(ctx: ActiveTextbook) -> None:
    _tls.book = ctx


def clear_request_book() -> None:
    if hasattr(_tls, "book"):
        delattr(_tls, "book")


@contextmanager
def request_book(book_id: Optional[str], user_email: Optional[str]) -> Iterator[ActiveTextbook]:
    ctx = resolve_textbook_for_request(book_id, user_email)
    set_request_book(ctx)
    try:
        yield ctx
    finally:
        clear_request_book()


def resolve_textbook_for_request(book_id: Optional[str], user_email: Optional[str]) -> ActiveTextbook:
    bid = (book_id or "focs").strip() or "focs"
    if bid == "focs":
        raw = _load_focs_json_from_disk()
        return ActiveTextbook(
            book_id="focs",
            raw=raw,
            pdf_bytes=load_focs_pdf(),
            pdf_page_offset=PDF_PAGE_OFFSET,
        )
    if (
        bid.startswith("user_")
        and user_email
        and uts.is_valid_user_book_id(bid)
        and uts.user_owns_book(user_email, bid)
    ):
        raw = uts.load_outline(user_email, bid) or {}
        meta = uts.load_meta(user_email, bid) or {}
        off = int(meta.get("pdf_page_offset", 0))
        pdf = uts.load_pdf_bytes(user_email, bid)
        return ActiveTextbook(book_id=bid, raw=raw, pdf_bytes=pdf, pdf_page_offset=off)
    raw = _load_focs_json_from_disk()
    return ActiveTextbook(
        book_id="focs",
        raw=raw,
        pdf_bytes=load_focs_pdf(),
        pdf_page_offset=PDF_PAGE_OFFSET,
    )


def load_outline_dict(book_id: Optional[str], user_email: Optional[str]) -> Dict[str, Any]:
    """不修改 TLS；用于 student_bar 等在请求外解析目录。"""
    return resolve_textbook_for_request(book_id or "focs", user_email).raw


def get_focs_chapter_tree(chapter_filter: Optional[str] = None) -> str:
    """
    从 FOCS.json 生成教材章节树（缩进 + 页码）。
    chapter_filter: 若为 "5"，只返回第 5 章及其 sections，不返回全书；None 则返回全书。
    """
    raw = get_effective_raw()
    if not raw:
        return ""

    def fmt_range(d: Dict[str, Any]) -> str:
        start = d.get("start") or (d.get("_range", {}) or {}).get("start")
        end = d.get("end") or (d.get("_range", {}) or {}).get("end")
        if start is not None and end is not None:
            if start == end:
                return f" (p. {start})"
            return f" (pp. {start}-{end})"
        return ""

    def walk(obj: Dict[str, Any], indent: int) -> List[str]:
        lines: List[str] = []
        prefix = "  " * indent
        for k, v in obj.items():
            if k == "_range" or not isinstance(v, dict):
                continue
            rng = fmt_range(v)
            lines.append(f"{prefix}{k}{rng}")
            sub = walk(v, indent + 1)
            lines.extend(sub)
        return lines

    if chapter_filter is not None and str(chapter_filter).strip():
        num = str(chapter_filter).strip()
        for k, v in raw.items():
            if k == "_range" or not isinstance(v, dict):
                continue
            first_word = k.split()[0] if k.split() else ""
            if first_word == num or k.startswith(num + " "):
                lines = [k + fmt_range(v)] + walk(v, 1)
                return "\n".join(lines)
        return ""

    lines = walk(raw, 0)
    return "\n".join(lines) if lines else ""


def _get_range_from_node(v: Dict[str, Any]) -> Optional[tuple]:
    start = v.get("start") or (v.get("_range") or {}).get("start")
    end = v.get("end") or (v.get("_range") or {}).get("end")
    if start is not None and end is not None:
        try:
            return (int(start), int(end))
        except (TypeError, ValueError):
            pass
    return None


def get_chapter_start_end_name(chapter_filter: str) -> Optional[tuple]:
    """
    根据章节号取该章在 FOCS 中的起始/结束页（教材页码）及章节名。
    返回 (start_book, end_book, name) 或 None。
    """
    if not chapter_filter:
        return None
    raw = get_effective_raw()
    if not raw:
        return None
    num = str(chapter_filter).strip()
    for k, v in raw.items():
        if k == "_range" or not isinstance(v, dict):
            continue
        first_word = k.split()[0] if k.split() else ""
        if first_word != num and not k.startswith(num + " "):
            continue
        r = _get_range_from_node(v)
        if r:
            return (r[0], r[1], k)
        break
    return None


def get_section_start_end_name(section_filter: str) -> Optional[tuple]:
    """
    根据小节号（如 5.1、5.1.1）在 FOCS 整棵树中查找，返回 (start_book, end_book, name)。
    支持 chapter（5）和 subsection（5.1、5.1.1）。
    """
    if not section_filter:
        return None
    raw = get_effective_raw()
    if not raw:
        return None
    prefix = str(section_filter).strip()

    def walk(obj: Dict[str, Any]) -> Optional[tuple]:
        for k, v in obj.items():
            if k == "_range" or not isinstance(v, dict):
                continue
            first_word = k.split()[0] if k.split() else ""
            if first_word == prefix:
                r = _get_range_from_node(v)
                if r:
                    return (r[0], r[1], k)
            found = walk(v)
            if found:
                return found
        return None

    return walk(raw)


def extract_chapter_from_message(message: str) -> Optional[str]:
    """从用户消息中解析出章节号，例如 'chapter 5' / '第5章' / '5' -> '5'。"""
    if not message or not isinstance(message, str):
        return None
    s = message.strip()
    m = re.search(r"(?:chapter|ch\.?)\s*(\d+)", s, re.IGNORECASE)
    if m:
        return m.group(1)
    m = re.search(r"第\s*(\d+)\s*章", s)
    if m:
        return m.group(1)
    if re.match(r"^\d+\s*$", s):
        return s.strip()
    m = re.search(r"\b(\d+)\s*章", s)
    if m:
        return m.group(1)
    return None


def extract_section_from_message(message: str) -> Optional[str]:
    """
    从用户消息中解析出章节或小节号，如 '5.1' / 'section 5.1' / '5.1.1' -> '5.1' 或 '5.1.1'；
    'chapter 5' / '5' -> '5'。优先匹配 subsection（含小数点），否则用 chapter。
    """
    if not message or not isinstance(message, str):
        return None
    s = message.strip()
    m = re.search(r"(?:section|subsection)?\s*(\d+\.\d+(?:\.\d+)*)", s, re.IGNORECASE)
    if m:
        return m.group(1).strip()
    m = re.search(r"\b(\d+\.\d+(?:\.\d+)*)\b", s)
    if m:
        return m.group(1)
    return extract_chapter_from_message(message)


def load_focs_topic_list() -> List[Dict[str, Any]]:
    """从当前教材目录解析出所有有页码的 topic。"""
    book = getattr(_tls, "book", None)
    if book is not None and book.topics:
        return book.topics
    raw = get_effective_raw()
    if not raw:
        return []

    def extract_topics(obj: Dict[str, Any]) -> List[Dict[str, Any]]:
        items: List[Dict[str, Any]] = []
        for k, v in obj.items():
            if k == "_range":
                continue
            if isinstance(v, dict):
                start = v.get("start") or (v.get("_range", {}).get("start"))
                end = v.get("end") or (v.get("_range", {}).get("end"))
                if start is not None and end is not None:
                    try:
                        s, e = int(start), int(end)
                        items.append({"name": k, "start": s, "end": e})
                    except (TypeError, ValueError):
                        pass
                items.extend(extract_topics(v))
        return items

    topics = extract_topics(raw)
    if book is not None:
        book.topics = topics
    return topics


def load_focs_pdf() -> Optional[bytes]:
    """加载 data 下的 PDF。优先 FOCS.pdf，否则取首个 .pdf。"""
    global _focs_pdf_bytes
    if _focs_pdf_bytes is not None:
        return _focs_pdf_bytes
    if os.path.exists(FOCS_PDF_PATH):
        with open(FOCS_PDF_PATH, "rb") as f:
            _focs_pdf_bytes = f.read()
        return _focs_pdf_bytes
    if os.path.isdir(DATA_DIR):
        for fn in os.listdir(DATA_DIR):
            if fn.lower().endswith(".pdf"):
                path = os.path.join(DATA_DIR, fn)
                with open(path, "rb") as f:
                    _focs_pdf_bytes = f.read()
                return _focs_pdf_bytes
    return None


def match_topic_with_llm(question: str) -> Optional[Dict[str, Any]]:
    """用 LLM 根据学生问题匹配 FOCS.json 中最相关的 topic。若问题与课程完全无关则返回 None。"""
    topics = load_focs_topic_list()
    if not topics:
        return None
    names = [t["name"] for t in topics[:120]]  # 限制长度
    prompt = (
        f"You are matching a student question to a textbook topic, remember to choose the topic by how to solve the question instead of the words\n\n"
        f"Student question: {question}\n\n"
        f"If the question is COMPLETELY unrelated to this course (e.g. greetings like 'hi', random chat, "
        f"questions about other subjects), reply with exactly: UNRELATED\n\n"
        f"choose the most relevant topic from this list. Reply with ONLY one exact topic name, no quotes:\n"
        + "\n".join(f"- {n}" for n in names)
    )
    resp = create_chat_completion(
        model="gpt-5.2",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.0,
    )
    chosen = (resp.choices[0].message.content or "").strip().strip('"\'')
    if chosen.upper() == "UNRELATED":
        return None
    for t in topics:
        if t["name"] == chosen:
            return t
    # 模糊匹配
    for t in topics:
        if chosen in t["name"] or t["name"] in chosen:
            return t
    return None


@one_pdf_at_a_time
def render_pdf_page_range_to_base64(
    pdf_bytes: bytes, start_page_1based: int, end_page_1based: int, dpi: int = 120
) -> List[str]:
    """将 PDF 指定页码范围（1-based，含首尾）逐页渲染为 PNG，返回 base64 字符串列表。"""
    out: List[str] = []
    try:
        doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
        start = max(1, min(start_page_1based, len(doc)))
        end = max(start, min(end_page_1based, len(doc)))
        for i in range(start - 1, end):
            page = doc[i]
            pix = page.get_pixmap(dpi=dpi)
            img_bytes = pix.tobytes("png")
            out.append(base64.b64encode(img_bytes).decode("utf-8"))
        doc.close()
    except Exception:
        pass
    return out


@one_pdf_at_a_time
def render_user_pdf_first_pages_to_base64(
    pdf_bytes: bytes, *, max_pages: int = 8, dpi: int = 120
) -> List[str]:
    """用户上传的 PDF：将前 max_pages 页渲染为 PNG base64，供多模态对话使用。"""
    out: List[str] = []
    doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    try:
        n = min(len(doc), max(1, int(max_pages)))
        for i in range(n):
            page = doc[i]
            pix = page.get_pixmap(dpi=dpi)
            img_bytes = pix.tobytes("png")
            out.append(base64.b64encode(img_bytes).decode("utf-8"))
    finally:
        doc.close()
    return out


@one_pdf_at_a_time
def extract_pdf_pages_text(pdf_bytes: bytes, start_page: int, end_page: int, max_chars: int = 15000) -> str:
    """提取 PDF 指定页码范围（1-based）的整页文本。"""
    doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    text = ""
    for i in range(start_page - 1, min(end_page, len(doc))):
        page = doc[i]
        text += page.get_text() + "\n\n"
        if len(text) > max_chars:
            break
    doc.close()
    return text.strip()


@one_pdf_at_a_time
def extract_all_pdf_text(pdf_bytes: bytes) -> str:
    with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
        return "\n".join(page.get_text() for page in doc)


@one_pdf_at_a_time
def pdf_page_count(pdf_bytes: bytes) -> int:
    with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
        return len(doc)
