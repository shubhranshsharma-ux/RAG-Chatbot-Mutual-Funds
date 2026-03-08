/**
 * Phase 3: Chat API backend. Exposes Phase 2 RAG as POST /chat.
 * Streamlit (or any client) can call this API. No PII logged or stored.
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');

// Phase 2 RAG (must run from repo: npm run build in phase2 first)
const phase2Path = path.resolve(__dirname, '../phase2/dist');
const { answerQuestion } = require(path.join(phase2Path, 'rag.js'));

const app = express();
// PORT is set by the host (e.g. Railway) in production; default 3000 for local.
const PORT = process.env.PORT != null ? Number(process.env.PORT) : 3000;

// Streamlit and other frontends may call from different origin
app.use(cors());
app.use(express.json());

/**
 * GET / – so opening the backend URL does not 404; points users to the frontend.
 */
app.get('/', (req, res) => {
  res.json({
    service: 'rag-mf-phase3',
    message: 'Backend API. Use the frontend app to chat.',
    endpoints: { health: 'GET /health', chat: 'POST /chat' },
  });
});

/**
 * GET /health – for Streamlit/deployment to check backend is up.
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'rag-mf-phase3' });
});

/**
 * POST /chat – single question, returns answer + source_url.
 * Body: { "question": "Expense ratio of HDFC Small Cap?" }
 * Response: { "answer": "...", "source_url": "..." }
 * Do not log or store question content (PII constraint).
 */
app.post('/chat', async (req, res) => {
  const question = req.body && typeof req.body.question === 'string'
    ? req.body.question.trim()
    : '';

  if (!question) {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid body. Send { "question": "your question" }.',
    });
  }

  try {
    const { answer, source_url, last_updated } = await answerQuestion(question);
    res.json({
      success: true,
      answer,
      source_url: source_url ?? '',
      last_updated: last_updated ?? undefined,
    });
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to generate answer. Please try again.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`Phase 3 API running at http://localhost:${PORT}`);
  console.log('  GET  /health  – health check');
  console.log('  POST /chat    – body: { "question": "..." }');
});
