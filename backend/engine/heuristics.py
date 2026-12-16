"""Rule-based URL checks. Each check returns a CheckResult."""

import json
import re
from functools import lru_cache
from pathlib import Path

from rapidfuzz import fuzz

from engine.config import (
    ENCODING_THRESHOLD,
    KEYWORDS,
    LONG_URL_THRESHOLD,
    MAX_SUBDOMAIN_LABELS,
    RISKY_TLDS,
    SHORTENERS,
    WEIGHTS,
)
from engine.models import CheckResult
from engine.normalise import NormalisedUrl

_BRANDS_PATH = Path(__file__).resolve().parent.parent / "data" / "brands.json"
_CONFUSABLES = str.maketrans({"0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "$": "s"})


@lru_cache(maxsize=1)
def load_brands() -> list[dict]:
    with _BRANDS_PATH.open(encoding="utf-8") as f:
        return json.load(f)["brands"]


def _skeleton(token: str) -> str:
    """Normalise look-alike characters (g00gle -> google, rn -> m)."""
    return token.translate(_CONFUSABLES).replace("rn", "m").replace("vv", "w")


def _ok(cid: str, title: str, detail: str) -> CheckResult:
    return CheckResult(id=cid, title=title, status="pass", detail=detail)


def _bad(cid: str, title: str, status: str, weight_key: str, detail: str) -> CheckResult:
    return CheckResult(
        id=cid, title=title, status=status, points=WEIGHTS[weight_key], detail=detail
    )


def check_scheme(u: NormalisedUrl) -> CheckResult:
    if u.scheme == "http":
        return _bad("scheme", "Connection security", "fail", "http",
                    "Uses plain HTTP, so traffic can be read or altered in transit.")
    if u.scheme_assumed:
        return _bad("scheme", "Connection security", "warn", "scheme_assumed",
                    "The QR code contained no http/https prefix; HTTPS was assumed.")
    return _ok("scheme", "Connection security",
               "Uses HTTPS. HTTPS encrypts traffic but does not prove a site is genuine.")


def check_brand(u: NormalisedUrl) -> tuple[CheckResult, bool]:
    """Returns (result, is_official_domain)."""
    title = "Brand impersonation"
    if u.is_ip:
        return _ok("brand", title, "Not applicable for IP-address links."), False

    brands = load_brands()
    for b in brands:
        if u.registered_domain in b["domains"]:
            return _ok("brand", title, f"Official {b['display']} domain."), True

    tokens = [t for t in re.split(r"[.\-_]", u.host) if t]
    skeletons = [_skeleton(t) for t in tokens]
    for b in brands:
        for name in b["names"]:
            if name in skeletons:
                return _bad(
                    "brand", title, "fail", "brand",
                    f"The domain uses the name '{b['display']}' but is not an official "
                    f"{b['display']} domain.",
                ), False

    label = _skeleton(u.registered_domain.split(".")[0])
    for b in brands:
        for name in b["names"]:
            if len(name) >= 5 and len(label) >= 5 and label != name \
                    and fuzz.ratio(label, name) >= 85:
                return _bad(
                    "brand", title, "fail", "brand",
                    f"The domain spelling is very close to '{b['display']}' "
                    "(possible look-alike).",
                ), False

    return _ok("brand", title, "No known-brand impersonation pattern found."), False


def check_credentials(u: NormalisedUrl) -> CheckResult:
    if u.has_credentials:
        return _bad("credentials", "Embedded credentials", "fail", "credentials",
                    "Contains text before an '@' that can disguise the real host name.")
    return _ok("credentials", "Embedded credentials", "No username/password section.")


def check_ip_host(u: NormalisedUrl) -> CheckResult:
    if u.is_ip:
        return _bad("ip_host", "IP-address host", "fail", "ip_host",
                    "Uses a raw IP address instead of a domain name.")
    return _ok("ip_host", "IP-address host", "Uses a domain name.")


def check_punycode(u: NormalisedUrl) -> CheckResult:
    if u.has_idn:
        return _bad("punycode", "International characters", "warn", "punycode",
                    "Domain uses international (IDN/punycode) characters, which can imitate known sites.")
    return _ok("punycode", "International characters", "Domain uses plain ASCII characters.")


def check_subdomains(u: NormalisedUrl) -> CheckResult:
    count = len(u.subdomain.split(".")) if u.subdomain else 0
    if count >= MAX_SUBDOMAIN_LABELS:
        return _bad("subdomains", "Subdomain depth", "warn", "subdomains",
                    f"{count} subdomain levels; long chains are often used to hide the real domain.")
    return _ok("subdomains", "Subdomain depth", "Normal number of subdomains.")


def check_tld(u: NormalisedUrl) -> CheckResult:
    last = u.suffix.split(".")[-1] if u.suffix else ""
    if last in RISKY_TLDS:
        return _bad("risky_tld", "Domain ending", "warn", "risky_tld",
                    f".{last} is frequently abused, though many legitimate sites use it.")
    return _ok("risky_tld", "Domain ending", "Domain ending is not on the high-abuse list.")


def check_keywords(u: NormalisedUrl, official: bool) -> CheckResult:
    title = "Sensitive keywords"
    if official:
        return _ok("keywords", title, "Skipped for a recognised official domain.")
    haystack = f"{u.host}{u.path}".lower()
    hits = sorted(k for k in KEYWORDS if k in haystack)
    if len(hits) >= 2:
        return _bad("keywords", title, "warn", "keywords",
                    f"Contains several sensitive words ({', '.join(hits[:4])}), common in phishing links.")
    return _ok("keywords", title, "No suspicious keyword combination.")


def check_shortener(u: NormalisedUrl) -> CheckResult:
    if u.registered_domain in SHORTENERS:
        return _bad("shortener", "URL shortener", "warn", "shortener",
                    "A shortened link hides its real destination.")
    return _ok("shortener", "URL shortener", "Not a known URL shortener.")


def check_length(u: NormalisedUrl) -> CheckResult:
    if len(u.normalised) > LONG_URL_THRESHOLD:
        return _bad("long_url", "URL length", "warn", "long_url",
                    f"Unusually long URL ({len(u.normalised)} characters).")
    return _ok("long_url", "URL length", "URL length is normal.")


def check_encoding(u: NormalisedUrl) -> CheckResult:
    count = len(re.findall(r"%[0-9a-fA-F]{2}", u.path + u.query))
    if count > ENCODING_THRESHOLD:
        return _bad("encoding", "URL encoding", "warn", "encoding",
                    f"Heavy percent-encoding ({count} sequences) can hide the real content.")
    return _ok("encoding", "URL encoding", "No suspicious encoding.")


def check_port(u: NormalisedUrl) -> CheckResult:
    if u.port is not None and u.port not in (80, 443):
        return _bad("port", "Port number", "warn", "port",
                    f"Uses a non-standard port ({u.port}).")
    return _ok("port", "Port number", "Standard port.")


def run_heuristics(u: NormalisedUrl) -> list[CheckResult]:
    brand_result, official = check_brand(u)
    return [
        check_scheme(u),
        brand_result,
        check_credentials(u),
        check_ip_host(u),
        check_punycode(u),
        check_subdomains(u),
        check_tld(u),
        check_keywords(u, official),
        check_shortener(u),
        check_length(u),
        check_encoding(u),
        check_port(u),
    ]