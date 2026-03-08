/**
 * Phase 1 entrypoint: scrape Groww scheme pages, parse, and save structured JSON.
 * Output includes source_groww_url for every scheme so later phases can return the correct URL per answer.
 */

import * as fs from 'fs';
import * as path from 'path';
import { scrapeAll } from './scraper';
import { parseAll } from './parser';
import { SchemeRecord } from './types';

const DATA_DIR = path.join(__dirname, '..', 'data');
const RAW_DIR = path.join(DATA_DIR, 'raw');
const SCHEMES_JSON = path.join(DATA_DIR, 'hdfc_schemes.json');

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function slugFromUrl(url: string): string {
  const u = url.replace(/\/$/, '');
  const part = u.split('/').pop() || 'unknown';
  return part.replace(/[^a-z0-9-]/gi, '_');
}

async function main(): Promise<void> {
  ensureDir(DATA_DIR);
  ensureDir(RAW_DIR);

  console.log('Phase 1: Scraping Groww scheme pages...');
  const results = await scrapeAll();
  console.log(`Scraped ${results.length} pages.`);

  const records: SchemeRecord[] = parseAll(results);
  fs.writeFileSync(
    SCHEMES_JSON,
    JSON.stringify(records, null, 2),
    'utf-8'
  );
  console.log(`Wrote ${SCHEMES_JSON}`);

  for (let i = 0; i < results.length; i++) {
    const slug = slugFromUrl(results[i].source_groww_url);
    const rawPath = path.join(RAW_DIR, `${slug}.html`);
    fs.writeFileSync(rawPath, results[i].html, 'utf-8');
  }
  console.log(`Wrote raw HTML to ${RAW_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
