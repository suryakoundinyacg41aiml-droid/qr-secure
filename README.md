# QR Secure

QR Secure is a web app that checks the link in a QR code for signs of phishing **before** you open it.

**Flow:** Scan → Analyse → Show result → You decide

- Live app: https://qr-secure-iota.vercel.app
- API health: https://qr-secure-api.onrender.com/api/v1/health

> QR Secure gives a risk assessment. It cannot guarantee that a website is safe or unsafe.

## Features

- Camera scan and image upload, decoded in the browser
- Three results: No threats found, Be careful, Unsafe (blocked)
- Link heuristics, TLS certificate check and threat feed lookup
- Warning for UPI payment codes; other non-website codes are shown, not run
- Scan history with an opt-out and clear option
- Rate limiting, request size limit and SSRF protection

## Architecture

```mermaid
flowchart LR
    U[User] --> F[React app on Vercel]
    F -->|decodes QR in the browser| F
    F -->|decoded link only| A[FastAPI on Render]
    A --> H[Heuristic checks]
    A --> T[TLS certificate check]
    A --> I[Threat feeds]
    A --> D[(SQLite history)]
    A -->|verdict| F
```

| Part | Technology |
|---|---|
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS v4, barcode-detector |
| Backend | FastAPI, Pydantic v2, httpx, tldextract, rapidfuzz, slowapi |
| Storage | SQLite |
| Tests | pytest |
| Hosting | Vercel (frontend), Render (backend) |

## How a link is classified

| Result | Rule | Can the user open it? |
|---|---|---|
| Unsafe (blocked) | A threat list confirms the link | No |
| No threats found | Score below 20, no failed check, and a threat source answered | Yes |
| Be careful | Everything else | Only after ticking a warning |

Checks: HTTP scheme, brand impersonation, credentials in the URL, IP address host, punycode, subdomain depth, risky domain ending, sensitive keywords, URL shortener, long URL, encoding, port, TLS certificate and threat feeds.

## Run locally

You need Python 3.12 and Node.js 20.19+ or 22.12+.

Backend:

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

## Configuration

| Variable | Where | Purpose |
|---|---|---|
| `QRS_ENABLE_TLS_CHECK` | Backend | Turns on the certificate check |
| `QRS_REQUIRE_INTEL_FOR_LOW_RISK` | Backend | No green result unless a threat source answered |
| `QRS_CORS_ORIGINS` | Backend | JSON list of allowed frontend addresses |
| `VITE_API_BASE_URL` | Frontend | Backend address, without a trailing slash |

## API

Base path: `/api/v1`. The full schema is in `docs/openapi.json`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Service status |
| POST | `/analyze` | Analyse a link |
| GET | `/history` | List this device's scans |
| GET | `/history/{id}` | One scan |
| DELETE | `/history` | Clear this device's scans |
| GET | `/intel/status` | Threat feed status |

History requests use the `X-Device-Id` header.

```bash
curl -X POST https://qr-secure-api.onrender.com/api/v1/analyze \
  -H "Content-Type: application/json" \
  -d '{"url":"https://malicious-test.example/login","source":"upload","save_history":false}'
```

`malicious-test.example` is a safe demo entry that shows the blocked result.

## Security and privacy

- QR images and camera frames stay on your device. Only the decoded link is sent.
- Decoding never opens a link.
- The TLS check sends no HTTP request and never connects to private addresses. Redirects are not followed.
- History stores a redacted URL with an anonymous device ID, for 30 days, up to 200 entries.
- Analysis is limited to 30 requests per minute and request bodies to 16 KB.
- Hosting server logs record IP addresses.
- The browser may download the QR decoder file from jsDelivr.

## Testing and results

```bash
cd backend
pytest -q
python eval/evaluate.py
```

52 tests pass.

Heuristics only (no threat feeds, TLS or network), 685 URLs:

| Metric | Value |
|---|---|
| Precision | 97.9% |
| Recall | 60.1% |
| False-positive rate | 1.1% |
| F1 | 74.5% |
| Accuracy | 80.9% |

Read these with care:

- Nine legitimate brand domains were added after an earlier run flagged them. The false-positive rate fell from 3.5% to 1.1% on the same data, so it is tuned to this dataset.
- On the OpenPhish sample, the rules alone flagged 73 of 200 links (36.5%).
- The synthetic and shortener samples only show that the rules work as written.
- QR decoding was tested on generated images, not real cameras. See `docs/results/decode_results.md`.

## Limitations

- Threat feeds only catch links that are already listed.
- Phishing pages on shared hosting such as `pages.dev` or `workers.dev` are often missed by the rules.
- The brand list is limited.
- A valid TLS certificate does not prove a site is safe.
- A web app cannot intercept links opened by other camera apps.
- On free hosting the backend sleeps when idle, and history is lost on restart.

## Future work

Redirect following, sharing from other scanner apps, a machine learning classifier and a native Android app.

## AI assistance

AI tools were used to help plan, write and debug parts of this project.

## Author

Surya Koundinya C, batch G41-AIML