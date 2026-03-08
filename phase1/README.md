# Phase 1: Data Ingestion (Groww)

Scrapes HDFC scheme pages from Groww using Playwright and saves structured JSON plus raw HTML. Every record includes `source_groww_url` so later phases can return the correct URL for each answer. **Public sources only;** no PII is extracted or stored.

## Setup

```bash
cd phase1
npm install
npx playwright install chromium
```

## Run

```bash
npm run scrape
```

If Chromium crashes (e.g. in some CI/sandbox environments), try using system Chrome:

```bash
PLAYWRIGHT_USE_SYSTEM_CHROME=1 npm run scrape
```

(Requires Chrome installed; run `npx playwright install chrome` if needed.)

Output:

- `data/hdfc_schemes.json` – array of scheme records (all datapoints + `source_groww_url`, `last_scraped_at`)
- `data/raw/<slug>.html` – raw HTML per URL

## Supplying extra URLs

`factsheet_url`, `statement_download_url`, and `capital_gains_statement_url` are filled from:

1. **Config** – `src/config.ts` → `SUPPLIED_LINKS` (official HDFC SID and CAMS statement/capital-gains URLs are set for all five schemes).
2. **Scraping** – If a matching link is found on the scheme page, it overrides config only when config did not set a value.

To change links, edit `SUPPLIED_LINKS[<groww_url>]` in `src/config.ts`, then run `npm run scrape` again.

## Citation

Each scheme has `source_groww_url`. Use this as the single source link when answering questions about that scheme.
