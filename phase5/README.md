# Phase 5: Scheduler

Runs **Phase 1 (data ingestion)** daily at **10:00 PM IST** so the chat app uses the latest scheme data. Phase 2 and Phase 3 read from disk on each request, so no separate reload step is needed.

## Prerequisites

- **Phase 1** dependencies installed (`cd phase1 && npm install`).
- Optional: Chromium for Playwright (`npx playwright install chromium`) or use system Chrome (scheduler sets `PLAYWRIGHT_USE_SYSTEM_CHROME=1`).

## Setup

```bash
cd phase5
npm install
```

## Run

**Start the scheduler (runs in foreground, triggers at 22:00 IST daily):**

```bash
npm start
```

**Run Phase 1 once and exit (for testing or manual refresh):**

```bash
npm run run-now
```

## Behaviour

- At **22:00 Asia/Kolkata** the scheduler runs `npm run scrape` in `phase1`.
- On success, `phase1/data/hdfc_schemes.json` (and raw HTML) is updated; the next chat request uses the new data.
- On failure (e.g. Playwright timeout), the job logs the error and keeps previous data; Phase 2/3 continue to serve last good data.

## Output

After each run: latest `phase1/data/hdfc_schemes.json` and `phase1/data/raw/*.html`. No redeploy of Phase 3 or Phase 4 required.
