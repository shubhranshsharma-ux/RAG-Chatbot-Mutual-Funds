#!/usr/bin/env node
/**
 * CLI: answer a question via Phase 2 RAG.
 * Usage: npx ts-node src/cli.ts "What is the expense ratio of HDFC Small Cap?"
 *    or: npm run ask -- "What is the minimum SIP for HDFC Flexi Cap?"
 */

import { answerQuestion } from './rag';

async function main(): Promise<void> {
  const question = process.argv.slice(2).join(' ').trim();
  if (!question) {
    console.error('Usage: npm run ask -- "Your question here"');
    process.exit(1);
  }
  try {
    const { answer, source_url } = await answerQuestion(question);
    console.log(answer);
    console.log('\nSource:', source_url);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

main();
