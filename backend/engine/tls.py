"""TLS certificate check.

Sends no HTTP request: it only performs a TLS handshake, and only after DNS resolves
to public addresses (SSRF / DNS-rebinding protection). The connection is made to the
resolved IP, with the host name used for SNI and certificate verification.
"""

import ipaddress
import socket
import ssl
import time

import certifi

from engine.config import WEIGHTS
from engine.models import CheckResult
from engine.normalise import NormalisedUrl

TITLE = "TLS certificate"


def _result(status: str, detail: str, weight_key: str | None = None) -> CheckResult:
    points = WEIGHTS[weight_key] if weight_key else 0
    return CheckResult(id="tls", title=TITLE, status=status, points=points, detail=detail)


def _resolve(host: str, port: int) -> list[str]:
    infos = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    return list(dict.fromkeys(info[4][0] for info in infos))


def _is_public(addr: str) -> bool:
    try:
        ip = ipaddress.ip_address(addr.split("%")[0])
    except ValueError:
        return False
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return ip.is_global and not ip.is_multicast


def _describe(cert: dict, version: str | None) -> CheckResult:
    days = None
    try:
        days = int((ssl.cert_time_to_seconds(cert["notAfter"]) - time.time()) // 86400)
    except (KeyError, ValueError):
        pass
    issuer = "an unknown issuer"
    try:
        issuer = dict(rdn[0] for rdn in cert.get("issuer", ())).get("organizationName", issuer)
    except (TypeError, ValueError):
        pass
    expiry = f"; expires in {days} days" if days is not None else ""
    return _result(
        "pass",
        f"Valid certificate issued by {issuer} ({version or 'TLS'}){expiry}. "
        "A valid certificate does not prove the site is legitimate.",
    )


def check_tls(u: NormalisedUrl, timeout: float = 4.0) -> CheckResult:
    if u.scheme != "https":
        return _result("unavailable", "Not applicable: the link does not use HTTPS.")
    if u.is_ip:
        return _result("unavailable", "Skipped for IP-address links.")
    if u.port not in (None, 443):
        return _result("unavailable", "Only the standard HTTPS port (443) is checked.")

    try:
        addrs = _resolve(u.host, 443)
    except socket.gaierror:
        return _result("warn", "This domain name does not resolve to any address.", "dns_failure")
    except (UnicodeError, OSError):
        return _result("unavailable", "The domain name could not be resolved right now.")

    if not addrs:
        return _result("warn", "This domain name does not resolve to any address.", "dns_failure")
    if not all(_is_public(a) for a in addrs):
        return _result(
            "warn",
            "This domain points to a private or internal address. QR Secure did not connect to it.",
            "private_ip",
        )

    ctx = ssl.create_default_context(cafile=certifi.where())
    ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    for ip in addrs[:2]:
        try:
            with socket.create_connection((ip, 443), timeout=timeout) as sock:
                with ctx.wrap_socket(sock, server_hostname=u.host) as tls:
                    return _describe(tls.getpeercert(), tls.version())
        except ssl.SSLCertVerificationError as exc:
            return _result(
                "fail",
                f"The certificate could not be verified: {exc.verify_message}.",
                "tls_invalid",
            )
        except (ssl.SSLError, OSError):
            continue
    return _result("unavailable", "A TLS handshake could not be completed (timeout or refused).")