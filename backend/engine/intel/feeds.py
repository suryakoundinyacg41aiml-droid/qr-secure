"""Local threat-feed store: plain-text URL lists on disk, matched in memory."""

import logging
import os
import threading
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

import httpx

log = logging.getLogger("qrsecure.feeds")

MAX_FEED_BYTES = 60 * 1024 * 1024
MAX_LINE = 2048
USER_AGENT = {"User-Agent": "QRSecure-academic/0.3"}
LOCAL_CATEGORIES = {"demo_blocklist": "Demo blocklist (safe test entry)"}


@dataclass(frozen=True)
class FeedSource:
    name: str
    category: str
    label: str
    url: str = field(default="", repr=False)  # may contain a key: never log it


@dataclass(frozen=True)
class FeedMatch:
    source: str
    category: str
    kind: str  # "exact" | "same_page"


def parse_feed_text(text: str) -> list[str]:
    urls: list[str] = []
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        token = line.split()[0]
        if token.lower().startswith(("http://", "https://")) and len(token) <= MAX_LINE:
            urls.append(token)
    return urls


def url_keys(url: str) -> tuple[str, str] | None:
    """Return (full_key, path_key) for matching, or None if unusable."""
    try:
        p = urlsplit(url.strip())
        host = (p.hostname or "").lower().rstrip(".")
    except ValueError:
        return None
    if p.scheme.lower() not in ("http", "https") or not host:
        return None
    path = p.path or "/"
    if len(path) > 1:
        path = path.rstrip("/")
    path_key = f"{host}{path}"
    full_key = f"{path_key}?{p.query}" if p.query else path_key
    return full_key, path_key


class FeedStore:
    def __init__(self, directory: Path | str, sources: list[FeedSource], refresh_hours: int = 6):
        self.directory = Path(directory)
        self.sources = {s.name: s for s in sources}
        self.refresh_hours = refresh_hours
        self._full: dict[str, str] = {}
        self._paths: dict[str, str] = {}
        self._counts: dict[str, int] = {}
        self._loaded_at: dict[str, float] = {}
        self._lock = threading.Lock()

    # ---- naming helpers -------------------------------------------------
    def label(self, name: str) -> str:
        src = self.sources.get(name)
        return src.label if src and src.label else name

    def category(self, name: str) -> str:
        src = self.sources.get(name)
        return src.category if src else LOCAL_CATEGORIES.get(name, "Listed URL")

    def coverage_sources(self) -> list[str]:
        """Configured sources that actually loaded entries. Manual files don't count."""
        with self._lock:
            return [n for n in self.sources if self._counts.get(n, 0) > 0]

    # ---- loading --------------------------------------------------------
    def load(self) -> None:
        full: dict[str, str] = {}
        paths: dict[str, str] = {}
        counts: dict[str, int] = {}
        loaded: dict[str, float] = {}
        if self.directory.is_dir():
            for f in sorted(self.directory.glob("*.txt")):
                n = 0
                text = f.read_text(encoding="utf-8", errors="ignore")
                for raw in parse_feed_text(text):
                    keys = url_keys(raw)
                    if not keys:
                        continue
                    full.setdefault(keys[0], f.stem)
                    paths.setdefault(keys[1], f.stem)
                    n += 1
                counts[f.stem] = n
                loaded[f.stem] = f.stat().st_mtime
        with self._lock:
            self._full, self._paths, self._counts, self._loaded_at = full, paths, counts, loaded

    def lookup(self, url: str) -> FeedMatch | None:
        keys = url_keys(url)
        if not keys:
            return None
        with self._lock:
            full, paths = self._full, self._paths
        src = full.get(keys[0])
        if src:
            return FeedMatch(src, self.category(src), "exact")
        src = paths.get(keys[1])
        if src:
            return FeedMatch(src, self.category(src), "same_page")
        return None

    def status(self) -> list[dict]:
        with self._lock:
            counts, loaded = dict(self._counts), dict(self._loaded_at)
        out = []
        for name in sorted(set(counts) | set(self.sources)):
            ts = loaded.get(name)
            out.append({
                "name": name,
                "label": self.label(name),
                "entries": counts.get(name, 0),
                "updated_at": datetime.fromtimestamp(ts, tz=timezone.utc).isoformat() if ts else None,
                "counts_as_coverage": name in self.sources,
            })
        return out

    # ---- downloading ----------------------------------------------------
    def refresh(self, force: bool = False) -> dict[str, str]:
        results: dict[str, str] = {}
        self.directory.mkdir(parents=True, exist_ok=True)
        for src in self.sources.values():
            path = self.directory / f"{src.name}.txt"
            fresh = path.exists() and (time.time() - path.stat().st_mtime) < self.refresh_hours * 3600
            results[src.name] = "fresh" if fresh and not force else self._download(src, path)
            log.info("feed %s: %s", src.name, results[src.name])  # never log the URL
        self.load()
        return results

    def _download(self, src: FeedSource, path: Path) -> str:
        try:
            chunks: list[bytes] = []
            size = 0
            with httpx.stream("GET", src.url, timeout=30, follow_redirects=True, headers=USER_AGENT) as r:
                if r.status_code != 200:
                    return f"http {r.status_code}"
                for chunk in r.iter_bytes():
                    size += len(chunk)
                    if size > MAX_FEED_BYTES:
                        return "too large"
                    chunks.append(chunk)
            text = b"".join(chunks).decode("utf-8", errors="ignore")
        except (httpx.HTTPError, httpx.InvalidURL):
            return "network error"
        if not parse_feed_text(text):
            return "no valid entries"  # keep the previous file
        tmp = path.with_suffix(".tmp")
        tmp.write_text(text, encoding="utf-8")
        os.replace(tmp, path)
        return "updated"