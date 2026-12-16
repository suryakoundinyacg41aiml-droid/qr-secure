from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi import Path as PathParam

from app.config import settings
from app.deps import require_device_id
from app.limiter import limiter
from app.schemas.history import ClearResponse, HistoryDetail, HistoryItem
from app.services import history_repo

router = APIRouter(tags=["history"])


@router.get("/history", response_model=list[HistoryItem])
@limiter.limit(settings.rate_limit_history)
def list_history(request: Request, device_id: str = Depends(require_device_id)):
    return history_repo.list(device_id)


@router.get("/history/{scan_id}", response_model=HistoryDetail)
@limiter.limit(settings.rate_limit_history)
def get_history_item(
    request: Request,
    scan_id: str = PathParam(pattern=r"^[0-9a-f]{32}$"),
    device_id: str = Depends(require_device_id),
):
    item = history_repo.get(device_id, scan_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Scan not found.")
    return item


@router.delete("/history", response_model=ClearResponse)
@limiter.limit(settings.rate_limit_history)
def clear_history(request: Request, device_id: str = Depends(require_device_id)):
    return {"deleted": history_repo.clear(device_id)}