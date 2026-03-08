/**
 * Phase 1: Structured record for each HDFC scheme scraped from Groww.
 * Every field is tied to source_groww_url for citation in later phases.
 */

export interface SchemeRecord {
  /** Scheme identity */
  scheme_name: string;
  amc: string;
  category: string;
  sub_category: string;
  plan_type: 'Direct' | 'Regular';
  option: 'Growth' | 'IDCW';

  /** Investment rules */
  expense_ratio: string;
  exit_load: string;
  min_sip: string;
  min_lumpsum: string;
  lock_in: string;

  /** Risk and benchmark */
  risk_level: string;
  benchmark: string;

  /** Fund metadata */
  fund_manager: string;
  launch_date: string;

  /** Links (supplied or from page) */
  official_scheme_url: string;
  factsheet_url: string | null;
  statement_download_url: string | null;
  capital_gains_statement_url: string | null;

  /** System metadata – used to return correct URL for every answer */
  source_groww_url: string;
  last_scraped_at: string;
}

/** Raw scraped payload from a single page (before normalization) */
export interface RawPageData {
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
  factsheet_url?: string | null;
  statement_download_url?: string | null;
  capital_gains_statement_url?: string | null;
  [key: string]: string | undefined | null;
}
