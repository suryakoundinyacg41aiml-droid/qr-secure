# Heuristic-only evaluation (no threat feeds, no TLS, no network)

Samples evaluated: 685 (skipped as invalid: 0)

| Metric | Value |
|---|---|
| Precision | 94.9% |
| Recall | 76.1% |
| False-positive rate | 3.5% |
| F1 | 84.5% |
| Accuracy | 87.0% |

| Confusion | Predicted flagged | Predicted low risk |
|---|---|---|
| Actually should flag | TP = 242 | FN = 76 |
| Actually legitimate | FP = 13 | TN = 354 |

## Per category (correct / total)

| Category | Correct | Total | Rate |
|---|---|---|---|
| legit | 67 | 67 | 100.0% |
| legit_tranco | 287 | 300 | 95.7% |
| openphish_sample | 124 | 200 | 62.0% |
| shortener | 15 | 15 | 100.0% |
| synthetic_credentials | 15 | 15 | 100.0% |
| synthetic_ip | 15 | 15 | 100.0% |
| synthetic_lookalike | 63 | 63 | 100.0% |
| synthetic_punycode | 10 | 10 | 100.0% |

## Analysis time (per link, engine only)

mean 0.1 ms · p50 0.06 ms · p95 0.12 ms · max 22.22 ms

## Signals raised

| Signal | On should-flag links | On legitimate links |
|---|---|---|
| brand | 88 | 10 |
| credentials | 15 | 0 |
| ip_host | 15 | 0 |
| keywords | 63 | 1 |
| punycode | 10 | 0 |
| risky_tld | 36 | 0 |
| scheme | 136 | 0 |
| shortener | 15 | 3 |
| subdomains | 3 | 0 |

## False alarms (first 15)
- https://cloud.microsoft/
- https://apple-dns.net/
- https://goo.gl/
- https://cdninstagram.com/
- https://bit.ly/
- https://amazon.dev/
- https://github.io/
- https://static.microsoft/
- https://amazon-adsystem.com/
- https://google-analytics.com/
- https://adtrafficquality.google/
- https://t.co/
- https://cdn-apple.com/

## Missed (first 15)
- https://dlcksqxcw-8l7g9del-nbg3hxpz-ri69ibbj.pages.dev/
- https://learn-chrome-meta-x.pages.dev/
- https://sharemyhtml.com/p/4BhZmxmLXE?email=falixz@87804e857ed58368bf88100264024a2040d0.com
- https://9blvmz0qk710344-00g2awf7q715h5t-22ta75l09zao3k-06213667854.pages.dev/send_appeal_request
- https://www.joyfulkids.org.uk/ppppppueueuoueoiiuoeuoioui.html
- https://orbitdreamer.mobiletierphysiotherapie-lualhati.de/
- https://www.pemenangshopee8.blogspot.com/
- https://w398rmj3-8830101931-g62oscrf-frw52ijs.pages.dev/
- https://taupe-stardust-fc7d80.netlify.app/
- https://1stsaviourfinance.uk/feder.php
- https://support-wallet-ledger-live-logincdn.vercel.app/
- https://bncs.co.mz/Adobe_R.html
- https://sns-card.com/@p7601c998
- https://crowdergulf.399202.com/67ea5wb0AxNzRkYTZmMwAQAKYozreYuPqM1HuI8wne95484mMwAQAKYozreYuPqM1ZmMwAQAKYozra
- https://cersop.click/