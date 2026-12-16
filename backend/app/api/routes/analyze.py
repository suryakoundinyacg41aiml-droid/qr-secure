import logging

from fastapi import APIRouter, Depends, HTTPException, Request

from app.config import settings
from app.deps import optional_device_id
from app.limiter import limiter
from app.schemas.analyze import AnalyzeRequest
from app.services import history_repo, intel_service
from engine.analyzer import analyze
from engine.models import AnalysisReport

router = APIRouter(tags=["analysis"])
logger = logging.getLogger("qrsecure.api")


@router.post("/analyze", response_model=AnalysisReport)
@limiter.limit(settings.rate_limit_analyze)
def analyze_url(
    request: Request,
    body: AnalyzeRequest,
    device_id: str | None = Depends(optional_device_id),
) -> AnalysisReport:
    try:
        report = analyze(
            body.url,
            require_intel_for_low_risk=settings.require_intel_for_low_risk,
            intel=intel_service,
            tls_enabled=settings.enable_tls_check,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    if body.save_history and device_id:
        try:
            history_repo.add(device_id, report)
        except Exception:  # history must never break an analysis
            logger.exception("could not save scan history")
    return report