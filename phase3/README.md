# Phase 3: Backend (Chat API)

Exposes the RAG pipeline (Phase 2) as an HTTP API. **Streamlit-ready:** call `POST /chat` from your Streamlit app (e.g. with `requests.post`). Returns **answer + one source URL** per response. Enforces factual FAQs only; refuses opinionated/portfolio questions with a polite message and educational link; no PII logged or stored.

## Prerequisites

- **Phase 1** data: `phase1/data/hdfc_schemes.json` (run `cd phase1 && npm run scrape` if needed).
- **Phase 2** built: `cd phase2 && npm run build`.
- **`.env`** at repo root with `GROQ_API_KEY` set.

## Setup

```bash
cd phase3
npm install
```

## Run

From **phase3** directory (or from repo root with correct paths):

```bash
npm start
```

Optional: set port via `PORT` (default 3000):

```bash
PORT=3001 npm start
```

Server runs at `http://localhost:3000` (or your `PORT`).

## API (for Streamlit / any client)

| Method | Path    | Description |
|--------|---------|-------------|
| GET    | `/health` | Health check. Returns `{ "status": "ok", "service": "rag-mf-phase3" }`. |
| POST   | `/chat`   | Send a question; get answer and source URL. |

### POST /chat

- **Request body:** `{ "question": "Expense ratio of HDFC Small Cap?" }`
- **Response (200):** `{ "success": true, "answer": "...", "source_url": "..." }`
- **Response (400):** Missing/invalid body → `{ "success": false, "error": "..." }`
- **Response (500):** Server error → `{ "success": false, "error": "..." }`

**Example (Streamlit / Python):**

```python
import requests

resp = requests.post(
    "http://localhost:3000/chat",
    json={"question": "What is the minimum SIP for HDFC Flexi Cap?"},
    timeout=30,
)
data = resp.json()
if data.get("success"):
    print(data["answer"])
    print("Source:", data["source_url"])
else:
    print("Error:", data.get("error"))
```

**Example (curl):**

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "Expense ratio of HDFC Small Cap?"}'
```

## Streamlit deployment

- Run this backend (Phase 3) on a port (e.g. 3000). In production, run behind a reverse proxy or on the same host as Streamlit.
- In your Streamlit app: use `requests.post(url + "/chat", json={"question": user_input})` where `url` is the Phase 3 base URL (e.g. `http://localhost:3000` or your deployed URL).
- Use `GET /health` to check that the backend is up before showing the chat UI.

## Constraints

- No PII is logged or stored; only generic request logs (e.g. method and path).
- Responses include "Last updated from sources" and a single citation link; factual only, no investment advice.
