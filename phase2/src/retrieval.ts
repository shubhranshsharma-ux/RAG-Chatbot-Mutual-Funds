/**
 * Structured retrieval: map question to scheme(s) and FAQ topic, return context + source URL.
 * In-scope: expense ratio, exit load, min SIP, min lumpsum, lock-in, riskometer, benchmark,
 * statement download, capital gains statement, factsheet.
 */

import { SchemeRecord, RetrievalResult } from './types';

const SCHEME_KEYWORDS: Array<{ keys: string[]; name: string }> = [
  { keys: ['small cap', 'smallcap'], name: 'HDFC Small Cap Fund Direct Growth' },
  { keys: ['large and mid cap', 'large & mid cap', 'large mid cap'], name: 'HDFC Large and Mid Cap Fund Direct Growth' },
  { keys: ['flexi cap', 'flexicap', 'equity fund'], name: 'HDFC Flexi Cap Direct Plan Growth' },
  { keys: ['gold etf', 'gold fof', 'gold fund'], name: 'HDFC Gold ETF Fund of Fund Direct Plan Growth' },
  { keys: ['silver etf', 'silver fof', 'silver fund'], name: 'HDFC Silver ETF FoF Direct Growth' },
];

const TOPIC_MAP: Array<{
  keys: string[];
  field: keyof SchemeRecord;
  label: string;
  useSpecificUrl?: keyof SchemeRecord; // when set, use this URL as source instead of source_groww_url
}> = [
  { keys: ['expense ratio', 'expense ratio of'], field: 'expense_ratio', label: 'Expense ratio' },
  { keys: ['exit load', 'exit load of'], field: 'exit_load', label: 'Exit load' },
  { keys: ['min sip', 'minimum sip', 'sip minimum', 'min. for sip', 'minimum for sip'], field: 'min_sip', label: 'Minimum SIP' },
  { keys: ['min lumpsum', 'minimum lumpsum', 'lumpsum minimum', 'min. for 1st investment'], field: 'min_lumpsum', label: 'Minimum lumpsum' },
  { keys: ['lock-in', 'lock in', 'elss', 'lock in period'], field: 'lock_in', label: 'Lock-in' },
  { keys: ['risk', 'riskometer', 'risk level'], field: 'risk_level', label: 'Riskometer' },
  { keys: ['benchmark'], field: 'benchmark', label: 'Benchmark' },
  { keys: ['statement', 'download statement', 'account statement', 'how to download statement'], field: 'statement_download_url', label: 'Statement download', useSpecificUrl: 'statement_download_url' },
  { keys: ['capital gain', 'capital gains', 'cgt', 'tax statement'], field: 'capital_gains_statement_url', label: 'Capital gains statement', useSpecificUrl: 'capital_gains_statement_url' },
  { keys: ['factsheet', 'fact sheet', 'sid', 'scheme information'], field: 'factsheet_url', label: 'Fact sheet / SID', useSpecificUrl: 'factsheet_url' },
];

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

function findMatchingSchemes(question: string, schemes: SchemeRecord[]): SchemeRecord[] {
  const q = normalize(question);
  const matched: SchemeRecord[] = [];
  for (const { keys, name } of SCHEME_KEYWORDS) {
    if (keys.some((k) => q.includes(k))) {
      const scheme = schemes.find((s) => s.scheme_name === name);
      if (scheme) matched.push(scheme);
    }
  }
  if (matched.length > 0) return matched;
  return schemes;
}

