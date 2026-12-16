"""Optional Google Safe Browsing v4 Lookup API (non-commercial use only).

Privacy: the full URL is sent to Google. Only used when an API key is configured.
"""

import httpx

from engine.models import IntelFinding

SB_URL = "https://safebrowsing.googleapis.com/v4/threatMatches:find"
THREAT_LABELS = {
    "MALWARE": "Malware",
    "SOCIAL_ENGINEERING": "Phishing / social engineering",
    "UNWANTED_SOFTWARE": "Unwanted software",
    "POTENTIALLY_HARMFUL_APPLICATION": "Potentially harmful application",
}


class IntelError(Exception):
    pass


def lookup(url: str, api_key: str, timeout: float = 3.0) -> list[IntelFinding]:
    body = {
        "client": {"clientId": "qr-secure-academic", "clientVersion": "0.3"},
        "threatInfo": {
            "threatTypes": list(THREAT_LABELS),
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}],
        },
    }
    try:
        resp = httpx.post(SB_URL, params={"key": api_key}, json=body, timeout=timeout)
    except httpx.HTTPError:
        raise IntelError("request failed") from None  # avoid leaking the key in messages
    if resp.status_code != 200:
        raise IntelError(f"HTTP {resp.status_code}")
    try:
        matches = resp.json().get("matches", [])
    except ValueError:
        raise IntelError("invalid response") from None
    return [
        IntelFinding(
            source="Google Safe Browsing",
            category=THREAT_LABELS.get(m.get("threatType", ""), "Unsafe site"),
            detail="Listed on a Google Safe Browsing threat list.",
        )
        for m in matches
    ]