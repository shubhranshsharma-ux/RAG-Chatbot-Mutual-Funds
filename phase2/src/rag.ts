/**
 * RAG orchestration: retrieval + Groq generation. One answer, one source URL.
 * Enforces: no PII, no performance claims, ≤3 sentences, "Last updated from sources".
 */

import { loadSchemes } from './schemes';
import { retrieve, isOpinionatedQuestion, findDefinition } from './retrieval';
import { generateAnswer } from './llm';
import { containsPII, PII_REJECT_MESSAGE } from './pii';
import { AnswerResult } from './types';

/** Link shown when refusing opinion/portfolio questions (facts-only, no advice). */
export const EDUCATIONAL_LINK = 'https://groww.in/mutual-funds';

const COVERAGE_QUESTION = /\b(which|what|list of|name of)\s+(mutual\s+)?(funds?|schemes?)\b|\b(mutual\s+)?funds?\s+(do\s+you\s+)?cover\b|\bschemes?\s+(do\s+you\s+)?cover\b/i;

const OUT_OF_SCOPE_MESSAGE =
  'I only answer factual FAQs about these HDFC schemes: expense ratio, exit load, minimum SIP, minimum lumpsum, lock-in, riskometer, benchmark, and how to download statements or capital gains. Please ask about one of these topics for the schemes on Groww.';

const OPINIONATED_REFUSAL_MESSAGE =
  'I only provide factual information (e.g. expense ratio, exit load, minimum SIP, lock-in, riskometer, how to download statements). I do not give investment advice or recommendations. For learning about mutual funds, see the link below.';

const PERFORMANCE_CANNED_PREFIX = 'We do not compute or compare returns.';

function formatLastUpdated(lastScrapedAt?: string): string {
  if (!lastScrapedAt) return 'see source link.';
  try {
    const d = new Date(lastScrapedAt);
    if (Number.isNaN(d.getTime())) return 'see source link.';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + '.';
  } catch {
    return 'see source link.';
  }
}

/**
 * Answers a user question using Phase 1 data and Groq. Returns one source URL per answer.
 * Rejects PII; for performance/returns questions returns factsheet link only. Appends "Last updated from sources".
 */
export async function answerQuestion(question: string): Promise<AnswerResult> {
  if (containsPII(question)) {
    return {
      answer: PII_REJECT_MESSAGE,
      source_url: '', // No source for questions we do not answer
    };
  }

  const schemes = loadSchemes();

  if (isOpinionatedQuestion(question)) {
    return {
      answer: OPINIONATED_REFUSAL_MESSAGE,
      source_url: '', // No source for questions we do not answer
    };
  }

  if (COVERAGE_QUESTION.test(question.trim()) && schemes.length > 0) {
    const names = schemes.map((s) => s.scheme_name).join(', ');
    const answer = `I cover these ${schemes.length} HDFC schemes on Groww: ${names}. You can ask about expense ratio, exit load, minimum SIP, and other factual details for any of them.`;
    const latestScraped = schemes.reduce((latest, s) => {
      const t = s.last_scraped_at ? new Date(s.last_scraped_at).getTime() : 0;
      return t > latest ? t : latest;
    }, 0);
    const lastUpdatedStr = latestScraped
      ? formatLastUpdated(new Date(latestScraped).toISOString())
      : undefined;
    return {
      answer,
      source_url: EDUCATIONAL_LINK,
      last_updated: lastUpdatedStr,
    };
  }

  const definition = findDefinition(question);
  if (definition) {
    return {
      answer: definition,
      source_url: EDUCATIONAL_LINK,
      last_updated: undefined,
    };
  }

  const result = retrieve(question, schemes);

  if (!result) {
    return {
      answer: OUT_OF_SCOPE_MESSAGE,
      source_url: '', // No source for out-of-scope questions
    };
  }

  const lastUpdatedStr = formatLastUpdated(result.lastScrapedAt);

  if (result.context.startsWith(PERFORMANCE_CANNED_PREFIX)) {
    return {
      answer: result.context,
      source_url: '', // No source for performance non-answer
      last_updated: undefined,
    };
  }

  const answer = await generateAnswer({
    context: result.context,
    sourceUrl: result.sourceUrl,
    question,
  });

  const trimmed = answer.trimEnd();
  const sourceLine = ` Source: ${result.sourceUrl}`;
  let answerOnly = trimmed;
  if (trimmed.endsWith(sourceLine)) {
    answerOnly = trimmed.slice(0, -sourceLine.length).trimEnd();
  } else {
    answerOnly = trimmed.replace(/\s*Source:\s*https?:\S+\.?\s*$/i, '').trimEnd();
  }

  return {
    answer: answerOnly,
    source_url: result.sourceUrl,
    last_updated: lastUpdatedStr,
  };
}
