import json
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit

from engine.models import AnalysisReport

SCHEMA = """
CREATE TABLE IF NOT EXISTS scans (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    url TEXT NOT NULL,
    domain TEXT NOT NULL,
    classification TEXT NOT NULL,
    score INTEGER NOT NULL,
    reason TEXT NOT NULL,
    checks_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scans_device ON scans(device_id, created_at DESC);
"""


def redact_url(normalised: str) -> str:
    """Keep scheme, host, port and path only: drop credentials, query and fragment."""
    p = urlsplit(normalised)
    host = p.hostname or ""
    if ":" in host:
        host = f"[{host}]"
    port = f":{p.port}" if p.port else ""
    return f"{p.scheme}://{host}{port}{p.path}"[:300]


class HistoryRepository:
    def __init__(self, path: str, retention_days: int = 30, max_per_device: int = 200):
        self.path = path
        self.retention_days = retention_days
        self.max_per_device = max_per_device
        self._ready = False
        self._lock = threading.Lock()

    def _ensure_schema(self) -> None:
        if self._ready:
            return
        with self._lock:
            if self._ready:
                return
            Path(self.path).parent.mkdir(parents=True, exist_ok=True)
            conn = sqlite3.connect(self.path)
            conn.executescript(SCHEMA)
            conn.commit()
            conn.close()
            self._ready = True

    @contextmanager
    def _conn(self):
        self._ensure_schema()
        conn = sqlite3.connect(self.path, timeout=5)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    def add(self, device_id: str, report: AnalysisReport) -> None:
        now = datetime.now(timezone.utc)
        cutoff = (now - timedelta(days=self.retention_days)).isoformat()
        row = (
            report.scan_id, device_id, now.isoformat(), redact_url(report.url.normalised),
            report.url.registered_domain, report.classification, report.score, report.summary,
            json.dumps([c.model_dump() for c in report.checks]),
        )
        with self._conn() as c:
            c.execute(
                "INSERT INTO scans (id, device_id, created_at, url, domain, classification, "
                "score, reason, checks_json) VALUES (?,?,?,?,?,?,?,?,?)", row)
            c.execute("DELETE FROM scans WHERE created_at < ?", (cutoff,))
            c.execute(
                "DELETE FROM scans WHERE device_id = ? AND id NOT IN "
                "(SELECT id FROM scans WHERE device_id = ? ORDER BY created_at DESC LIMIT ?)",
                (device_id, device_id, self.max_per_device))

    def list(self, device_id: str, limit: int = 50) -> list[dict]:
        with self._conn() as c:
            rows = c.execute(
                "SELECT id, created_at, url, domain, classification, score, reason FROM scans "
                "WHERE device_id = ? ORDER BY created_at DESC LIMIT ?", (device_id, limit)).fetchall()
        return [{"scan_id": r["id"], "created_at": r["created_at"], "url": r["url"],
                 "domain": r["domain"], "classification": r["classification"],
                 "score": r["score"], "reason": r["reason"]} for r in rows]

    def get(self, device_id: str, scan_id: str) -> dict | None:
        with self._conn() as c:
            r = c.execute(
                "SELECT id, created_at, url, domain, classification, score, reason, checks_json "
                "FROM scans WHERE device_id = ? AND id = ?", (device_id, scan_id)).fetchone()
        if r is None:
            return None
        return {"scan_id": r["id"], "created_at": r["created_at"], "url": r["url"],
                "domain": r["domain"], "classification": r["classification"],
                "score": r["score"], "reason": r["reason"], "checks": json.loads(r["checks_json"])}

    def clear(self, device_id: str) -> int:
        with self._conn() as c:
            return c.execute("DELETE FROM scans WHERE device_id = ?", (device_id,)).rowcount