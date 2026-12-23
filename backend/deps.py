"""Common dependencies: environment, OpenAI client, helpers."""

import logging
import os
import re

from fastapi import HTTPException
from dotenv import load_dotenv
from openai import APITimeoutError, AuthenticationError, OpenAI, OpenAIError

from usage_limits import charge

logger = logging.getLogger(__name__)

# 从 main.py 同级目录加载 .env，避免从项目根启动时读不到 backend/.env
_env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
load_dotenv(dotenv_path=_env_path)
load_dotenv()  # 再读当前工作目录的 .env（可选）


def clamp_int_0_100(x: str) -> int:
    m = re.search(r"-?\d+", x or "")
    if not m:
        return 50
    v = int(m.group(0))
    return max(0, min(100, v))


# ================================
# API KEY & CLIENT INIT
# ================================
def _normalize_api_key(raw: str | None) -> str | None:
    """清洗环境变量中的 API Key，去掉引号和 BOM 等异常字符。"""
    if raw is None:
        return None
    cleaned = raw.strip().strip('"').strip("'")
    # Windows UTF-8 文件有时会带 BOM
    if cleaned.startswith("\ufeff"):
        cleaned = cleaned.lstrip("\ufeff")
    cleaned = cleaned.strip()
    return cleaned or None


API_KEY = _normalize_api_key(os.getenv("OPENAI_API_KEY") or os.getenv("API_KEY"))
client = OpenAI(api_key=API_KEY) if API_KEY else None


NOT_SET_UP = "The AI tutor is not set up on this site yet. You can keep working without it."
UNAVAILABLE = "The AI tutor is not available right now. Please try again later."


def require_openai_client() -> OpenAI:
    if client is None:
        logger.error("OPENAI_API_KEY is missing. Add it to backend/.env or the environment, then restart the backend.")
        raise HTTPException(503, NOT_SET_UP)
    return client


def ai_problem(exc: OpenAIError) -> HTTPException:
    """What to tell a student when OpenAI fails. The technical reason is for the server log only."""
    status = getattr(exc, "status_code", None)
    if isinstance(exc, AuthenticationError):
        logger.error("OpenAI did not accept OPENAI_API_KEY. Check that it is valid and not revoked.")
        return HTTPException(503, NOT_SET_UP)
    if {getattr(exc, "code", None), getattr(exc, "type", None)} & {"insufficient_quota", "billing_hard_limit_reached"}:
        logger.error("The OpenAI project is out of credit. Check its credits and billing limits.")
        return HTTPException(503, UNAVAILABLE)
    if status == 429:
        logger.warning("OpenAI rate limit reached.")
        delay = exc.response.headers.get("retry-after", "")
        known = delay.isascii() and delay.isdigit() and 0 < len(delay) <= 4
        return HTTPException(429, "The AI tutor is busy. Please "
                             + (f"wait {delay} seconds, then try again." if known else "try again in a minute."))
    if status in (403, 404):
        logger.error("OpenAI refused the request (%s). Check the project's model access and key permissions.", status)
        return HTTPException(502, UNAVAILABLE)
    logger.error("OpenAI request failed: %s (status %s)", exc.__class__.__name__, status)
    if isinstance(exc, APITimeoutError):
        return HTTPException(502, "The AI tutor took too long to answer. Please try again.")
    return HTTPException(502, UNAVAILABLE)


def create_chat_completion(**kwargs):
    api_client = require_openai_client()
    charge("text")
    if "timeout" not in kwargs:
        kwargs["timeout"] = 90.0
    try:
        return api_client.chat.completions.create(**kwargs)
    except OpenAIError as exc:
        raise ai_problem(exc) from exc
