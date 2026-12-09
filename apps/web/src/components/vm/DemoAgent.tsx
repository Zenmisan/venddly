import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import { api } from '../../api';
import { ApiError } from '../../api/client';

const TRIGGER_DELAY = 45000; // 45 seconds idle trigger (VendorMind)
type Turn = { role: 'user' | 'assistant'; content: string };

const GREETING: Turn = {
  role: 'assistant',
  content: 'Hi, still reading? Try the AI as a customer would. I am the assistant for GlowSkin Lagos, a sample store on Venddly. Ask me about a product, a price or delivery.',
};

/**
 * VendorMind's landing "try the agent" widget, on Venddly's public demo chat (#27):
 * POST /public/demo-chat answers as a sample store. Limits come back as friendly 429 messages.
 */
export default function DemoAgent() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [messages, setMessages] = useState<Turn[]>([GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShown(true);
      setOpen(true);
    }, TRIGGER_DELAY);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userText = input.trim().slice(0, 500);
    const updated: Turn[] = [...messages, { role: 'user', content: userText }];
    setMessages(updated);
    setInput('');
    setLoading(true);
    try {
      // The greeting is ours, not the model's, so it is not sent.
      const res = await api.post<{ reply: string }>('/public/demo-chat', { messages: updated.slice(1) });
      setMessages([...updated, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      const msg =
        err instanceof ApiError && (err.status === 429 || err.status === 400) && err.message
          ? err.message
          : 'The demo could not reply just now. Try again in a moment, or create a free store to test with your own products.';
      setMessages([...updated, { role: 'assistant', content: msg }]);
    } finally {
      setLoading(false);
    }
  };

  if (!shown) return null;

  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999, fontFamily: 'var(--font-sans, sans-serif)' }}>
      {!open ? (
        <button
          type="button"
          aria-label="Open the demo chat"
          onClick={() => setOpen(true)}
          style={{
            width: '56px', height: '56px', borderRadius: '50%',
            background: '#25D366', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', boxShadow: '0 8px 24px rgba(37,211,102,0.4)',
            transition: 'transform 0.2s ease',
          }}
          className="hover:scale-105"
        >
          <MessageCircle size={26} />
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="Venddly demo chat"
          // Lenis (landing page smooth scroll) otherwise eats wheel and touch scrolling inside the chat.
          data-lenis-prevent
          style={{
            width: 'min(340px, calc(100vw - 48px))', background: 'var(--surface, #161b22)', borderRadius: '16px',
            boxShadow: '0 12px 40px rgba(0,0,0,0.5)', border: '1px solid var(--border-subtle, #30363d)',
            overflow: 'hidden', display: 'flex', flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div style={{ background: 'linear-gradient(135deg, #075E54 0%, #128C7E 100%)', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: '15px' }}>G</div>
              <div>
                <div style={{ color: '#fff', fontSize: '14px', fontWeight: 700 }}>GlowSkin Lagos</div>
                <div style={{ color: '#90EE90', fontSize: '11px', fontWeight: 500 }}>Sample store · Venddly demo</div>
              </div>
            </div>
            <button type="button" aria-label="Close the demo chat" onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4 }}>
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div aria-live="polite" style={{ background: 'var(--bg, #0d1117)', padding: '12px', height: '280px', overflowY: 'auto', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', minWidth: 0 }}>
                <div
                  style={{
                    background: m.role === 'user' ? 'var(--brand, #6366F1)' : 'var(--surface-raised, #21262d)',
                    color: m.role === 'user' ? '#fff' : 'var(--text)',
                    padding: '9px 13px',
                    borderRadius: m.role === 'user' ? '14px 4px 14px 14px' : '4px 14px 14px 14px',
                    fontSize: '12.5px', lineHeight: 1.5, whiteSpace: 'pre-line', overflowWrap: 'anywhere', minWidth: 0,
                    boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                  }}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ alignSelf: 'flex-start' }}>
                <div style={{ background: 'var(--surface-raised, #21262d)', color: 'var(--text-3, #8b949e)', padding: '8px 12px', borderRadius: '4px 14px 14px 14px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Loader2 size={12} style={{ animation: 'spin-slow 1s linear infinite' }} /> Typing…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{ display: 'flex', gap: '8px', padding: '10px 12px', borderTop: '1px solid var(--border-subtle, #30363d)', background: 'var(--surface, #161b22)' }}>
            <input
              aria-label="Message the sample store"
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSend()}
              placeholder="Ask about a product…"
              style={{ flex: 1, border: '1px solid var(--border-subtle, #30363d)', borderRadius: '20px', padding: '8px 14px', fontSize: '12.5px', outline: 'none', background: 'var(--bg, #0d1117)', color: 'var(--text, #f0f6fc)' }}
            />
            <button
              type="button"
              aria-label="Send"
              onClick={() => void handleSend()}
              disabled={loading || !input.trim()}
              style={{ background: '#25D366', border: 'none', borderRadius: '50%', width: '34px', height: '34px', cursor: 'pointer', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: loading || !input.trim() ? 0.5 : 1 }}
            >
              <Send size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
