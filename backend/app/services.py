from pathlib import Path

from app.config import settings
from app.db.history import HistoryRepository
from engine.intel.feeds import FeedSource, FeedStore
from engine.intel.service import IntelService


def _sources() -> list[FeedSource]:
    sources = [FeedSource(name="openphish", category="Phishing",
                          label="OpenPhish community feed", url="https://openphish.com/feed.txt")]
    if settings.abusech_auth_key:
        sources.append(FeedSource(
            name="urlhaus", category="Malware distribution", label="URLhaus",
            url=settings.urlhaus_export_url.format(key=settings.abusech_auth_key)))
    return sources


feed_store = FeedStore(Path(settings.feeds_dir), _sources(), settings.feed_refresh_hours)
intel_service = IntelService(feed_store, safe_browsing_key=settings.safe_browsing_api_key)
history_repo = HistoryRepository(
    settings.database_path, settings.history_retention_days, settings.history_max_per_device)