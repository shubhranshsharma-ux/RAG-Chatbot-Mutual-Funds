/**
 * Groq API client for RAG answer generation.
 * Uses GROQ_API_KEY from .env (loaded via config).
 */

import Groq from 'groq-sdk';
import { GROQ_API_KEY, GROQ_MODEL, isGroqConfigured } from './config';

const SYSTEM_PROMPT = `You are a factual FAQ assistant for HDFC Mutual Fund schemes on Groww. You only answer from the provided context. Do not give investment advice. Keep answers to 3 sentences or fewer. Always state exact numerical figures from the context (e.g. 0.74%, ₹100, 1% if redeemed within 1 year). Do not give vague answers like "is exit load" or repeat the field name without the value. For each scheme mentioned, include its specific number or value. Do not compute or compare returns; for performance questions cite only the factsheet. End with exactly one source line: "Source: [URL]" where [URL] is the source link provided.`;

export interface GenerateAnswerInput {
  /** Retrieved context (e.g. scheme facts or chunk text) */
  context: string;
  /** The single source URL to cite in the answer */
  sourceUrl: string;
  /** User's question */
  question: string;
}

/**
 * Generates a short factual answer from context and appends the source URL.
 * Uses Groq API; requires GROQ_API_KEY in .env.
 */
export async function generateAnswer(input: GenerateAnswerInput): Promise<string> {
  if (!isGroqConfigured()) {
    throw new Error('GROQ_API_KEY is not set. Add it to your .env file.');
  }

  const client = new Groq({ apiKey: GROQ_API_KEY });

  const userContent = `Context:\n${input.context}\n\nQuestion: ${input.question}\n\nAnswer using only the context above. End with: Source: ${input.sourceUrl}`;

  const completion = await client.chat.completions.create({
    model: GROQ_MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ],
    max_tokens: 512,
    temperature: 0.2,
  });

  const content = completion.choices[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Groq API returned empty content');
  }

  return content;
}
