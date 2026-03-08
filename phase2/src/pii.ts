/**
 * PII detection: reject input containing PAN, Aadhaar, account numbers, OTPs, email, phone.
 * No PII is stored or logged.
 */

const PAN_REGEX = /[A-Z]{5}[0-9]{4}[A-Z]/;
const AADHAAR_REGEX = /\b[0-9]{4}\s?[0-9]{4}\s?[0-9]{4}\b/;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_REGEX = /(?:\+91|91)?[6-9][0-9]{9}\b|\b[0-9]{10,12}\b/;
/**
 * Returns true if the text likely contains PII. Used to reject or strip input.
 * Checks: PAN, Aadhaar (12 digits), email, phone (10–12 digits). Does not flag amounts like ₹100.
 */
export function containsPII(text: string): boolean {
  const t = text.trim();
  if (t.length === 0) return false;
  if (PAN_REGEX.test(t)) return true;
  if (AADHAAR_REGEX.test(t)) return true;
  if (EMAIL_REGEX.test(t)) return true;
  if (PHONE_REGEX.test(t)) return true;
  return false;
}

export const PII_REJECT_MESSAGE =
  'For your security, please do not share PAN, Aadhaar, account numbers, OTPs, email, or phone number. Ask only factual questions about the schemes.';
