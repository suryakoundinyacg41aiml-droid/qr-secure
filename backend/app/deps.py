import re

from fastapi import Header, HTTPException

_DEVICE_ID_RE = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")


def optional_device_id(x_device_id: str | None = Header(default=None)) -> str | None:
    if x_device_id and _DEVICE_ID_RE.match(x_device_id):
        return x_device_id.lower()
    return None


def require_device_id(x_device_id: str | None = Header(default=None)) -> str:
    device_id = optional_device_id(x_device_id)
    if device_id is None:
        raise HTTPException(status_code=400, detail="Missing or invalid X-Device-Id header.")
    return device_id