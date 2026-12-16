from engine.models import CheckResult


def compute_score(checks: list[CheckResult]) -> int:
    """Sum of points from warning/failed checks, capped at 100."""
    return min(100, sum(c.points for c in checks if c.status in ("warn", "fail")))