/** Simple definitions for "what is X?" questions. Keys are matched against normalized question. */
export const TERM_DEFINITIONS: Array<{ keys: string[]; definition: string }> = [
  {
    keys: ['expense ratio', 'expense ratios'],
    definition: 'Expense ratio is the annual fee charged by a mutual fund to manage your investment, expressed as a percentage of the fund’s average assets. It covers management fees, administrative costs, and other operating expenses. A lower expense ratio means less of your returns are used to pay fees.',
  },
  {
    keys: ['exit load'],
    definition: 'Exit load is a fee charged by a mutual fund when you redeem (sell) your units within a specified period. For example, "1% if redeemed within 1 year" means you pay 1% of the redemption amount if you withdraw before one year. After the period, exit load is usually zero.',
  },
  {
    keys: ['minimum sip', 'min sip', 'sip minimum', 'minimum for sip'],
    definition: 'Minimum SIP (Systematic Investment Plan) is the smallest amount you can invest at regular intervals (e.g. monthly) in a mutual fund scheme. For example, ₹100 per month is a common minimum. SIP lets you invest in a disciplined way without needing a large lump sum.',
  },
  {
    keys: ['minimum lumpsum', 'min lumpsum', 'lumpsum minimum'],
    definition: 'Minimum lumpsum is the smallest one-time amount you can invest in a mutual fund scheme. For example, ₹100 or ₹500 is often the minimum. Lumpsum is different from SIP, where you invest smaller amounts at regular intervals.',
  },
  {
    keys: ['lock-in', 'lock in', 'lock in period', 'elss'],
    definition: 'Lock-in is a period during which you cannot redeem (withdraw) your mutual fund units. ELSS funds have a 3-year lock-in. Many other equity funds have no lock-in, so you can redeem anytime (subject to exit load, if any).',
  },
  {
    keys: ['riskometer', 'risk level', 'riskometer level'],
    definition: 'Riskometer (or risk level) is a simple indicator of how much risk a mutual fund carries—e.g. Low, Moderate, or Very High. It reflects the volatility and potential for loss. Equity funds are typically Very High risk; debt funds are usually lower risk.',
  },
  {
    keys: ['benchmark'],
    definition: 'A benchmark is an index (e.g. NIFTY 500, BSE SmallCap) that a mutual fund is compared against to measure its performance. If a fund beats its benchmark, it has performed better than the market it tracks. Benchmarks help you judge whether the fund is doing well.',
  },
  {
    keys: ['statement', 'account statement', 'consolidated statement'],
    definition: 'An account statement (or consolidated account statement) is a document that lists your mutual fund holdings, transactions, and current value. You can download it from the fund house or registrar (e.g. CAMS) to track your investments and use for tax or record-keeping.',
  },
  {
    keys: ['capital gain', 'capital gains', 'cgt', 'tax statement'],
    definition: 'Capital gains are the profit you make when you sell mutual fund units. Short-term and long-term gains are taxed differently. A capital gains statement (CGT statement) shows your gains/losses and is used for filing income tax returns. You can download it from the fund registrar.',
  },
  {
    keys: ['factsheet', 'fact sheet', 'sid', 'scheme information document'],
    definition: 'A factsheet (or Scheme Information Document / SID) is the official document that describes a mutual fund scheme—its objective, strategy, risk, expense ratio, past performance, and other key details. It is updated regularly and is the primary source of factual information about the scheme.',
  },
];

/** Matches "what is X?", "what are X?", "define X", "meaning of X", "explain X" */
const DEFINITION_QUESTION = /^(what\s+is|what\s+are|define|meaning\s+of|explain)\s+.+$/i;

function isDefinitionQuestion(question: string): boolean {
  const q = normalize(question);
  if (!DEFINITION_QUESTION.test(q)) return false;
  return TERM_DEFINITIONS.some((t) => t.keys.some((k) => q.includes(k)));
}

/**
 * If the question is asking for a definition of a term (e.g. "what is expense ratio?"), returns the definition text; otherwise null.
 */
export function findDefinition(question: string): string | null {
  if (!isDefinitionQuestion(question)) return null;
  const q = normalize(question);
  for (const term of TERM_DEFINITIONS) {
    if (term.keys.some((k) => q.includes(k))) return term.definition;
  }
  return null;
}

const PERFORMANCE_KEYS = ['return', 'performance', '1y', '3y', '5y', 'nav', 'fund performance', 'returns', 'past return', 'historical'];
/** Require at least one of these so "expense ratio of ... Growth" is not treated as performance (Growth is in scheme names) */
const PERFORMANCE_REQUIRED = /\b(return|performance|returns|1y|3y|5y|nav|past return|historical)\b/i;

