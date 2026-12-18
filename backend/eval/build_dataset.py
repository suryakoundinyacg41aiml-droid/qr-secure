"""Build testdata/dataset.csv (url, expected_flagged, category).

Nothing in this script (or the evaluation) ever fetches or opens these URLs.
expected_flagged = 1 means the system SHOULD NOT call the link low risk.
"""
import csv
import json
import random
import string
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # backend/
TESTDATA = ROOT.parent / "testdata"
FEED = ROOT / "data" / "feeds" / "openphish.txt"
LEGIT = Path(__file__).resolve().parent / "legit_urls.txt"
TRANCO = TESTDATA / "tranco_top.csv"
BRANDS = json.loads((ROOT / "data" / "brands.json").read_text(encoding="utf-8"))["brands"]

random.seed(42)
LEET = str.maketrans({"o": "0", "l": "1", "e": "3", "a": "4"})
TLDS = ["xyz", "top", "click", "online", "site", "net", "com"]


def rows_lookalike() -> list[tuple[str, str]]:
    out = []
    for b in BRANDS:
        name, official = b["names"][0], b["domains"][0]
        patterns = [
            f"https://{name}-secure-login.{random.choice(TLDS)}/verify",
            f"https://secure-{name}.{random.choice(TLDS)}/account/update",
            f"https://{official}.account-verify.{random.choice(TLDS)}/login",
            f"https://{name.translate(LEET)}.com/signin",
            f"https://login.{name}.verify-user.{random.choice(TLDS)}/",
            f"http://{name}-support.{random.choice(TLDS)}/kyc",
        ]
        out += [(u, "synthetic_lookalike") for u in random.sample(patterns, 3)]
    return out


def rows_structural() -> list[tuple[str, str]]:
    out = []
    for b in random.sample(BRANDS, 15):
        name, official = b["names"][0], b["domains"][0]
        out.append((f"http://203.0.113.{random.randint(1, 250)}/{name}/login", "synthetic_ip"))  # TEST-NET-3
        out.append((f"https://{official}@secure-update.{random.choice(TLDS)}/", "synthetic_credentials"))
    for b in random.sample(BRANDS, 10):
        out.append((f"https://xn--{b['names'][0]}-9ua.com/", "synthetic_punycode"))
    for host in ["bit.ly", "tinyurl.com", "is.gd", "cutt.ly", "rb.gy"]:
        for _ in range(3):
            code = "".join(random.choices(string.ascii_letters + string.digits, k=7))
            out.append((f"https://{host}/{code}", "shortener"))
    return out


def main() -> None:
    TESTDATA.mkdir(exist_ok=True)
    rows: list[tuple[str, int, str]] = []

    legit = [u.strip() for u in LEGIT.read_text(encoding="utf-8").splitlines() if u.strip()]
    rows += [(u, 0, "legit") for u in legit]

    if TRANCO.exists():
        for line in TRANCO.read_text(encoding="utf-8").splitlines():
            parts = line.split(",")
            if len(parts) == 2:
                rows.append((f"https://{parts[1].strip()}/", 0, "legit_tranco"))

    for url, cat in rows_lookalike() + rows_structural():
        rows.append((url, 1, cat))

    if FEED.exists():
        feed = [l.split()[0] for l in FEED.read_text(encoding="utf-8", errors="ignore").splitlines()
                if l.startswith("http")]
        sample = random.sample(feed, min(200, len(feed)))
        rows += [(u, 1, "openphish_sample") for u in sample]
    else:
        print("WARNING: openphish.txt not found; no real phishing sample included.")

    out = TESTDATA / "dataset.csv"
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["url", "expected_flagged", "category"])
        w.writerows(rows)
    print(f"Wrote {len(rows)} rows to {out}")


if __name__ == "__main__":
    main()