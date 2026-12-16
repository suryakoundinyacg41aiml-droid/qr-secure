from engine.config import LOW_RISK_MAX_SCORE
from engine.models import CheckResult, Classification


def classify(
    score: int,
    checks: list[CheckResult],
    *,
    intel_malicious: bool = False,
    require_intel: bool = True,
) -> Classification:
    """Malicious only when threat intelligence confirms it. Unknown is never 'safe'."""
    if intel_malicious:
        return "malicious"
    has_fail = any(c.status == "fail" for c in checks)
    intel_answered = any(c.id == "threat_intel" and c.status == "pass" for c in checks)
    if score < LOW_RISK_MAX_SCORE and not has_fail and (intel_answered or not require_intel):
        return "low_risk"
    return "suspicious"