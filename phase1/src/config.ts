/**
 * Phase 1 config: Groww scheme URLs and optional supplied links.
 * statement_download_url and capital_gains_statement_url can be set here or left null.
 */

export const GROWW_SCHEME_URLS: readonly string[] = [
  'https://groww.in/mutual-funds/hdfc-equity-fund-direct-growth',
  'https://groww.in/mutual-funds/hdfc-small-cap-fund-direct-growth',
  'https://groww.in/mutual-funds/hdfc-large-and-mid-cap-fund-direct-growth',
  'https://groww.in/mutual-funds/hdfc-gold-etf-fund-of-fund-direct-plan-growth',
  'https://groww.in/mutual-funds/hdfc-silver-etf-fof-direct-growth',
] as const;

/**
 * Supplied links used when not found on the page.
 * HDFC SID: official scheme documents; CAMS: RTA for HDFC MF – statements and capital gains.
 */
export const SUPPLIED_LINKS: Record<
  string,
  {
    factsheet_url?: string | null;
    statement_download_url?: string | null;
    capital_gains_statement_url?: string | null;
  }
> = {
  'https://groww.in/mutual-funds/hdfc-equity-fund-direct-growth': {
    factsheet_url: 'https://www.hdfcfund.com/investor-services/fund-documents/sid',
    statement_download_url: 'https://www.camsonline.com/Investors/Statements',
    capital_gains_statement_url: 'https://www.camsonline.com/Investors/Statements/Capital-Gain&Capital-Loss-statement',
  },
  'https://groww.in/mutual-funds/hdfc-small-cap-fund-direct-growth': {
    factsheet_url: 'https://www.hdfcfund.com/investor-services/fund-documents/sid',
    statement_download_url: 'https://www.camsonline.com/Investors/Statements',
    capital_gains_statement_url: 'https://www.camsonline.com/Investors/Statements/Capital-Gain&Capital-Loss-statement',
  },
  'https://groww.in/mutual-funds/hdfc-large-and-mid-cap-fund-direct-growth': {
    factsheet_url: 'https://www.hdfcfund.com/investor-services/fund-documents/sid',
    statement_download_url: 'https://www.camsonline.com/Investors/Statements',
    capital_gains_statement_url: 'https://www.camsonline.com/Investors/Statements/Capital-Gain&Capital-Loss-statement',
  },
  'https://groww.in/mutual-funds/hdfc-gold-etf-fund-of-fund-direct-plan-growth': {
    factsheet_url: 'https://www.hdfcfund.com/investor-services/fund-documents/sid',
    statement_download_url: 'https://www.camsonline.com/Investors/Statements',
    capital_gains_statement_url: 'https://www.camsonline.com/Investors/Statements/Capital-Gain&Capital-Loss-statement',
  },
  'https://groww.in/mutual-funds/hdfc-silver-etf-fof-direct-growth': {
    factsheet_url: 'https://www.hdfcfund.com/investor-services/fund-documents/sid',
    statement_download_url: 'https://www.camsonline.com/Investors/Statements',
    capital_gains_statement_url: 'https://www.camsonline.com/Investors/Statements/Capital-Gain&Capital-Loss-statement',
  },
};

export const SCRAPER = {
  /** Delay in ms between opening each scheme page */
  delayBetweenPagesMs: 2000,
  /** Timeout for page load (ms) */
  pageLoadTimeoutMs: 30000,
  /** User-Agent sent with requests */
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
} as const;
