import socket

import pytest

from engine import tls
from engine.normalise import normalise_url


@pytest.mark.parametrize("addr,expected", [
    ("127.0.0.1", False), ("10.1.2.3", False), ("169.254.169.254", False),
    ("::1", False), ("::ffff:127.0.0.1", False), ("8.8.8.8", True),
    ("2001:4860:4860::8888", True),
])
def test_is_public(addr, expected):
    assert tls._is_public(addr) is expected


def test_http_and_ip_hosts_are_not_checked():
    assert tls.check_tls(normalise_url("http://example.com/")).status == "unavailable"
    assert tls.check_tls(normalise_url("https://93.184.216.34/")).status == "unavailable"


def test_private_resolution_is_never_contacted(monkeypatch):
    monkeypatch.setattr(tls, "_resolve", lambda host, port: ["10.0.0.5"])

    def boom(*a, **k):
        raise AssertionError("must not connect to a private address")

    monkeypatch.setattr(tls.socket, "create_connection", boom)
    r = tls.check_tls(normalise_url("https://internal.example/"))
    assert r.status == "warn" and r.points > 0


def test_dns_failure_is_a_warning(monkeypatch):
    def fail(host, port):
        raise socket.gaierror("no such host")

    monkeypatch.setattr(tls, "_resolve", fail)
    assert tls.check_tls(normalise_url("https://nonexistent.example/")).status == "warn"