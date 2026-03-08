# Phase-wise Architecture: RAG Chatbot for HDFC Mutual Funds (Groww)

## Overview

This document describes the phase-wise architecture for a **FAQ assistant** that answers factual questions about selected HDFC Mutual Fund schemes on Groww. The assistant uses only **official public pages** as sources, returns **one source link per answer**, and provides **no investment advice**. Data is scraped from **multiple URLs** using **Playwright**; answer generation uses the **Groq API** as the LLM; the **Groq API key** is stored in a **`.env`** file (see §2.4). A **scheduler** runs daily at **10:00 PM IST** to refresh data and the rest of the pipeline.

**In-scope schemes (Phase 1):**

| Scheme Name |
|-------------|
| HDFC Small Cap Fund Direct Growth |
| HDFC Large and Mid Cap Fund Direct Growth |
| HDFC Flexi Cap Direct Plan Growth |
| HDFC Gold ETF Fund of Fund Direct Plan Growth |
| HDFC Silver ETF FoF Direct Growth |

**Target FAQ topics:** expense ratio, exit load, minimum SIP, lock-in (e.g. ELSS), riskometer, benchmark, and how to download statements.

---

## FAQ Assistant Behaviour (all phases)

- **Factual queries only.** Answers only factual questions, e.g.: “Expense ratio of [scheme]?”, “ELSS lock-in?”, “Minimum SIP?”, “Exit load?”, “Riskometer/benchmark?”, “How to download capital-gains statement?”. No investment advice.
- **One citation per answer.** Every answer shows one clear, clickable source link (Groww scheme page, CAMS, or official factsheet as appropriate).
- **Refusal of opinion/portfolio questions.** For questions like “Should I buy/sell?” or “Which scheme to invest in?”, respond with a polite, facts-only message and a relevant educational link (e.g. Groww mutual funds or AMFI investor education)—no recommendations.
- **Tiny UI (Phase 4).** When implemented: welcome line, three example questions, and a note: **“Facts-only. No investment advice.”**

---

## Design Principles

- **Source of truth:** Only data from official public pages (Groww scheme pages, AMC/fund house pages, regulatory disclosures).
- **Citation:** Every answer must include exactly one source link (preferably the page from which the fact was extracted).
- **No advice:** Responses are factual only; no recommendations, comparisons, or “should you invest” content.
- **Deployment:** Out of scope for this document; to be addressed in a later phase.

---

## Key Constraints (mandatory in all phases)

1. **Public sources only.** Use only official public pages (Groww, AMC, CAMS, regulatory). No screenshots of app or back-end; no third-party blogs as sources.
2. **No PII.** Do not accept, store, or log PAN, Aadhaar, account numbers, OTPs, emails, or phone numbers. Reject or strip such input; do not persist it.
3. **No performance claims.** Do not compute or compare returns. If the user asks about performance/returns, respond with a short message and link to the official factsheet (SID) only.
4. **Clarity & transparency.** Keep answers ≤3 sentences. Append to every answer: **"Last updated from sources: [date]."** (use the date from the last scrape/source).

---

## Scraping Strategy: Playwright

**Web scraping** for this project is done from **multiple URLs** (one filter/list page + one page per scheme). The chosen library is **Playwright**.

- **Why Playwright:** Handles JavaScript-rendered content, multiple pages in parallel or sequence, consistent selectors (CSS/XPath), and built-in waiting for network/content readiness—suitable for dynamic sites like Groww.
- **Scope:** (1) Groww MF filter page (HDFC AMC) to discover scheme links; (2) each of the five scheme detail pages. Additional official URLs (e.g. help pages for “download statements”) can be added as further sources.
- **Usage:** Launch browser (headless in production), navigate to each URL, extract HTML or in-page data, then pass to the parser. Respect rate limits and robots.txt; use a single browser context with sequential or controlled-parallel page visits to avoid overloading the host.

---

## Phase 1: Data Ingestion from Groww (HDFC Mutual Funds)

**Goal:** Ingest structured and unstructured data for the five HDFC schemes from the Groww mutual funds filter/screener and individual scheme pages, and store it in a form suitable for retrieval. **Scraping is implemented with Playwright** across multiple URLs.

### 1.1 Data Sources

