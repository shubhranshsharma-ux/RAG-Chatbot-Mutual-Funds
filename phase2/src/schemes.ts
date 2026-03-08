/**
 * Loads Phase 1 scheme data from hdfc_schemes.json.
 */

import * as fs from 'fs';
import * as path from 'path';
import { SchemeRecord } from './types';

const DEFAULT_PATH = path.resolve(__dirname, '../../phase1/data/hdfc_schemes.json');

/**
 * Resolves path to hdfc_schemes.json: env SCHEMES_JSON_PATH, or repo root phase1/data, or cwd.
 */
function getSchemesPath(): string {
  const envPath = process.env.SCHEMES_JSON_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;
  if (fs.existsSync(DEFAULT_PATH)) return DEFAULT_PATH;
  const cwdPath = path.resolve(process.cwd(), 'phase1/data/hdfc_schemes.json');
  if (fs.existsSync(cwdPath)) return cwdPath;
  return DEFAULT_PATH;
}

/**
 * Loads scheme records from Phase 1 JSON. Throws if file missing or invalid.
 */
export function loadSchemes(): SchemeRecord[] {
  const filePath = getSchemesPath();
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Scheme data not found at ${filePath}. Run Phase 1 scraper first: cd phase1 && npm run scrape`
    );
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  const data = JSON.parse(raw) as unknown;
  if (!Array.isArray(data)) {
    throw new Error(`Invalid scheme data: expected array at ${filePath}`);
  }
  return data as SchemeRecord[];
}
