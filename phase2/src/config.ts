/**
 * Phase 2 config: loads .env and exposes Groq API key and model.
 * API key is read from GROQ_API_KEY (store in .env at repo root or here).
 */

import * as path from 'path';
import { config as loadEnv } from 'dotenv';

// Load .env from repo root (parent of phase2) or current working directory
loadEnv({ path: path.resolve(__dirname, '../../.env') });
loadEnv({ path: path.resolve(process.cwd(), '.env') });

export const GROQ_API_KEY: string = process.env.GROQ_API_KEY ?? '';
export const GROQ_MODEL: string =
  process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile';

export function isGroqConfigured(): boolean {
  return Boolean(GROQ_API_KEY);
}
