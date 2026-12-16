from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

CheckStatus = Literal["pass", "warn", "fail", "unavailable"]
Classification = Literal["low_risk", "suspicious", "malicious"]


class CheckResult(BaseModel):
    id: str
    title: str
    status: CheckStatus
    points: int = 0
    detail: str


class IntelFinding(BaseModel):
    source: str
    category: str
    detail: str


class UrlInfo(BaseModel):
    original: str
    normalised: str
    scheme: str
    host: str
    registered_domain: str
    port: int | None
    path: str
    is_https: bool


class AnalysisReport(BaseModel):
    scan_id: str
    classification: Classification
    score: int
    summary: str
    recommendation: str
    allow_proceed: bool
    url: UrlInfo
    checks: list[CheckResult]
    intel: list[IntelFinding] = Field(default_factory=list)
    disclaimer: str
    analysed_at: datetime
    duration_ms: int