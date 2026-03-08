# Deployment Guide: RAG Chatbot for HDFC Mutual Funds

This guide walks you through deploying the **backend** (Phase 3) and **frontend** (Phase 4) so you can use the chatbot from the internet. We deploy the backend on **Railway** and the frontend on **Vercel**, then link them.

**Important:** The backend is a **Node.js (Express) API**. In the project docs, "Streamlit" refers to an alternative UI that can *call* this API—it is not the deployment platform for the backend. We use **Railway** to host the Node.js backend.

---

## What You’ll Need Before Starting

1. **A GitHub account** – your code will be in a GitHub repo (or already is).
2. **A Railway account** – free at [railway.app](https://railway.app). Sign up with GitHub.
3. **A Vercel account** – free at [vercel.com](https://vercel.com). Sign up with GitHub.
4. **Your Groq API key** – same one you use locally in `.env` as `GROQ_API_KEY`. You’ll add it as a secret on Railway.
5. **This repo** – with `phase1/data/hdfc_schemes.json` committed (so the backend has scheme data). If you haven’t run the scraper yet, run `cd phase1 && npm run scrape` and commit the generated `phase1/data/hdfc_schemes.json`.

---

## Part 1: Deploy the Backend on Railway

The backend is the Phase 3 Express server. Railway will run it from your repo and give you a public URL (e.g. `https://your-app.railway.app`).

### Step 1.1: Have Your Code on GitHub

**If this repo is already on GitHub** (you cloned it or already pushed it): just make sure your latest changes are pushed so Railway can use them:

```bash
git add .
git commit -m "Your message"   # if you have uncommitted changes
git push
```

**If you started locally and don’t have a GitHub repo yet:** create a new repository on GitHub (e.g. `RAG-Chatbot-Mutual-Funds`), then add it and push:

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/RAG-Chatbot-Mutual-Funds.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` and the repo name with your own.

### Step 1.2: Create a New Project on Railway

1. Go to [railway.app](https://railway.app) and log in (with GitHub).
2. Click **“New Project”**.
3. Choose **“Deploy from GitHub repo”**.
4. Select your repo (e.g. `RAG-Chatbot-Mutual-Funds`) and allow Railway to access it if asked.
5. Railway will create a new project and may try to auto-detect the app. We will set the build and start commands manually.

### Step 1.3: Configure the Backend Service

1. In the project, click the service (the single service that was created).
2. Open the **“Settings”** tab (or **“Variables”** first if you prefer).
3. **Root Directory:** Leave blank (Railway will use the repo root). The repo root must contain `phase1/`, `phase2/`, `phase3/`, and the root `package.json`.
4. **Build Command:**  
   Set to:
   ```bash
   npm run build:backend
   ```
   This runs from the repo root and will:
   - Install Phase 2 dependencies and build Phase 2 (`phase2/dist`).
   - Install Phase 3 dependencies.
5. **Start Command:**  
   Set to:
   ```bash
   npm run start:backend
   ```
   This runs `node phase3/server.js` from the repo root so the server can find `phase2/dist` and `phase1/data/hdfc_schemes.json`.
6. **Watch Paths (optional):** Leave default so Railway redeploys when you push to the repo.

### Step 1.4: Add Environment Variables on Railway

1. In the same service, go to the **“Variables”** tab.
2. Click **“Add Variable”** or **“New Variable”**.
3. Add:
   - **Name:** `GROQ_API_KEY`  
   - **Value:** your Groq API key (the same as in your local `.env`).
4. Do **not** commit your `.env` file to the repo. Railway uses these variables instead of a file.
5. (Optional) **PORT** – Railway usually sets this automatically. You can leave it unset.

### Step 1.5: Deploy and Get the Backend URL

1. Save the settings. Railway will run the **Build** and then **Start**.
2. In the service, open the **“Settings”** tab and find **“Networking”** or **“Generate Domain”**.
3. Click **“Generate Domain”** (or “Add a domain”) so Railway gives you a public URL, e.g. `https://rag-chatbot-mutual-funds-production.up.railway.app`.
4. Copy this URL; you will use it as the **backend URL** for the frontend and for testing.

### Step 1.6: Test the Backend After Deployment

From your project root on your machine:

```bash
node scripts/test-backend.js https://YOUR_RAILWAY_BACKEND_URL
```

Replace `YOUR_RAILWAY_BACKEND_URL` with the URL you copied (e.g. `https://rag-chatbot-mutual-funds-production.up.railway.app`).

Or with environment variable:

```bash
BACKEND_URL=https://your-backend.up.railway.app npm run test:backend
```

You should see:

- ✓ GET /health – OK  
- ✓ GET / – OK  
- ✓ POST /chat – OK  

If any check fails, check Railway logs (in the “Deployments” or “Logs” tab) and that `GROQ_API_KEY` and the build/start commands are set correctly.

---

## Part 2: Deploy the Frontend on Vercel

The frontend is the Phase 4 Next.js app. Vercel will build it and give you a URL (e.g. `https://your-app.vercel.app`). You will point it to your Railway backend URL.

### Step 2.1: Import the Project on Vercel

1. Go to [vercel.com](https://vercel.com) and log in (with GitHub).
2. Click **“Add New…”** → **“Project”**.
3. Import the **same GitHub repo** you used for Railway (e.g. `RAG-Chatbot-Mutual-Funds`).
4. Vercel will detect a monorepo. We need to tell it to build only the frontend (Phase 4).

### Step 2.2: Configure the Frontend Build

1. **Root Directory:** Click **“Edit”** and set **Root Directory** to `phase4`.  
   This makes Vercel run all commands inside the `phase4` folder.
2. **Framework Preset:** Should auto-detect as **Next.js**. Leave it.
3. **Build Command:** Leave default (`next build` or blank).
4. **Output Directory:** Leave default (Next.js default).
5. **Install Command:** Leave default (`npm install`).

### Step 2.3: Add the Backend URL (Required)

1. In the same screen (or in **Settings → Environment Variables** after creating the project), add:
   - **Name:** `NEXT_PUBLIC_BACKEND_URL`
   - **Value:** your **Railway backend URL** from Part 1 (e.g. `https://your-backend.up.railway.app`).
   - Do **not** add a trailing slash.
2. Apply to **Production**, **Preview**, and **Development** if you want the same backend everywhere.

### Step 2.4: Deploy

1. Click **“Deploy”**. Vercel will run `npm install` and `next build` inside `phase4`.
2. When the deployment finishes, Vercel will show the frontend URL, e.g. `https://rag-chatbot-mutual-funds.vercel.app`.
3. Copy this URL for testing.

### Step 2.5: Test the Frontend After Deployment

From your project root:

```bash
node scripts/test-frontend.js https://YOUR_VERCEL_FRONTEND_URL
```

Replace with your Vercel URL. Optionally pass the backend URL as a second argument (only for the reminder message):

```bash
node scripts/test-frontend.js https://your-app.vercel.app https://your-backend.up.railway.app
```

Or:

```bash
FRONTEND_URL=https://your-app.vercel.app npm run test:frontend
```

You should see at least:

- ✓ GET / – OK (page loads).

Then open the frontend URL in a browser: type a question (e.g. “What is the expense ratio of HDFC Small Cap?”) and confirm you get an answer and a source link. That confirms the frontend is correctly calling the backend.

---

## Part 3: Link Backend and Frontend (Summary)

- **Backend (Railway):**  
  - Uses `GROQ_API_KEY` from Railway Variables.  
  - Build: `npm run build:backend` (repo root).  
  - Start: `npm run start:backend` (repo root).  
  - No code changes needed; Phase 3 already uses `cors()` so the Vercel domain can call it.

- **Frontend (Vercel):**  
  - Root Directory: `phase4`.  
  - Environment variable: `NEXT_PUBLIC_BACKEND_URL` = your Railway backend URL.  
  - The frontend is not altered; it already reads `NEXT_PUBLIC_BACKEND_URL` and calls `/health` and `/chat` on that base URL.

After both are deployed and the variable is set, the Vercel app is fully linked to the Railway backend. No further changes are required for a normal deploy.

---

## Part 4: Making Sure Nothing Breaks After Deploy

- **Backend**
  - All paths in Phase 3 and Phase 2 are relative to the repo root when you run `node phase3/server.js` from the root. Do not change the repo structure or run the server from inside `phase3` on Railway; use the root `package.json` scripts as above.
  - Do not remove or rename `phase1/data/hdfc_schemes.json`; the backend needs it at runtime.
  - Keep `GROQ_API_KEY` only in Railway Variables (and locally in `.env`), never committed.

- **Frontend**
  - Do not change the way `NEXT_PUBLIC_BACKEND_URL` is used in `phase4` (e.g. in `pages/index.tsx`). It is read at build time; changing the backend URL only requires updating the variable in Vercel and redeploying.

---

## Optional: Deploy from CLI

If you prefer to deploy from the terminal:

**Railway (backend)**  
1. Install CLI: `npm i -g @railway/cli` (or use `npx railway`).  
2. Log in: `railway login`.  
3. In your repo root: `railway link` (create or select a project), then `railway up`.  
4. In the Railway dashboard, add the `GROQ_API_KEY` variable and generate a domain.

**Vercel (frontend)**  
1. Install CLI: `npm i -g vercel`.  
2. Log in: `vercel login`.  
3. From repo root: `vercel --cwd phase4` (or `cd phase4 && vercel`). Set `NEXT_PUBLIC_BACKEND_URL` when prompted or in the Vercel project settings.

After deployment, use the test scripts below with your live URLs.

---

## Quick Reference: Commands and URLs

| Step | Where | What |
|------|--------|------|
| Build backend (local) | Repo root | `npm run build:backend` |
| Start backend (local) | Repo root | `npm run start:backend` |
| Test backend | Repo root | `node scripts/test-backend.js <BACKEND_URL>` or `BACKEND_URL=... npm run test:backend` |
| Test frontend | Repo root | `node scripts/test-frontend.js <FRONTEND_URL>` or `FRONTEND_URL=... npm run test:frontend` |

| Platform | Hosts | URL you get |
|----------|--------|-------------|
| Railway | Phase 3 backend (Node/Express) | `https://your-project.up.railway.app` |
| Vercel | Phase 4 frontend (Next.js) | `https://your-project.vercel.app` |

---

## Troubleshooting

- **Backend: “Scheme data not found”**  
  Ensure `phase1/data/hdfc_schemes.json` exists in the repo and is committed. Railway runs from the repo root; the code looks for this path relative to the project.

- **Backend: 500 on /chat**  
  Check Railway logs. Often caused by missing `GROQ_API_KEY` or wrong Build/Start command (must use `build:backend` and `start:backend` from repo root).

- **Frontend: “Could not reach the backend”**  
  Ensure `NEXT_PUBLIC_BACKEND_URL` in Vercel is exactly your Railway URL (no trailing slash). Redeploy the frontend after changing the variable.

- **CORS errors in browser**  
  Phase 3 uses `app.use(cors())` with no origin restriction, so any domain can call it. If you locked CORS down, add your Vercel domain (e.g. `https://your-app.vercel.app`) to the allowed origins.
