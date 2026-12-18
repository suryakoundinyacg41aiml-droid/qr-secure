import pytest

from engine import tls
from engine.analyzer import analyze

TARGETS = [
    "https://127.0.0.1/",
    "https://[::1]/",
    "https://169.254.169.254/latest/meta-data/",  # cloud metadata address
    "https://2130706433/",                        # decimal-encoded 127.0.0.1
    "https://0x7f000001/",                        # hex-encoded 127.0.0.1
    "https://localhost/",
    "https://localtest.me/",                      # public name that resolves to 127.0.0.1
]


@pytest.fixture(autouse=True)
def no_connections(monkeypatch):
    def boom(*args, **kwargs):
        raise AssertionError("QR Secure must never open a socket to a private target")

    monkeypatch.setattr(tls.socket, "create_connection", boom)


@pytest.mark.parametrize("url", TARGETS)
def test_private_targets_are_never_contacted(url):
    report = analyze(url, tls_enabled=True, require_intel_for_low_risk=False)
    tls_check = next(c for c in report.checks if c.id == "tls")
    assert tls_check.status in ("unavailable", "warn")
    assert report.classification == "suspicious"