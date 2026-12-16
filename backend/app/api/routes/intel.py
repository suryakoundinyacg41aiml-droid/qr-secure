from fastapi import APIRouter, Request

from app.config import settings
from app.limiter import limiter
from app.services import feed_store, intel_service

router = APIRouter(tags=["system"])


@router.get("/intel/status")
@limiter.limit(settings.rate_limit_history)
def intel_status(request: Request) -> dict:
    return {
        "feeds": feed_store.status(),
        "safe_browsing_enabled": intel_service.has_remote,
        "tls_check_enabled": settings.enable_tls_check,
    }