/** Keywords that indicate opinion/advice requests; we refuse and point to educational link */
const OPINIONATED_KEYS = ['should i', 'shall i', 'can i buy', 'can i sell', 'should i invest', 'should i buy', 'should i sell', 'is it good to invest', 'recommend', 'best scheme', 'which scheme to buy', 'portfolio', 'advice', 'suggest'];

function isPerformanceQuestion(question: string): boolean {
  const q = normalize(question);
  if (!PERFORMANCE_REQUIRED.test(q)) return false;
  return PERFORMANCE_KEYS.some((k) => q.includes(k));
}

/**
 * Returns true if the question asks for opinion, recommendation, or portfolio advice.
 * Such questions get a polite facts-only refusal and an educational link.
 */
export function isOpinionatedQuestion(question: string): boolean {
  const q = normalize(question);
  return OPINIONATED_KEYS.some((k) => q.includes(k));
}

function findTopic(question: string): typeof TOPIC_MAP[0] | null {
  const q = normalize(question);
  for (const topic of TOPIC_MAP) {
    if (topic.keys.some((k) => q.includes(k))) return topic;
  }
  return null;
}

function buildContext(schemes: SchemeRecord[], topic: typeof TOPIC_MAP[0]): string {
  const parts: string[] = [];
  for (const s of schemes) {
    const value = s[topic.field];
    const urlField = topic.useSpecificUrl ?? null;
    const sourceUrl = urlField && s[urlField] ? String(s[urlField]) : s.source_groww_url;
    if (value != null && value !== '') {
      parts.push(`Scheme: ${s.scheme_name}. ${topic.label}: ${value}. Source URL for this fact: ${sourceUrl}.`);
    }
  }
  if (parts.length === 0) {
    for (const s of schemes) {
      parts.push(`Scheme: ${s.scheme_name}. ${topic.label}: (not available in data).`);
    }
  }
  return parts.join('\n\n');
}

function getSourceUrl(schemes: SchemeRecord[], topic: typeof TOPIC_MAP[0]): string {
  const first = schemes[0];
  if (!first) return '';
  if (topic.useSpecificUrl && first[topic.useSpecificUrl]) {
    return String(first[topic.useSpecificUrl]);
  }
  return first.source_groww_url;
}

/**
 * Retrieves context and source URL for a question using structured lookup.
 * No performance claims: returns/performance questions get factsheet link only.
 * Returns null if the question is out of scope (no FAQ topic detected).
 * Factual topics (expense ratio, exit load, etc.) always take precedence over performance detection.
 */
export function retrieve(question: string, schemes: SchemeRecord[]): RetrievalResult | null {
  if (schemes.length === 0) return null;

  const topic = findTopic(question);
  if (topic) {
    const matchedSchemes = findMatchingSchemes(question, schemes);
    const context = buildContext(matchedSchemes, topic);
    const sourceUrl = getSourceUrl(matchedSchemes, topic);
    const lastScrapedAt = matchedSchemes[0]?.last_scraped_at;
    return { context, sourceUrl, lastScrapedAt };
  }

  if (isPerformanceQuestion(question)) {
    const matched = findMatchingSchemes(question, schemes);
    const first = matched[0];
    const factsheetUrl = first?.factsheet_url ?? schemes[0]?.factsheet_url ?? schemes[0]?.source_groww_url ?? '';
    return {
      context: 'We do not compute or compare returns. For performance data, refer to the official Scheme Information Document (factsheet).',
      sourceUrl: factsheetUrl,
      lastScrapedAt: first?.last_scraped_at ?? schemes[0]?.last_scraped_at,
    };
  }

  return null;
}

/**
 * Checks if the question is in scope (matches at least one FAQ topic or performance → factsheet).
 */
export function isInScope(question: string): boolean {
  return findTopic(question) !== null || isPerformanceQuestion(question);
}
