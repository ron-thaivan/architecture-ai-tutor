import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from api_routes import router as api_router
from eval_routes import router as eval_router
from architecture_chat import router as architecture_chat_router
from studio_routes import router as studio_router
import studio_inspiration  # Registers inspiration and drawing endpoints on studio_router.
import database
from request_size import RequestSizeMiddleware
from usage_limits import VisitorMiddleware

# The website and the API share one address in production, so only local development
# needs to be allowed here. Set CORS_ORIGINS if the website calls the API from elsewhere.
LOCAL_ORIGINS = [f"http://{host}:{port}" for host in ("localhost", "127.0.0.1") for port in (5173, 4173)]


def allowed_origins() -> list[str]:
    configured = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "").split(",") if origin.strip()]
    return configured or LOCAL_ORIGINS


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        await run_in_threadpool(database.init_db)
    except Exception as e:
        print(f"[DB] MongoDB init failed: {e}", flush=True)
    yield


app = FastAPI(lifespan=lifespan)

# The last one added runs first, so CORS headers are also on refused requests.
app.add_middleware(VisitorMiddleware)
app.add_middleware(RequestSizeMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)
app.include_router(eval_router)
app.include_router(studio_router)
app.include_router(architecture_chat_router)

_BACKEND_DIR = Path(__file__).resolve().parent
_default_dist = _BACKEND_DIR.parent / "frontend" / "dist"
_dist_env = os.getenv("FRONTEND_DIST", "").strip()
STATIC_ROOT = Path(_dist_env).resolve() if _dist_env else _default_dist


def _frontend_ready() -> bool:
    return STATIC_ROOT.is_dir() and (STATIC_ROOT / "index.html").is_file()


def site_file(path: str) -> Path:
    """The built file for this path, or the app itself for one of its own routes."""
    root = STATIC_ROOT.resolve()
    try:
        candidate = (root / path).resolve()
        if candidate.is_relative_to(root) and candidate.is_file():
            return candidate
    except (OSError, ValueError):  # Not a possible file name.
        pass
    return root / "index.html"


def serve_site(app: FastAPI) -> None:
    assets = STATIC_ROOT / "assets"
    if assets.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets)), name="assets")

    @app.get("/{path:path}")
    def site(path: str):
        if path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        return FileResponse(site_file(path))


if _frontend_ready():
    serve_site(app)
else:

    @app.get("/")
    async def root():
        return {"status": "ok", "msg": "AI Tutor backend running"}
