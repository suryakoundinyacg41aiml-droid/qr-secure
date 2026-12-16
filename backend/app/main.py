import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.api.routes import analyze, health, history, intel
from app.config import settings
from app.limiter import limiter
from app.services import feed_store

logger = logging.getLogger("qrsecure.app")
MAX_BODY_BYTES = 16 * 1024


async def _feed_loop() -> None:
    while True:
        try:
            await asyncio.to_thread(feed_store.refresh)
        except Exception:
            logger.exception("feed refresh failed")
        await asyncio.sleep(settings.feed_refresh_hours * 3600)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await asyncio.to_thread(feed_store.load)  # local files first, so the demo list always works
    task = asyncio.create_task(_feed_loop()) if settings.feed_auto_update else None
    yield
    if task:
        task.cancel()


def create_app() -> FastAPI:
    app = FastAPI(title=settings.app_name, version=settings.app_version, lifespan=lifespan)

    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST", "DELETE"],
        allow_headers=["Content-Type", "X-Device-Id"],
    )

    @app.middleware("http")
    async def limit_body_size(request: Request, call_next):
        length = request.headers.get("content-length")
        if length and length.isdigit() and int(length) > MAX_BODY_BYTES:
            return JSONResponse({"detail": "Request body too large."}, status_code=413)
        return await call_next(request)

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        return response

    for router in (health.router, analyze.router, history.router, intel.router):
        app.include_router(router, prefix=settings.api_prefix)
    return app


app = create_app()