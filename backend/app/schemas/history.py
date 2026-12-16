from datetime import datetime

from pydantic import BaseModel

from engine.models import CheckResult, Classification


class HistoryItem(BaseModel):
    scan_id: str
    created_at: datetime
    url: str
    domain: str
    classification: Classification
    score: int
    reason: str


class HistoryDetail(HistoryItem):
    checks: list[CheckResult]


class ClearResponse(BaseModel):
    deleted: int