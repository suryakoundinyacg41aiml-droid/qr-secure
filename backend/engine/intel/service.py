import re
from dataclasses import dataclass, field

from engine.config import WEIGHTS
from engine.intel import safebrowsing
from engine.intel.feeds import FeedStore
from engine.models import CheckResult, IntelFinding
from engine.normalise import NormalisedUrl


def _strip_userinfo(url: str) -> str:
    return re.sub(r"^(https?://)[^/@]*@", r"\1", url)


@dataclass
class IntelResult:
    findings: list[IntelFinding] = field(default_factory=list)
    sources_checked: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    @property
    def confirmed(self) -> bool:
        return bool(self.findings)

    def merge(self, other: "IntelResult") -> "IntelResult":
        return IntelResult(
            self.findings + other.findings,
            self.sources_checked + other.sources_checked,
            self.errors + other.errors,
        )

    def to_check(self) -> CheckResult:
        title = "Threat intelligence"
        extra = f" ({'; '.join(self.errors)})" if self.errors else ""
        if self.findings:
            names = ", ".join(sorted({f"{f.source} ({f.category})" for f in self.findings}))
            return CheckResult(id="threat_intel", title=title, status="fail",
                               points=WEIGHTS["intel_match"],
                               detail=f"Listed as dangerous by {names}.")
        if self.sources_checked:
            return CheckResult(
                id="threat_intel", title=title, status="pass",
                detail=f"Not found in: {', '.join(self.sources_checked)}. New threats may not be "
                       f"listed yet, so this is not proof of safety.{extra}")
        return CheckResult(
            id="threat_intel", title=title, status="unavailable",
            detail="No threat-intelligence source was available, so known-malicious status "
                   f"could not be checked.{extra}")


class IntelService:
    def __init__(self, store: FeedStore, safe_browsing_key: str = "", sb_timeout: float = 3.0):
        self.store = store
        self.safe_browsing_key = safe_browsing_key
        self.sb_timeout = sb_timeout

    @property
    def has_remote(self) -> bool:
        return bool(self.safe_browsing_key)

    def check_local(self, u: NormalisedUrl) -> IntelResult:
        res = IntelResult(sources_checked=[self.store.label(n) for n in self.store.coverage_sources()])
        m = self.store.lookup(u.normalised)
        if m:
            what = "this exact link" if m.kind == "exact" else "this page (with different parameters)"
            label = self.store.label(m.source)
            res.findings.append(IntelFinding(
                source=label, category=m.category, detail=f"The {label} list contains {what}."))
        return res

    def check_remote(self, u: NormalisedUrl) -> IntelResult:
        res = IntelResult()
        try:
            res.findings.extend(
                safebrowsing.lookup(_strip_userinfo(u.normalised), self.safe_browsing_key, self.sb_timeout))
            res.sources_checked.append("Google Safe Browsing")
        except safebrowsing.IntelError as exc:
            res.errors.append(f"Google Safe Browsing unavailable: {exc}")
        return res