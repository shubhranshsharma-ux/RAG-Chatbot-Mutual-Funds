/**
 * Normalizes raw scraped data into SchemeRecord with source URL for citation.
 */

import { SchemeRecord, RawPageData } from './types';
import { SUPPLIED_LINKS } from './config';
import { ScrapeResult } from './scraper';

function normalizePlanType(v: string): 'Direct' | 'Regular' {
  return /Direct/i.test(v) ? 'Direct' : 'Regular';
}

function normalizeOption(v: string): 'Growth' | 'IDCW' {
  return /Growth/i.test(v) ? 'Growth' : 'IDCW';
}

/**
 * Builds a SchemeRecord from a scrape result.
 * Ensures source_groww_url is set so every answer can return the correct URL.
 */
export function parseToRecord(result: ScrapeResult): SchemeRecord {
  const { source_groww_url, raw } = result;
  const supplied = SUPPLIED_LINKS[source_groww_url] || {};
  const now = new Date().toISOString();

  const r = raw as RawPageData;
  return {
    scheme_name: r.scheme_name || 'Unknown',
    amc: r.amc || 'HDFC Mutual Fund',
    category: r.category || 'Equity',
    sub_category: r.sub_category || '',
    plan_type: normalizePlanType(r.plan_type),
    option: normalizeOption(r.option),
    expense_ratio: r.expense_ratio || '',
    exit_load: r.exit_load || '',
    min_sip: r.min_sip || '',
    min_lumpsum: r.min_lumpsum || '',
    lock_in: r.lock_in || 'None',
    risk_level: r.risk_level || '',
    benchmark: r.benchmark || '',
    fund_manager: r.fund_manager || '',
    launch_date: r.launch_date || '',
    official_scheme_url: source_groww_url,
    factsheet_url: supplied.factsheet_url ?? r.factsheet_url ?? null,
    statement_download_url: supplied.statement_download_url ?? r.statement_download_url ?? null,
    capital_gains_statement_url: supplied.capital_gains_statement_url ?? r.capital_gains_statement_url ?? null,
    source_groww_url,
    last_scraped_at: now,
  };
}

/**
 * Converts all scrape results to SchemeRecord[].
 */
export function parseAll(results: ScrapeResult[]): SchemeRecord[] {
  return results.map(parseToRecord);
}
