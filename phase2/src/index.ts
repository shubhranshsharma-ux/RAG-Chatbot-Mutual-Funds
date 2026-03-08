/**
 * Phase 2 exports: RAG pipeline (retrieval + Groq generation).
 */

export { answerQuestion } from './rag';
export { loadSchemes } from './schemes';
export { retrieve, isInScope } from './retrieval';
export { generateAnswer } from './llm';
export type { GenerateAnswerInput } from './llm';
export type { SchemeRecord, RetrievalResult, AnswerResult } from './types';
export { GROQ_API_KEY, GROQ_MODEL, isGroqConfigured } from './config';
