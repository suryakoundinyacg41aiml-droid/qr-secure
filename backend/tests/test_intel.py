from pathlib import Path

import pytest

from engine.analyzer import analyze
from engine.intel.feeds import FeedSource, FeedStore, parse_feed_text
from engine.intel.service import IntelService

FEEDS_DIR = Path(__file__).resolve().parent.parent / "data" / "feeds"


@pytest.fixture
def intel(tmp_path):
    (tmp_path / "openphish.txt").write_text(
        "# comment\nhttps://bad.example/login?id=1\nhttp://other.example/\n", encoding="utf-8")
    store = FeedStore(tmp_path, [FeedSource("openphish", "Phishing", "OpenPhish", "https://x.invalid/f")])
    store.load()
    return IntelService(store)


def test_parse_skips_comments_and_junk():
    assert parse_feed_text("# c\n\nhttps://a.example/x extra\nnot-a-url\n") == ["https://a.example/x"]


@pytest.mark.parametrize("url", [
    "https://bad.example/login?id=1",   # exact
    "https://bad.example/login?id=2",   # same page, different parameter
    "http://other.example",             # trailing-slash normalisation
])
def test_listed_url_is_malicious_and_blocked(intel, url):
    r = analyze(url, intel=intel)
    assert r.classification == "malicious"
    assert r.allow_proceed is False
    assert r.score == 100 and r.intel


def test_clean_url_can_be_low_risk_when_intel_answered(intel):
    r = analyze("https://accounts.google.com/", intel=intel)
    assert r.classification == "low_risk"
    assert {c.id: c.status for c in r.checks}["threat_intel"] == "pass"


def test_no_feeds_means_unknown_not_safe(tmp_path):
    empty = IntelService(FeedStore(tmp_path, []))
    r = analyze("https://accounts.google.com/", intel=empty)
    assert r.classification == "suspicious"
    assert {c.id: c.status for c in r.checks}["threat_intel"] == "unavailable"


def test_demo_blocklist_works_but_does_not_count_as_coverage():
    store = FeedStore(FEEDS_DIR, [])
    store.load()
    svc = IntelService(store)
    assert analyze("https://malicious-test.example/login", intel=svc).classification == "malicious"
    clean = analyze("https://accounts.google.com/", intel=svc)
    assert clean.classification == "suspicious"  # demo file is not real coverage