import pytest

from engine.analyzer import analyze
from engine.normalise import normalise_url


def statuses(report):
    return {c.id: c.status for c in report.checks}


def test_normalise_strips_default_port_and_fragment():
    u = normalise_url("https://Example.COM:443/a?b=1#frag")
    assert u.normalised == "https://example.com/a?b=1"
    assert u.registered_domain == "example.com"


def test_scheme_assumed():
    u = normalise_url("example.com/path")
    assert u.scheme_assumed and u.scheme == "https"


@pytest.mark.parametrize(
    "bad", ["javascript:alert(1)", "ftp://example.com", "https://exa mple.com", "", "http://"]
)
def test_unusable_input_rejected(bad):
    with pytest.raises(ValueError):
        normalise_url(bad)


def test_decimal_ip_detected():
    assert normalise_url("http://2130706433/").is_ip


def test_official_domain_low_risk_when_intel_not_required():
    r = analyze("https://accounts.google.com/login", require_intel_for_low_risk=False)
    assert statuses(r)["brand"] == "pass"
    assert r.classification == "low_risk"


def test_unknown_is_never_low_risk_without_intel():
    r = analyze("https://accounts.google.com/", require_intel_for_low_risk=True)
    assert r.classification == "suspicious"
    assert statuses(r)["threat_intel"] == "unavailable"


@pytest.mark.parametrize(
    "url", ["https://paypa1-secure.com/login", "https://g00gle.com/"]
)
def test_lookalike_brand_flagged(url):
    r = analyze(url, require_intel_for_low_risk=False)
    assert statuses(r)["brand"] == "fail"
    assert r.classification == "suspicious"


def test_embedded_credentials_flagged():
    r = analyze("https://google.com@evil.xyz/", require_intel_for_low_risk=False)
    assert statuses(r)["credentials"] == "fail"


def test_ip_and_http_flagged():
    r = analyze("http://192.168.1.10/login", require_intel_for_low_risk=False)
    s = statuses(r)
    assert s["ip_host"] == "fail" and s["scheme"] == "fail"


def test_punycode_and_shortener_warn():
    assert statuses(analyze("https://xn--pple-43d.com/"))["punycode"] == "warn"
    assert statuses(analyze("https://bit.ly/abc"))["shortener"] == "warn"


def test_malicious_cannot_be_proceeded_flag_default_true_for_non_malicious():
    assert analyze("https://example.com/").allow_proceed is True