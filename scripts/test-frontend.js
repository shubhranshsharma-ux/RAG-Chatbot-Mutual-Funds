#!/usr/bin/env node
/**
 * Test script for Phase 4 frontend after deployment on Vercel.
 * Usage: node scripts/test-frontend.js <FRONTEND_URL> [BACKEND_URL]
 * Example: node scripts/test-frontend.js https://your-app.vercel.app
 * Or: npm run test:frontend -- https://your-app.vercel.app
 * Optional BACKEND_URL is only used to print a reminder to configure it in Vercel.
 */

const FRONTEND_URL = process.argv[2] || process.env.FRONTEND_URL;
const BACKEND_URL = process.argv[3] || process.env.BACKEND_URL;

if (!FRONTEND_URL) {
  console.error('Usage: node scripts/test-frontend.js <FRONTEND_URL> [BACKEND_URL]');
  console.error('Example: node scripts/test-frontend.js https://your-app.vercel.app https://your-api.railway.app');
  process.exit(1);
}

const base = FRONTEND_URL.replace(/\/$/, '');

async function testFrontend() {
  console.log('Testing frontend at:', base);
  if (BACKEND_URL) console.log('Backend (for reference):', BACKEND_URL);
  console.log('');

  let passed = 0;
  let failed = 0;

  // 1. Frontend page returns 200 and contains expected content
  try {
    const res = await fetch(base, {
      headers: { 'Accept': 'text/html' },
      redirect: 'follow',
    });
    const html = await res.text();
    if (!res.ok) {
      console.log('✗ GET / – status', res.status);
      failed++;
    } else if (!html.includes('Mutual Fund') && !html.includes('mutual fund')) {
      console.log('✗ GET / – page content may be wrong (no "Mutual Fund" text found)');
      failed++;
    } else {
      console.log('✓ GET / – OK (status', res.status + ', page loads)');
      passed++;
    }
  } catch (e) {
    console.log('✗ GET / – failed:', e.message);
    failed++;
  }

  // 2. Health endpoint is not on frontend (optional sanity check)
  try {
    const healthRes = await fetch(`${base}/health`);
    if (healthRes.ok) {
      const t = await healthRes.text();
      if (t.includes('"status"') && t.includes('ok')) {
        console.log('⚠ GET /health – frontend URL might be pointing to backend; ensure FRONTEND_URL is the Vercel app');
      }
    }
  } catch (_) {
    // expected that frontend has no /health
  }

  console.log('');
  console.log('Result:', passed, 'passed,', failed, 'failed');
  if (passed > 0 && !BACKEND_URL) {
    console.log('');
    console.log('Reminder: In Vercel, set NEXT_PUBLIC_BACKEND_URL to your Phase 3 backend URL so the chat works.');
  }
  process.exit(failed > 0 ? 1 : 0);
}

testFrontend();
