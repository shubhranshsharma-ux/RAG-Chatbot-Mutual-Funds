/**
 * Phase 2: Scheme record shape (matches Phase 1 output).
 * Used for structured retrieval; source_groww_url is the citation URL.
 */

export interface SchemeRecord {
  scheme_name: string;
  amc: string;
  category: string;
  sub_category: string;
  plan_type: string;
  option: string;
  expense_ratio: string;
  exit_load: string;
  min_sip: string;
  min_lumpsum: string;
  lock_in: string;
  risk_level: string;
  benchmark: string;
  fund_manager: string;
  launch_date: string;
  official_scheme_url: string;
  factsheet_url: string | null;
  statement_download_url: string | null;
  capital_gains_statement_url: string | null;
  source_groww_url: string;
  last_scraped_at: string;
}

export interface RetrievalResult {
  context: string;
  sourceUrl: string;
  /** ISO date from last scrape; used for "Last updated from sources" */
  lastScrapedAt?: string;
}

export interface AnswerResult {
  answer: string;
  source_url: string;
  /** Display string for "Last updated from sources" (only when source is shown) */
  last_updated?: string;
}
