from starlette.requests import Request

from app.limiter import client_ip


def make_request(headers):
    raw = [(key.encode(), value.encode()) for key, value in headers.items()]
    scope = {"type": "http", "headers": raw, "client": ("10.0.0.1", 1234)}
    return Request(scope)


def test_uses_cloudflare_header_on_render(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    request = make_request(
        {"cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1"}
    )
    assert client_ip(request) == "203.0.113.7"


def test_ignores_cloudflare_header_elsewhere(monkeypatch):
    monkeypatch.delenv("RENDER", raising=False)
    request = make_request({"cf-connecting-ip": "203.0.113.7"})
    assert client_ip(request) == "10.0.0.1"


def test_ignores_invalid_address(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    request = make_request({"cf-connecting-ip": "not-an-ip"})
    assert client_ip(request) == "10.0.0.1"