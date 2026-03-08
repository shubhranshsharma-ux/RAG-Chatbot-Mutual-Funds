#!/usr/bin/env node
/**
 * Test script for Phase 3 backend after deployment (e.g. on Railway).
 * Usage: node scripts/test-backend.js <BACKEND_URL>
 * Example: node scripts/test-backend.js https://your-app.railway.app
 * Or: npm run test:backend -- https://your-app.railway.app
 */

const BACKEND_URL = process.argv[2] || process.env.BACKEND_URL || 'http://localhost:3000';
const base = BACKEND_URL.replace(/\/$/, '');

async function testBackend() {
  console.log('Testing backend at:', base);
  console.log('');

  let passed = 0;
  let failed = 0;

  // 1. GET /health
  try {
    const healthRes = await fetch(`${base}/health`);
    const healthData = await healthRes.json();
    if (healthRes.ok && healthData && healthData.status === 'ok') {
      console.log('✓ GET /health – OK');
      passed++;
    } else {
      console.log('✗ GET /health – unexpected response:', healthRes.status, healthData);
      failed++;
    }
  } catch (e) {
    console.log('✗ GET /health – failed:', e.message);
    failed++;
  }

  // 2. GET /
  try {
    const rootRes = await fetch(base);
    const rootData = await rootRes.json();
    if (rootRes.ok && rootData && rootData.service === 'rag-mf-phase3') {
      console.log('✓ GET / – OK');
      passed++;
    } else {
      console.log('✗ GET / – unexpected response:', rootRes.status, rootData);
      failed++;
    }
  } catch (e) {
    console.log('✗ GET / – failed:', e.message);
    failed++;
  }

  // 3. POST /chat
  try {
    const chatRes = await fetch(`${base}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'What is the expense ratio of HDFC Small Cap Fund Direct Growth?' }),
    });
    const chatData = await chatRes.json();
    if (chatRes.ok && chatData && chatData.success && typeof chatData.answer === 'string') {
      console.log('✓ POST /chat – OK (answer length:', chatData.answer.length, 'chars)');
      passed++;
    } else {
      console.log('✗ POST /chat – unexpected response:', chatRes.status, chatData);
      failed++;
    }
  } catch (e) {
    console.log('✗ POST /chat – failed:', e.message);
    failed++;
  }

  console.log('');
  console.log('Result:', passed, 'passed,', failed, 'failed');
  process.exit(failed > 0 ? 1 : 0);
}

testBackend();
