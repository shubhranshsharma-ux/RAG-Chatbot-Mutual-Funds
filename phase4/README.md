# Phase 4: Frontend (Chat UI) – Vercel

Next.js frontend for the **Mutual Fund Facts Assistant**. Calls Phase 3 backend; shows **one clear citation link** per answer. **Facts-only. No investment advice.** Deploy on **Vercel** and point `NEXT_PUBLIC_BACKEND_URL` to your Phase 3 API.

## UI

- **HDFC Mutual Fund logo** at the top (`public/logo.png`)
- **Title:** Mutual Fund Facts Assistant
- **Subtitle:** Ask factual questions about the following schemes.
- **Note:** Facts-only. No investment advice.
- **Try asking:** Three example questions (click to submit)
- **Ask a question:** Text input; answers appear with a **Source** link.

## Prerequisites

- **Phase 3** backend running (local or deployed). The frontend calls `POST /chat` and `GET /health`.

## Local setup

```bash
cd phase4
npm install
```

Copy env and set backend URL (defaults to http://localhost:3000):

```bash
cp .env.example .env.local
# Edit .env.local: NEXT_PUBLIC_BACKEND_URL=http://localhost:3000
```

## Run locally

```bash
npm run dev
```

Open http://localhost:3000 (Next.js). If Phase 3 also runs on 3000, start it on another port (e.g. `PORT=3001 npm start` in phase3) and set `NEXT_PUBLIC_BACKEND_URL=http://localhost:3001` in `.env.local`.

## Build

```bash
npm run build
npm start
```

## Deploy on Vercel

1. Push this repo (or connect Vercel to it) and import the project. Set **Root Directory** to `phase4` if the repo root is the parent.
2. Add environment variable in Vercel:
   - **Name:** `NEXT_PUBLIC_BACKEND_URL`
   - **Value:** Your Phase 3 API URL (e.g. `https://your-phase3-api.railway.app` or your own host).
3. Deploy. The frontend will call your backend from the browser; ensure Phase 3 has CORS enabled for your Vercel domain (Phase 3 uses `cors()` with no origin restriction by default).

**Root directory:** If the repo root is the project root, in Vercel set **Root Directory** to `phase4` so `next build` runs inside `phase4`.

## Logo

Replace `public/logo.png` with your HDFC Mutual Fund logo if needed.

## Constraints

- Do not send or display PII; the UI reminds users not to paste PAN, Aadhaar, account numbers, OTPs, email or phone.
- All answers and the Source link come from the Phase 3 API.
