# Heuristic-only evaluation (no threat feeds, no TLS, no network)

Samples evaluated: 685 (skipped as invalid: 0)

| Metric | Value |
|---|---|
| Precision | 97.9% |
| Recall | 60.1% |
| False-positive rate | 1.1% |
| F1 | 74.5% |
| Accuracy | 80.9% |

| Confusion | Predicted flagged | Predicted low risk |
|---|---|---|
| Actually should flag | TP = 191 | FN = 127 |
| Actually legitimate | FP = 4 | TN = 363 |

## Per category (correct / total)

| Category | Correct | Total | Rate |
|---|---|---|---|
| legit | 67 | 67 | 100.0% |
| legit_tranco | 296 | 300 | 98.7% |
| openphish_sample | 73 | 200 | 36.5% |
| shortener | 15 | 15 | 100.0% |
| synthetic_credentials | 15 | 15 | 100.0% |
| synthetic_ip | 15 | 15 | 100.0% |
| synthetic_lookalike | 63 | 63 | 100.0% |
| synthetic_punycode | 10 | 10 | 100.0% |

## Analysis time (per link, engine only)

mean 0.08 ms · p50 0.05 ms · p95 0.06 ms · max 20.51 ms

## Signals raised

| Signal | On should-flag links | On legitimate links |
|---|---|---|
| brand | 84 | 1 |
| credentials | 15 | 0 |
| ip_host | 15 | 0 |
| keywords | 64 | 1 |
| long_url | 1 | 0 |
| punycode | 10 | 0 |
| risky_tld | 35 | 0 |
| scheme | 85 | 0 |
| shortener | 15 | 3 |
| subdomains | 4 | 0 |

## False alarms (first 15)
- https://goo.gl/
- https://bit.ly/
- https://github.io/
- https://t.co/

## Missed (first 15)
- https://bluewinggallery.com/tpy/google.html
- https://serverluar.com/tyw09
- https://rulmero-zavlori-kavdari.pages.dev/
- https://yjuyz.biz/newref/4MBTk9
- https://kavluko-zavmari-ruldori.pages.dev/
- https://survey-question2td.swedencentral.cloudapp.azure.com/ch/ch_css_mkit/
- https://tracking.swisspost.v6.rocks/
- https://sp29ct-fenun-biz-ravti-kelro.pages.dev/
- https://kie3ei-16.lulitagood544305gw10tr7g.workers.dev/
- https://sjpwmqnaeq-20032241-mzghtu9-awbmci94x3.pages.dev/
- https://sp29ct-korak-biz-nemvi-tulro.pages.dev/
- https://termination-omniverse-0e0c.60390626.workers.dev/Credential_Authenticity_Assessment/
- https://2636035-y82kxzkev-bbwqgpdl-flgchjpj.pages.dev/
- https://8clcyrsl0-c4ebssd2uc-1h6pjy0yqm-xaihpjq.pages.dev/
- https://post-ch.v6.rocks/