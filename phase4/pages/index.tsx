import Head from 'next/head';
import Image from 'next/image';
import { useState, useCallback, useEffect } from 'react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
const CHAT_URL = `${BACKEND_URL}/chat`;
const HEALTH_URL = `${BACKEND_URL}/health`;

const EXAMPLE_QUESTIONS = [
  'What is the expense ratio of HDFC Flexi Cap Fund?',
  'What is the exit load for this scheme?',
  'How do I download my capital gains statement?',
];

type Message = {
  role: 'user' | 'assistant';
  content: string;
  source_url?: string | null;
  last_updated?: string | null;
};

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendOk, setBackendOk] = useState<boolean | null>(null);

  const ask = useCallback(async (question: string) => {
    const q = question.trim();
    if (!q) return;

    setError(null);
    setMessages((prev) => [...prev, { role: 'user', content: q }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || 'Request failed.');
        setMessages((prev) => prev.slice(0, -1));
        return;
      }

      if (!data.success) {
        setError(data?.error || 'Unknown error.');
        setMessages((prev) => prev.slice(0, -1));
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer ?? '',
          source_url: data.source_url ?? null,
          last_updated: data.last_updated ?? null,
        },
      ]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not reach the backend.';
      setError(msg);
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  }, []);

  const checkBackend = useCallback(async () => {
    try {
      const res = await fetch(HEALTH_URL, { method: 'GET' });
      setBackendOk(res.ok);
    } catch {
      setBackendOk(false);
    }
  }, []);

  useEffect(() => {
    checkBackend();
  }, [checkBackend]);

  return (
    <>
      <Head>
        <title>Mutual Fund Facts Assistant</title>
        <meta name="description" content="Ask factual questions about HDFC schemes. Facts-only. No investment advice." />
      </Head>
      <main className="container">
        <header className="header">
          <div className="logoWrap">
            <Image
              src="/logo.png"
              alt="HDFC Mutual Fund"
              width={180}
              height={54}
              className="logo"
              unoptimized
            />
          </div>
          <h1 className="greeting">Hi there!</h1>
          <p className="greetingSub">Can I help you?</p>
          <p className="caption">Facts-only. No investment advice.</p>

          {backendOk === false && (
            <div className="warning">
              Backend is not reachable. Ensure Phase 3 is running or set{' '}
              <code>NEXT_PUBLIC_BACKEND_URL</code> to your deployed API URL.
            </div>
          )}

          <h2 className="sectionHeading">Try asking:</h2>
          <div className="promptGrid">
            {EXAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                className="exampleBtn"
                onClick={() => ask(q)}
                disabled={loading}
              >
                {q}
              </button>
            ))}
          </div>
        </header>

        <div className="messages">
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}${msg.role === 'assistant' ? ' assistant-message' : ''}`}>
              {msg.role === 'assistant' ? (
                <>
                  <p className="answer-text">{msg.content}</p>
                  {msg.source_url && (
                    <div className="answer-meta">
                      <a className="source-link" href={msg.source_url} target="_blank" rel="noopener noreferrer">
                        Source
                      </a>
                      {msg.last_updated && (
                        <div className="last-updated">Last updated from sources: {msg.last_updated}</div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="messageContent">{msg.content}</div>
              )}
            </div>
          ))}
        </div>

        {loading && <p className="loading">Fetching answer…</p>}
        {error && <p className="error">{error}</p>}

        <div className="formWrap">
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <input
              type="text"
              className="input"
              placeholder="Ask any questions"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              aria-label="Ask a question"
            />
            <button
              type="submit"
              className="sendBtn"
              disabled={loading || !input.trim()}
              aria-label="Send"
            >
              <SendIcon />
            </button>
          </form>
          <p className="piiNote">
            Do not share PAN, Aadhaar, account numbers, OTPs, email or phone.
          </p>
        </div>
      </main>
    </>
  );
}
