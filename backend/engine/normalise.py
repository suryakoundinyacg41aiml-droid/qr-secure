"""Secure URL parsing and normalisation. Never makes a network request."""

import ipaddress
import re
from dataclasses import dataclass
from urllib.parse import urlsplit

import tldextract

from engine.config import MAX_URL_LENGTH

# Use the bundled public-suffix snapshot only (no network access).
_extractor = tldextract.TLDExtract(suffix_list_urls=())

_SCHEME_RE = re.compile(r"^[a-z][a-z0-9+.\-]*://", re.IGNORECASE)
_BLOCKED_PREFIX_RE = re.compile(
    r"^(javascript|data|vbscript|file|mailto|tel|sms|smsto|upi|wifi|intent):",
    re.IGNORECASE,
)
_HOST_RE = re.compile(
    r"^[a-z0-9]([a-z0-9\-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9\-]*[a-z0-9])?)*$"
)
_OBFUSCATED_IP_RE = re.compile(
    r"^(0x[0-9a-f]+|\d+)(\.(0x[0-9a-f]+|\d+)){0,3}$", re.IGNORECASE
)


@dataclass(frozen=True)
class NormalisedUrl:
    original: str
    normalised: str
    scheme: str
    host: str
    port: int | None
    path: str
    query: str
    has_credentials: bool
    is_ip: bool
    has_idn: bool
    scheme_assumed: bool
    subdomain: str
    registered_domain: str
    suffix: str

    @property
    def is_https(self) -> bool:
        return self.scheme == "https"


def normalise_url(raw: str) -> NormalisedUrl:
    """Validate and normalise a decoded QR string. Raises ValueError if unusable."""
    text = raw.strip()
    if not text:
        raise ValueError("The QR content is empty.")
    if len(text) > MAX_URL_LENGTH:
        raise ValueError("The URL is too long to analyse.")
    if re.search(r"[\s\x00-\x1f\x7f]", text):
        raise ValueError("The URL contains spaces or control characters.")

    scheme_assumed = False
    if not _SCHEME_RE.match(text):
        if _BLOCKED_PREFIX_RE.match(text):
            raise ValueError("Only http and https links can be analysed.")
        text = "https://" + text.lstrip("/")
        scheme_assumed = True

    try:
        parts = urlsplit(text)
        port = parts.port
    except ValueError as exc:
        raise ValueError("The URL is malformed.") from exc

    scheme = parts.scheme.lower()
    if scheme not in ("http", "https"):
        raise ValueError("Only http and https links can be analysed.")

    host_unicode = (parts.hostname or "").rstrip(".")
    if not host_unicode:
        raise ValueError("The URL has no host name.")

    host = host_unicode
    is_ip = False
    has_idn = False
    try:
        ipaddress.ip_address(host_unicode)
        is_ip = True
    except ValueError:
        try:
            host = host_unicode.encode("idna").decode("ascii")
        except UnicodeError as exc:
            raise ValueError("The host name is invalid.") from exc
        labels = host.split(".")
        has_idn = host != host_unicode or any(l.startswith("xn--") for l in labels)
        if _OBFUSCATED_IP_RE.match(host):
            is_ip = True  # e.g. http://2130706433/ (decimal-encoded IP)
        elif (
            not _HOST_RE.match(host)
            or len(host) > 253
            or any(len(l) > 63 for l in labels)
        ):
            raise ValueError("The host name contains invalid characters.")

    if is_ip:
        subdomain, registered, suffix = "", host, ""
    else:
        ext = _extractor(host)
        suffix = ext.suffix
        registered = f"{ext.domain}.{ext.suffix}" if ext.suffix else host
        subdomain = ext.subdomain

    has_credentials = "@" in parts.netloc
    userinfo = f"{parts.netloc.rpartition('@')[0]}@" if has_credentials else ""
    default_port = 443 if scheme == "https" else 80
    port_part = f":{port}" if port and port != default_port else ""
    host_part = f"[{host}]" if ":" in host else host
    path = parts.path or "/"
    query = f"?{parts.query}" if parts.query else ""
    normalised = f"{scheme}://{userinfo}{host_part}{port_part}{path}{query}"

    return NormalisedUrl(
        original=raw,
        normalised=normalised,
        scheme=scheme,
        host=host,
        port=port,
        path=path,
        query=query,
        has_credentials=has_credentials,
        is_ip=is_ip,
        has_idn=has_idn,
        scheme_assumed=scheme_assumed,
        subdomain=subdomain,
        registered_domain=registered,
        suffix=suffix,
    )