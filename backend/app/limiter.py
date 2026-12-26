import ipaddress
import os

from slowapi import Limiter
from slowapi.util import get_remote_address
from starlette.requests import Request


def client_ip(request: Request) -> str:
    """Return the address used to count requests for rate limiting.

    On Render, Cloudflare sets CF-Connecting-IP to the real visitor address.
    X-Forwarded-For is not used there because a client can fake it.
    """
    if os.environ.get("RENDER") == "true":
        value = request.headers.get("cf-connecting-ip", "").strip()
        try:
            return str(ipaddress.ip_address(value))
        except ValueError:
            pass
    return get_remote_address(request)


limiter = Limiter(key_func=client_ip)