| Source | URL pattern / description | Data type |
|--------|---------------------------|-----------|
| Groww MF filter (HDFC) | `https://groww.in/mutual-funds/filter?amc=%5B%22HDFC+Mutual+Fund%22%5D&sortBy=0` | Listing: scheme names, links, basic metrics (e.g. 1Y/3Y/5Y returns) |
| Individual scheme page | e.g. `https://groww.in/mutual-funds/hdfc-small-cap-fund-direct-growth` | Full scheme details: expense ratio, exit load, min SIP, riskometer, benchmark, key facts, FAQs |

**Assumption:** Scheme URLs follow a predictable pattern (e.g. slug derived from scheme name). Crawler/discovery must resolve the exact URL per scheme from the filter page or sitemap.

### 1.2 Data to Extract (FAQ-relevant)

For each of the five schemes, capture at least:

- **Scheme identity:** Name, plan (Direct/Regular), option (Growth/Dividend), ISIN (if on page).
- **Costs:** Expense ratio (direct plan).
- **Loads:** Exit load structure (e.g. “1% if redeemed within 1 year”).
- **SIP:** Minimum SIP amount (and any step-up / max if shown).
- **Lock-in:** Lock-in period if any (e.g. ELSS 3 years); “None” for open-ended non-ELSS.
- **Risk:** Riskometer level (e.g. “Very High Risk”) and optionally the risk label/category.
- **Benchmark:** Name of the benchmark index.
- **Statements:** Where and how to download statements (e.g. Groww app/website section, AMC portal, CAMS/Karvy); exact wording and link from the page.
- **Source URL:** Canonical URL of the page used for each fact (for citation).

Additional useful fields: fund house (HDFC Mutual Fund), category (e.g. Equity – Small Cap), AUM/launch date if needed for context—only if present on official pages.

### 1.3 Ingestion Architecture (Phase 1)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        PHASE 1: DATA INGESTION                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐    │
│  │ Groww MF Filter   │     │ URL Discovery /  │     │ PLAYWRIGHT       │    │
│  │ (HDFC AMC)       │────▶│ Scheme List      │────▶│ Page Fetcher     │    │
│  │ URL              │     │ (5 schemes)      │     │ (multi-URL)      │    │
│  └──────────────────┘     └──────────────────┘     └────────┬─────────┘    │
│                                                              │               │
│                                                              ▼               │
│  ┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐    │
│  │ Raw Store         │◀────│ Parser /         │◀────│ HTML / in-page   │    │
│  │ (HTML/JSON snap)  │     │ Extractor        │     │ content          │    │
│  └──────────────────┘     └────────┬─────────┘     └──────────────────┘    │
│                                    │                                          │
│                                    ▼                                          │
│  ┌──────────────────┐     ┌──────────────────┐                               │
│  │ Vector Store      │◀────│ Chunking &       │  (Phase 2 prep)               │
│  │ (optional in P1)  │     │ Embedding        │                               │
│  └──────────────────┘     └──────────────────┘                               │
│                                                                              │
│  Primary P1 output: Structured records (JSON) + source URL per fact         │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Components:**

1. **Seed URL / Discovery**
   - Input: Groww filter URL for HDFC Mutual Fund.
   - Output: List of scheme page URLs for the five target schemes (by name match or config list).
   - Logic: Parse filter page (or list page) for links; filter by scheme name; optionally validate against a fixed list.

2. **Fetcher (Playwright)**
   - **Library:** Playwright. Used to scrape **multiple URLs**: the filter page and each scheme page.
   - Flow: Launch browser (headless), create context; for each URL, navigate, wait for content to be ready (e.g. `networkidle` or selector-based), then capture page content (HTML or `innerText`/structured data).
   - Output: Raw HTML and/or in-page data per URL (and any client-side API responses if intercepted).
   - Rate limiting: Sequential or bounded-parallel page visits; configurable delay between requests; respect Groww’s robots.txt and terms.

3. **Parser / Extractor**
   - Input: Raw HTML (or in-page data) per scheme from Playwright.
   - Output: Structured record per scheme with fields in §1.2, plus `source_url`.
   - Method: CSS selectors / XPath compatible with Playwright’s API (e.g. `page.locator()`), or regex for specific labels (e.g. “Expense Ratio”, “Exit Load”). Prefer structured selectors; fallback to targeted regex only where necessary.
   - Store both: (a) **structured JSON** (for exact answers and citations), (b) optionally **plain-text or chunked text** for RAG if we want to also search over prose (e.g. “How to download statement” paragraph).

4. **Raw Store (Phase 1)**
   - Persist: (i) raw HTML or JSON snapshot per scheme + timestamp, (ii) extracted structured records (e.g. one JSON file per scheme or one consolidated JSON with array of schemes).
   - Purpose: Reprocessing without re-fetching, audit trail, and citation (source URL already in the record).

