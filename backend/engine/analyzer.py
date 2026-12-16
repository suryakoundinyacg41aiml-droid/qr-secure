import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

from engine.classify import classify
from engine.config import DISCLAIMER
from engine.heuristics import run_heuristics
from engine.intel.service import IntelResult, IntelService
from engine.models import AnalysisReport, CheckResult, IntelFinding, UrlInfo
from engine.normalise import NormalisedUrl, normalise_url
from engine.scoring import compute_score
from engine.tls import check_tls


def _tls_placeholder(detail: str) -> CheckResult:
    return CheckResult(id="tls", title="TLS certificate", status="unavailable", detail=detail)


def _run_network_checks(
    url: NormalisedUrl, intel: IntelService | None, tls_enabled: bool
) -> tuple[CheckResult, IntelResult]:
    tls_result = _tls_placeholder("Certificate checking is disabled on this server.")
    remote = IntelResult()
    run_remote = intel is not None and intel.has_remote
    if not tls_enabled and not run_remote:
        return tls_result, remote
    with ThreadPoolExecutor(max_workers=2) as pool:
        tls_f = pool.submit(check_tls, url) if tls_enabled else None
        remote_f = pool.submit(intel.check_remote, url) if run_remote else None  # type: ignore[union-attr]
        if tls_f is not None:
            try:
                tls_result = tls_f.result()
            except Exception:
                tls_result = _tls_placeholder("The certificate check could not be completed.")
        if remote_f is not None:
            try:
                remote = remote_f.result()
            except Exception:
                remote.errors.append("Remote threat lookup failed")
    return tls_result, remote


def _messages(classification: str, checks: list[CheckResult],
              findings: list[IntelFinding]) -> tuple[str, str]:
    if classification == "malicious":
        names = ", ".join(sorted({f"{f.source} ({f.category})" for f in findings})) or "threat intelligence"
        return (f"This destination is listed as dangerous by {names}.",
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


def analyze(
    raw_url: str,
    *,
    require_intel_for_low_risk: bool = True,
    intel: IntelService | None = None,
    tls_enabled: bool = False,
) -> AnalysisReport:
    """Analyse a decoded QR URL. Raises ValueError for unusable input."""
    started = time.perf_counter()
    url = normalise_url(raw_url)
    checks = run_heuristics(url)

    result = intel.check_local(url) if intel else IntelResult()
    if result.confirmed:
        # Known-dangerous: never contact the destination.
        tls_result = _tls_placeholder("Skipped: QR Secure does not contact destinations listed as dangerous.")
    else:
        tls_result, remote = _run_network_checks(url, intel, tls_enabled)
        result = result.merge(remote)

    checks.append(tls_result)
    checks.append(result.to_check())
    score = compute_score(checks)
    classification = classify(
        score, checks, intel_malicious=result.confirmed, require_intel=require_intel_for_low_risk
    )
    summary, recommendation = _messages(classification, checks, result.findings)

    return AnalysisReport(
        scan_id=uuid.uuid4().hex,
        classification=classification,
        score=score,
        summary=summary,
        recommendation=recommendation,
        allow_proceed=classification != "malicious",
        url=UrlInfo(
            original=url.original, normalised=url.normalised, scheme=url.scheme, host=url.host,
            registered_domain=url.registered_domain, port=url.port, path=url.path,
            is_https=url.is_https,
        ),
        checks=checks,
        intel=result.findings,
        disclaimer=DISCLAIMER,
        analysed_at=datetime.now(timezone.utc),
        duration_ms=int((time.perf_counter() - started) * 1000),
    )