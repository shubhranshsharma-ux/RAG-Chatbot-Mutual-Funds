# Phase 2: RAG Pipeline

Structured retrieval over Phase 1 scheme data + **Groq API** for answer generation. **One clear citation link** per answer. **Factual queries only;** no investment advice.

## Architecture

- **Factual only:** Answers only FAQ topics: expense ratio, exit load, min SIP, lock-in, riskometer, benchmark, statement/capital-gains download. Refuses opinionated/portfolio questions with a polite message and an educational link.
- **Retrieval:** Structured lookup. Matches question to scheme(s) (e.g. “HDFC Small Cap”, “Flexi Cap”) and FAQ topic (expense ratio, exit load, min SIP, lock-in, riskometer, benchmark, statement download, capital gains, factsheet). Returns context + single source URL. Performance questions get factsheet link only.
- **Generation:** Groq API with strict prompt (factual only, ≤3 sentences, Source + Last updated from sources).
- **Scope:** In-scope FAQ → answer + one citation; out-of-scope or opinionated → polite message + link.

## LLM: Groq API

- **API key:** `GROQ_API_KEY` in `.env` at repo root (see root `.env.example`).
- **Model:** Optional `GROQ_MODEL` in `.env` (default: `llama-3.3-70b-versatile`).

## Prerequisites

- Phase 1 data: `phase1/data/hdfc_schemes.json` must exist (run `cd phase1 && npm run scrape` first).
- `.env` at repo root with `GROQ_API_KEY` set.

## Setup

```bash
cd phase2
npm install
npm run build
```

## Usage

**CLI (ask one question):**

```bash
npm run ask -- "What is the expense ratio of HDFC Small Cap?"
npm run ask -- "How do I download my statement for HDFC Flexi Cap?"
```

**Programmatic:**

```ts
import { answerQuestion } from './rag';

const { answer, source_url } = await answerQuestion('What is the minimum SIP for HDFC Gold ETF?');
```

## Exports

- `answerQuestion(question: string)` → `Promise<{ answer, source_url }>` – full RAG pipeline.
- `EDUCATIONAL_LINK` – URL shown when refusing opinion/portfolio questions.
- `loadSchemes()` – load Phase 1 JSON.
- `retrieve(question, schemes)` – structured retrieval; returns `{ context, sourceUrl, lastScrapedAt }` or null.
- `isInScope(question)` – whether the question matches an FAQ topic (or performance → factsheet).
- `isOpinionatedQuestion(question)` – whether the question asks for advice/recommendation (refused with educational link).
- `generateAnswer({ context, sourceUrl, question })` – Groq generation only.
- `isGroqConfigured()` – true if `GROQ_API_KEY` is set.

## Citation

Every response includes exactly one `source_url` (Groww scheme page, CAMS/HDFC link, or educational link for refusals). Each answer ends with "Last updated from sources: [date]."