5. **Chunking & Embedding (Phase 2 prep, optional in Phase 1)**
   - If Phase 1 is “data only,” chunking and vector store can be Phase 2.
   - If Phase 1 also prepares for RAG: chunk by section (e.g. “Key facts”, “SIP”, “Exit load”), attach `source_url` and `scheme_id` to each chunk; generate embeddings and store in vector DB.

### 1.4 Output Artifacts (Phase 1)

- **Structured dataset:** e.g. `data/hdfc_schemes.json` (or one file per scheme) with:
  - All FAQ-relevant fields from §1.2.
  - `source_url` (and optionally `last_updated`, `crawl_timestamp`).
- **Raw snapshots:** `data/raw/<scheme_slug>/page.html` (or similar) for reproducibility.
- **Schema:** A small JSON schema or TypeScript interface describing the scheme record (so retrieval and citation logic can rely on it in Phase 2).

### 1.5 Compliance & Ethics

- Respect `robots.txt` and rate limits.
- Use a descriptive User-Agent and, if required, follow Groww’s terms for automated access.
- No authentication or private data; only publicly visible content.
- Prefer official AMC/regulatory sources for sensitive figures (e.g. SID/KIM) if you later add more sources; for Phase 1, Groww scheme pages as “official public” are the defined boundary.
- **Key constraints (§Key constraints):** Public sources only (no app screenshots, no third-party blogs). Do not extract or store any PII.

---

## Phase 2: RAG Pipeline (Retrieval + Generation)

**Goal:** Given a user question, retrieve the right fact(s) and generate a short FAQ-style answer with exactly one source link. No advice.

### 2.1 Retrieval Strategy

- **Structured lookup (primary):** For questions that map to a known field (expense ratio, exit load, min SIP, lock-in, riskometer, benchmark), resolve scheme(s) from the question (e.g. “HDFC Small Cap”) and return the field + `source_url` from Phase 1 structured data. No embedding needed for these.
- **Semantic search (secondary):** For narrative or multi-field questions (e.g. “How do I download my statement for HDFC Flexi Cap?”), use RAG: embed question, search vector store over chunked content, get top-k chunks with `source_url`, then generate answer citing that URL.
- **Hybrid:** Prefer structured when the question clearly asks for one fact type; fall back to vector search for “how to” or combined questions.

### 2.2 Answer Generation

- **Factual only:** Answers only in-scope FAQ topics (expense ratio, exit load, min SIP, lock-in, riskometer, benchmark, statement/capital-gains download). Refuses opinionated/portfolio questions (“Should I buy/sell?”) with a polite facts-only message and an educational link.
- **Prompt constraints:** (1) Answer only from retrieved content; (2) No advice or recommendations; (3) Include exactly one source link (the `source_url` from the retrieved record or chunk); (4) **≤3 sentences**; (5) Do not compute or compare returns—for performance questions, link only to the official factsheet.
- **Format:** Short, factual sentence or bullet; then “Source: [link].”; then “Last updated from sources: [date].”
- **LLM:** **Groq API** is used for answer generation. Model and API key are configured via environment variables (see §2.4).

### 2.3 Citation Rule

- Every response must include one clickable URL pointing to the official public page (Groww scheme page or other agreed source) from which the fact was taken.
- If multiple schemes are involved, either one representative URL or one URL per scheme can be defined in Phase 2 product rules.

### 2.4 Groq API (LLM) Configuration

