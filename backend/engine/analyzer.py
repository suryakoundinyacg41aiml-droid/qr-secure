import time
import uuid
from datetime import datetime, timezone

from engine.classify import classify
from engine.config import DISCLAIMER
from engine.heuristics import run_heuristics
from engine.models import AnalysisReport, CheckResult, UrlInfo
from engine.normalise import normalise_url
from engine.scoring import compute_score


def _placeholder_checks() -> list[CheckResult]:
    # Replaced by real checks in Week 3.
    return [
        CheckResult(id="tls", title="TLS certificate", status="unavailable",
                    detail="Certificate validation is not enabled yet."),
        CheckResult(id="threat_intel", title="Threat intelligence", status="unavailable",
                    detail="Known-threat feeds are not connected yet, so this link could not "
                           "be checked against known malicious sites."),
    ]


def _messages(classification: str, checks: list[CheckResult]) -> tuple[str, str]:
    if classification == "malicious":
        return ("This destination is listed as dangerous by threat intelligence.",
                "Do not open this link. Close this page and do not enter any information.")
    if classification == "low_risk":
        return ("No known threats or strong warning signs were found. This is not a guarantee of safety.",
                "Continue only if you trust where this QR code came from. Never enter passwords "
                "or UPI PINs unless you are sure the site is genuine.")
    flagged = [c for c in checks if c.status in ("warn", "fail")]
    if flagged:
        names = ", ".join(c.title.lower() for c in flagged[:3])
        summary = f"Warning signs were found ({names}). Treat this destination as unverified."
    else:
        summary = ("No warning signs were found in the link itself, but it could not be verified "
                   "against threat intelligence, so it is not marked low risk.")
    return (summary,
            "Avoid opening this link unless you can confirm it through another trusted channel, "
            "such as the organisation's official website or app.")


def analyze(raw_url: str, *, require_intel_for_low_risk: bool = True) -> AnalysisReport:
    """Analyse a decoded QR URL. Raises ValueError for unusable input."""
    started = time.perf_counter()
    url = normalise_url(raw_url)

    checks = run_heuristics(url) + _placeholder_checks()
    score = compute_score(checks)
    classification = classify(
        score, checks, intel_malicious=False, require_intel=require_intel_for_low_risk
    )
    summary, recommendation = _messages(classification, checks)

    return AnalysisReport(
        scan_id=uuid.uuid4().hex,
        classification=classification,
        score=score,
        summary=summary,
        recommendation=recommendation,
        allow_proceed=classification != "malicious",
        url=UrlInfo(
            original=url.original,
            normalised=url.normalised,
            scheme=url.scheme,
            host=url.host,
            registered_domain=url.registered_domain,
            port=url.port,
            path=url.path,
            is_https=url.is_https,
        ),
        checks=checks,
        disclaimer=DISCLAIMER,
        analysed_at=datetime.now(timezone.utc),
        duration_ms=int((time.perf_counter() - started) * 1000),
    )