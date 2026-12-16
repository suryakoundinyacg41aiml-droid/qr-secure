from typing import Literal

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    url: str = Field(min_length=1, max_length=4096)
    source: Literal["camera", "upload", "share", "manual"] = "camera"
    save_history: bool = True