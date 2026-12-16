from fastapi import APIRouter, HTTPException, Request

from app.config import settings
from app.limiter import limiter
from app.schemas.analyze import AnalyzeRequest
from engine.analyzer import analyze
from engine.models import AnalysisReport

router = APIRouter(tags=["analysis"])


@router.post("/analyze", response_model=AnalysisReport)
@limiter.limit(settings.rate_limit_analyze)
def analyze_url(request: Request, body: AnalyzeRequest) -> AnalysisReport:
    try:
        return analyze(
            body.url, require_intel_for_low_risk=settings.require_intel_for_low_risk
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc