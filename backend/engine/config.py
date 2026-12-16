"""Tunable settings of the security engine (weights, thresholds, lists)."""

WEIGHTS: dict[str, int] = {
    "http": 15,
    "scheme_assumed": 5,
    "credentials": 30,
    "ip_host": 25,
    "punycode": 25,
    "subdomains": 10,
    "risky_tld": 10,
    "keywords": 10,
    "long_url": 5,
    "encoding": 10,
    "port": 5,
    "shortener": 15,
    "brand": 35,
    "tls_invalid": 20,
    "dns_failure": 20,
    "private_ip": 25,
    "intel_match": 100,
}

LOW_RISK_MAX_SCORE = 20  # score must be strictly below this for "low risk"
MAX_URL_LENGTH = 4096
LONG_URL_THRESHOLD = 200
MAX_SUBDOMAIN_LABELS = 3
ENCODING_THRESHOLD = 5

RISKY_TLDS = {
    "xyz", "top", "tk", "ml", "ga", "cf", "gq", "icu", "buzz", "click",
    "cyou", "monster", "zip", "mov", "work", "support", "rest",
}

SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "rebrand.ly",
    "ow.ly", "buff.ly", "tiny.cc", "shorturl.at", "rb.gy", "s.id",
}

KEYWORDS = (
    "login", "signin", "verify", "secure", "account", "update", "confirm",
    "wallet", "bank", "upi", "payment", "password", "otp", "kyc", "refund", "reward",
)

DISCLAIMER = (
    "This is a risk assessment based on the signals available at scan time. "
    "It is not a guarantee that a website is safe or unsafe."
)