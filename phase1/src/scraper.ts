/**
 * Playwright scraper: fetches each Groww scheme page and extracts structured data.
 * Uses in-page evaluation to read DOM and build a raw payload for the parser.
 */

import { chromium, Browser, Page } from 'playwright';
import { GROWW_SCHEME_URLS, SCRAPER } from './config';
import { RawPageData } from './types';

const DELAY_MS = SCRAPER.delayBetweenPagesMs;
const TIMEOUT_MS = SCRAPER.pageLoadTimeoutMs;

/**
 * Extracts raw datapoints from the current page via DOM and text.
 * Must be self-contained (no outer references) for page.evaluate().
 */
function extractFromPage(): RawPageData {
  const getText = (el: Element | null): string =>
    el ? (el.textContent || '').trim() : '';

  const h1 = document.querySelector('h1');
  const schemeName = getText(h1) || '';

  const bodyText = document.body?.innerText || '';

  // Expense ratio
  const expenseMatch = bodyText.match(/Expense ratio\s*[\s\S]*?(\d+\.?\d*%)/i);
  const expense_ratio = expenseMatch ? expenseMatch[1] : '';

  // Exit load: extract numerical rule e.g. "1% if redeemed within 1 year" or "1%, if redeemed within 15 days"
  const exitLoadSection = bodyText.match(
    /Exit load[^\n]*\n\s*([^\n]+(?:\n\s*\d{2}\s+\w+\s+\d{4})?)/i
  );
  const exitLoadFromSection = exitLoadSection
    ? exitLoadSection[1].replace(/\s*\d{2}\s+\w+\s+\d{4}\s*$/, '').trim()
    : '';
  const exitLoadFromAbout = bodyText.match(/Exit load of ([^.;]+?)(?:[.;]|$)/i);
  const exitLoadNumeric = bodyText.match(/(\d+\.?\d*%)\s*(?:,|)\s*if redeemed within ([^.;]+?)(?:\.|;|$)/i);
  const exit_load =
    exitLoadFromSection ||
    (exitLoadFromAbout ? exitLoadFromAbout[1].trim() : '') ||
    (exitLoadNumeric ? `${exitLoadNumeric[1]} if redeemed within ${exitLoadNumeric[2].trim()}` : '');

  // Min SIP / Lumpsum
  const minSipMatch =
    bodyText.match(/Min\.?\s*for\s*SIP\s*[^\d]*(\d+)/i) ||
    bodyText.match(/Minimum SIP Investment is set to ₹?(\d+)/i);
  const min_sip = minSipMatch ? `₹${minSipMatch[1]}` : '';

  const minLumpMatch =
    bodyText.match(/Min\.?\s*for\s*1st investment\s*[^\d]*(\d+)/i) ||
    bodyText.match(/Minimum Lumpsum Investment is ₹?(\d+)/i);
  const min_lumpsum = minLumpMatch ? `₹${minLumpMatch[1]}` : '';

  // Lock-in
  const lockInMatch = bodyText.match(
    /(?:lock[- ]?in|lock[- ]?in period)\s*[:\s]*(\d+\s*year|None)/i
  );
  const lock_in = lockInMatch ? lockInMatch[1] : 'None';

  // Risk
  const riskMatch =
    bodyText.match(/rated\s+([^.]*?risk)\./i) ||
    bodyText.match(/(Very High|High|Moderate|Low)\s+Risk/i);
  const risk_level = riskMatch ? riskMatch[1].trim() : '';

  // Benchmark
  const benchMatch =
    bodyText.match(/Fund benchmark\s*([^\n]+)/i) ||
    bodyText.match(/\bbenchmark\s*([^\n]+)/i);
  const benchmark = benchMatch ? benchMatch[1].trim() : '';

  // Category / sub_category from body or scheme name
  const catMatch = bodyText.match(/\b(Equity|Debt|Commodities|Hybrid|Solution)\b/);
  const category = catMatch ? catMatch[1] : '';
  let sub_category = '';
  const subMatch = bodyText.match(
    /(?:Equity|Debt|Commodities)\s*\n\s*([^\n]+?)(?=\s*\n|Very High|High|Moderate|Low)/m
  );
  if (subMatch) sub_category = subMatch[1].trim();
  if (!sub_category && /Small Cap|SmallCap/i.test(schemeName)) sub_category = 'Small Cap';
  if (!sub_category && /Large and Mid|Large & Mid/i.test(schemeName)) sub_category = 'Large & MidCap';
  if (!sub_category && /Flexi Cap|FlexiCap|equity-fund/i.test(schemeName)) sub_category = 'Flexi Cap';
  if (!sub_category && /Gold/i.test(schemeName)) sub_category = 'Gold';
  if (!sub_category && /Silver/i.test(schemeName)) sub_category = 'Silver';

  // Fund manager
  const fmMatch = bodyText.match(
    /([A-Za-z\s]+)\s+is the Current Fund Manager of/i
  );
  const fund_manager = fmMatch ? fmMatch[1].trim() : '';

  // Launch date
  const launchMatch = bodyText.match(
    /made available to investors on\s+(\d{1,2}\s+\w+\s+\d{4})/i
  );
  const launch_date = launchMatch ? launchMatch[1].trim() : '';

  // AMC
  const amcMatch = bodyText.match(
    /(?:launched by|from)\s+([^\n.]+(?:Mutual Fund|AMC)?)/i
  );
  const amc = amcMatch ? amcMatch[1].trim() : 'HDFC Mutual Fund';

  // Plan type and option from scheme name
  const plan_type = /Direct/i.test(schemeName) ? 'Direct' : 'Regular';
  const option = /Growth/i.test(schemeName) ? 'Growth' : 'IDCW';

  // Scrape links for factsheet, statement download, capital gains (from same page)
  const base = document.location.href;
  let factsheet_url: string | null = null;
  let statement_download_url: string | null = null;
  let capital_gains_statement_url: string | null = null;
  const links = Array.from(document.querySelectorAll('a[href]'));
  for (const link of links) {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || /^javascript:/i.test(href)) continue;
    let absolute: string;
    try {
      absolute = new URL(href, base).href;
    } catch {
      continue;
    }
    const text = (link.textContent || '').trim().toLowerCase();
    const combined = (text + ' ' + absolute).toLowerCase();
    // Factsheet: require link text or path to mention fact sheet / SID / scheme info (avoid generic AMC homepage)
    if (!factsheet_url && /factsheet|fact\s*sheet|sid|scheme\s*information\s*document|scheme\s*info/i.test(combined)) {
      if (/\.pdf$/i.test(absolute) || /factsheet|sid|scheme.?info|fact.?sheet/i.test(absolute) || /fact\s*sheet|sid|scheme\s*information/i.test(text)) {
        factsheet_url = absolute;
      }
    }
    // Statement download: exclude capital-gains-only links
    if (!statement_download_url && /statement|account\s*statement|download\s*statement|consolidated|cas\b/i.test(combined)) {
      if (!/capital\s*gain|cgt\b/i.test(combined)) statement_download_url = absolute;
    }
    if (!capital_gains_statement_url && /capital\s*gain|cgt|tax\s*statement/i.test(combined)) {
      capital_gains_statement_url = absolute;
    }
  }

  return {
    scheme_name: schemeName,
    amc: amc || 'HDFC Mutual Fund',
    category: category || 'Equity',
    sub_category,
    plan_type,
    option,
    expense_ratio,
    exit_load,
    min_sip,
    min_lumpsum,
    lock_in,
    risk_level,
    benchmark,
    fund_manager,
    launch_date,
    factsheet_url: factsheet_url || undefined,
    statement_download_url: statement_download_url || undefined,
    capital_gains_statement_url: capital_gains_statement_url || undefined,
  };
}

export interface ScrapeResult {
  source_groww_url: string;
  raw: RawPageData;
  html: string;
}

/**
 * Scrapes all configured Groww scheme URLs and returns raw data + HTML per URL.
 */
export async function scrapeAll(): Promise<ScrapeResult[]> {
  const browser: Browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    channel: process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === '1' ? 'chrome' : undefined,
  });

  const results: ScrapeResult[] = [];

  try {
    const context = await browser.newContext({
      userAgent: SCRAPER.userAgent,
      viewport: { width: 1280, height: 720 },
    });

    for (const url of GROWW_SCHEME_URLS) {
      const page: Page = await context.newPage();
      try {
        await page.goto(url, {
          waitUntil: 'domcontentloaded',
          timeout: TIMEOUT_MS,
        });
        await page.waitForSelector('h1', { timeout: 15000 });
        await new Promise((r) => setTimeout(r, 1500));

        const raw = await page.evaluate(extractFromPage);
        const html = await page.content();
        results.push({ source_groww_url: url, raw, html });
      } finally {
        await page.close();
      }
      if (DELAY_MS > 0) {
        await new Promise((r) => setTimeout(r, DELAY_MS));
      }
    }

    await context.close();
  } finally {
    await browser.close();
  }

  return results;
}