- **Provider:** [Groq](https://console.groq.com/) — used for all LLM-based answer generation in the RAG pipeline.
- **API key:** Stored in a **`.env`** file at the project root (or in the phase that invokes the LLM). Key name: **`GROQ_API_KEY`**. Do not commit `.env`; use `.env.example` as a template.
- **Model:** Configurable via **`GROQ_MODEL`** (e.g. `llama3-70b-8192`, `mixtral-8x7b-32768`). Default can be set in Phase 2 code or env.
- **Usage:** Phase 2 (and any backend that calls the RAG service) must load `.env` (e.g. via `dotenv`) and pass the API key to the Groq client. All generation requests use this single provider.

---

## Phase 3: Backend (Chat API)

**Goal:** Expose the RAG pipeline (Phase 2) as a **chat API** so clients can send questions and receive factual answers with one source link. No investment advice.

### 3.1 Role

- Accept user messages (e.g. POST `/chat` or WebSocket for streaming if needed).
- Call Phase 2 retrieval + generation; return answer text and source URL.
- Enforce scope: only FAQ topics (expense ratio, exit load, min SIP, lock-in, riskometer, benchmark, statement download). Out-of-scope → polite “I only answer factual FAQs about these schemes” response.
- **Key constraints (§Key constraints):** Reject requests containing PII; do not log or store PII. Responses must include "Last updated from sources: [date]." and be ≤3 sentences. No performance claims.
- No authentication required for this phase unless specified later; optional rate limiting per IP/session.

### 3.2 Stack & Contract

- **Stack (implemented):** Node.js + Express. Single chat endpoint; CORS enabled for Streamlit or any frontend.
- **Endpoints:** `GET /health` (health check); `POST /chat` with body `{ "question": "..." }` → `{ "success": true, "answer": "...", "source_url": "..." }`.
- **Deployment:** Backend runs as a standalone server (default port 3000). **Streamlit deployment:** run this backend and have the Streamlit app call `POST /chat` (e.g. via `requests.post`) and display `answer` + `source_url`; use `GET /health` to verify backend is up.
- **Response shape:** `{ success: boolean, answer?: string, source_url?: string, error?: string }`.
- **Dependencies:** Phase 3 depends on Phase 1 (data) and Phase 2 (built `dist/`); load `.env` from repo root for `GROQ_API_KEY`.

---

## Phase 4: Frontend (Chat UI)

**Goal:** Provide a chat UI for typing questions and viewing answers with the source link. Integrates with the Backend (Phase 3) only; no direct access to RAG or data. **Deployment:** Frontend is implemented as a **Next.js** app and can be deployed on **Vercel**. Set `NEXT_PUBLIC_BACKEND_URL` to the Phase 3 API URL. The app calls Phase 3’s `POST /chat` and `GET /health` from the browser.

### 4.1 Role

- **Tiny UI:** Welcome line, **three example questions** (e.g. “Expense ratio of HDFC Small Cap?”, “ELSS lock-in?”, “How to download capital-gains statement?”), and a note: **“Facts-only. No investment advice.”**
- **Input:** Free-text question about one or more of the five HDFC schemes (or generic “how to” e.g. download statements).
- **Input (constraints):** Do not send or display PII (warn users not to paste PAN, Aadhaar, account numbers, OTPs, email, phone).
- **Display:** Factual answer + **one clear citation link** per answer; **"Last updated from sources: [date]"**; clear disclaimer that content is not advice. Keep answers concise (≤3 sentences).
- **Scope messaging:** If the backend returns an out-of-scope or refusal message (e.g. opinionated/portfolio question), show it in the same chat flow with the provided link.

### 4.2 Stack & Integration

- **Stack (implemented):** **Next.js** (React), Vercel-deployable. App in `phase4/app/`; logo in `phase4/public/logo.png`; build with `next build`, run with `next start` or deploy on Vercel.
- **Integration:** Frontend calls Phase 3 `GET /health` and `POST /chat` from the client. Set **`NEXT_PUBLIC_BACKEND_URL`** (e.g. in Vercel env) to the Phase 3 API base URL; default for local dev is `http://localhost:3000`.

### 4.3 FAQ Assistant Behaviour (UX)

- **Input:** Free-text question about the five HDFC schemes or statement-download flow.
- **Output:** Factual answer + one clear citation link; no advice. Opinion/portfolio questions get a polite refusal and educational link.
- **Scope:** Only factual FAQs: expense ratio, exit load, minimum SIP, lock-in (ELSS), riskometer, benchmark, and how to download statements/capital-gains. Out-of-scope or opinionated → backend returns a polite message; frontend displays it with the link.

---

## Phase 5: Scheduler (Daily Data Refresh & Pipeline Run)

**Goal:** Run at **10:00 PM IST every day** to refresh data (Phase 1) and then trigger downstream phases so the chat application always uses the latest data.

### 5.1 Schedule

- **Time:** 10:00 PM Indian Standard Time (IST), every day.
- **Timezone handling:** Use a scheduler (e.g. cron, or a process scheduler like node-cron / APScheduler) configured for Asia/Kolkata (IST) so the job runs at 22:00 local time regardless of server timezone.

### 5.2 Pipeline Execution Order

The scheduler runs phases in sequence so that updated data flows through the system:

1. **Phase 1 (Data Ingestion)**  
   - Trigger Playwright scraper: fetch filter page + all five scheme pages, parse, write structured JSON and optional raw snapshots.  
   - Optionally: run chunking and embedding and refresh the vector store (if used in Phase 2).

2. **Phase 2 (RAG pipeline refresh)**  
   - Reload structured data into the service (and refresh vector index if applicable). No user-facing API change; next chat request uses new data.

3. **Phase 3 & 4 (Backend & Frontend)**  
   - No rebuild required if backend reads data at runtime (e.g. from disk or DB). If the backend caches data in memory, either restart the backend process after Phase 1/2 or trigger an in-process “reload” so the next request uses updated data. Frontend is unchanged.

### 5.3 Scheduler Design

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     PHASE 5: SCHEDULER (10:00 PM IST daily)                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────┐                                                       │
│  │ Cron / Scheduler  │  22:00 IST (Asia/Kolkata)                            │
│  └────────┬─────────┘                                                       │
│           │                                                                  │
│           ▼                                                                  │
│  ┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐   │
│  │ Phase 1:          │────▶│ Phase 2:          │────▶│ Phase 3 & 4:      │   │
│  │ Data Ingestion    │     │ RAG refresh       │     │ Backend reload/   │   │
│  │ (Playwright)      │     │ (reload data +    │     │ use new data      │   │
│  │                   │     │  vector store)    │     │ (no redeploy)     │   │
│  └──────────────────┘     └──────────────────┘     └──────────────────┘   │
│                                                                              │
│  Outcome: Chat application serves latest data until next run.                │
└─────────────────────────────────────────────────────────────────────────────┘
```

- **Implementation options:**  
  - **Cron (OS):** `0 22 * * *` with `TZ=Asia/Kolkata` invoking a script that runs Phase 1, then Phase 2 reload, then optional backend reload.  
  - **In-process scheduler:** e.g. node-cron (Node) or APScheduler (Python) inside the backend or a small “worker” process, set to 22:00 IST.  
- **Idempotency:** Phase 1 overwrites existing structured data and snapshots; Phase 2 reload replaces in-memory or DB-backed indices. No duplicate data if run once per day.
- **Failure handling:** On Phase 1 failure (e.g. Playwright timeout, site change), keep previous data and log/alert; optionally retry once. Phase 2, 3 and 4 continue to serve last good data.

### 5.4 Output

- After each run: latest `data/hdfc_schemes.json` (and raw snapshots); updated vector store if used; backend and frontend use this data for all subsequent chat requests until the next run.

---

## Phase Summary

| Phase | Focus | Main deliverables |
|-------|--------|-------------------|
| **Phase 1** | Data ingestion (multi-URL) | Playwright fetcher, parser, structured JSON + source URLs, raw snapshots; optional chunking/embedding |
| **Phase 2** | RAG pipeline | Retrieval (structured + optional vector), Groq API for generation, one source link per answer |
| **Phase 3** | Backend | Chat API exposing RAG, scope enforcement, response contract `{ answer, source_url }` |
| **Phase 4** | Frontend | Chat UI, integration with Backend API, FAQ behaviour and “no advice” display |
| **Phase 5** | Scheduler | Daily 10:00 PM IST; run Phase 1 (scrape); Phase 2/3 read from disk so no reload step. Implemented: `phase5/scheduler.js` (node-cron), `npm start` (daemon), `npm run run-now` (one-shot). |

---

## Appendix A: Example Structured Record (Phase 1)

```json
{
  "scheme_name": "HDFC Small Cap Fund Direct Growth",
  "plan": "Direct",
  "option": "Growth",
  "expense_ratio": "<value from page>",
  "exit_load": "<text from page>",
  "min_sip": "<value from page>",
  "lock_in": "None",
  "riskometer": "Very High Risk",
  "benchmark": "<index name from page>",
  "statement_download": "<short description + link from page>",
  "source_url": "https://groww.in/mutual-funds/hdfc-small-cap-fund-direct-growth",
  "last_updated": "YYYY-MM-DD",
  "crawl_timestamp": "ISO8601"
}
```

---

## Appendix B: Source URL Consistency

- Use the **canonical scheme page URL** (e.g. Groww’s direct-growth page for that scheme) as the default `source_url` for all facts extracted from that page.
- If a fact is taken from another official page (e.g. “how to download statements” from a help page), store that URL for that fact so the citation remains accurate.

---

*Document version: 1.3 — LLM: Groq API; API key via .env (GROQ_API_KEY). No implementation or deployment steps included.*
