import { formatNairaFromKobo, type HomeResponse } from '@venddly/shared';
import { AlertTriangle, ChevronDown, ChevronUp, MessageSquare, RefreshCw, Send, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api';
import { ApiError } from '../../api/client';

type Turn = { role: 'user' | 'assistant'; content: string };

/**
 * VendorMind's AIAdvisorCard (components/AIAdvisorCard.tsx), rebranded as Zinc and wired to Venddly:
 * the briefing is Home's `latestBriefing`, the chips are Home's own numbers, and questions go to
 * POST /stores/:id/advisor/ask (#25a, owners only, 1 AI credit each).
 */
export function AIAdvisorCard({
  storeId,
  home,
  canAsk,
  refreshing,
  onRefresh,
}: {
  storeId: string;
  home: HomeResponse;
  canAsk: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [chatOpen, setChatOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [history, setHistory] = useState<Turn[]>([]);

  const change = home.todaySalesChangePct;
  const lowStock = home.needsYou.filter((n) => n.type === 'LOW_STOCK').length;
  const briefing =
    home.latestBriefing?.summary ??
    'Zinc writes your briefing each morning once your store has sales or chats to look at. Ask a question below any time.';

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || chatLoading) return;
    const userQ = question.trim();
    const newHistory: Turn[] = [...history, { role: 'user', content: userQ }];
    setHistory(newHistory);
    setQuestion('');
    setChatLoading(true);
    try {
      const res = await api.post<{ answer: string }>(`/stores/${encodeURIComponent(storeId)}/advisor/ask`, { question: userQ, history });
      setHistory([...newHistory, { role: 'assistant', content: res.answer }]);
    } catch (err) {
      const message =
        err instanceof ApiError && err.status === 402
          ? 'You are out of AI conversations. Top up credits to keep asking Zinc.'
          : 'Sorry, Zinc could not answer right now. Try again in a moment.';
      setHistory([...newHistory, { role: 'assistant', content: message }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="vd-advisor">
      {/* Decorative background glow */}
      <div className="vd-advisor-glow" />

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #16a34a 0%, #0d9488 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
            <Sparkles size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              Zinc, your business advisor
              <span style={{ fontSize: '10px', background: 'rgba(22,163,74,0.2)', color: '#16a34a', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>24H BRIEFING</span>
            </h3>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-3)' }}>Daily sales insights and store recommendations</p>
          </div>
        </div>
        <button type="button" onClick={onRefresh} disabled={refreshing} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: 4 }} aria-label="Refresh briefing">
          <RefreshCw size={16} style={{ animation: refreshing ? 'spin-slow 1s linear infinite' : 'none' }} />
        </button>
      </div>

      {/* Metric chips */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '16px', position: 'relative' }}>
        <div className="vd-advisor-chip">
          <div style={{ fontSize: '11px', color: 'var(--text-3)' }}>Sales today</div>
          <div className="mono" style={{ fontSize: '16px', fontWeight: 700, color: '#16a34a', display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            {formatNairaFromKobo(home.todaySalesKobo)}
            {change !== null &&
              (change >= 0 ? (
                <span style={{ fontSize: '11px', color: '#16a34a', display: 'flex', alignItems: 'center' }}><TrendingUp size={12} />+{change}%</span>
              ) : (
                <span style={{ fontSize: '11px', color: '#ef4444', display: 'flex', alignItems: 'center' }}><TrendingDown size={12} />{change}%</span>
              ))}
          </div>
        </div>
        <div className="vd-advisor-chip">
          <div style={{ fontSize: '11px', color: 'var(--text-3)' }}>Orders today</div>
          <div className="mono" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text)' }}>{home.todayOrdersCount}</div>
        </div>
        <div className="vd-advisor-chip">
          <div style={{ fontSize: '11px', color: 'var(--text-3)' }}>Needs you</div>
          <div className="mono" style={{ fontSize: '16px', fontWeight: 700, color: '#3b82f6' }}>{home.needsYou.length}</div>
        </div>
        {lowStock > 0 && (
          <div className="vd-advisor-chip" style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
            <div style={{ fontSize: '11px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 }}>
              <AlertTriangle size={12} /> Low stock
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#ef4444' }}>{lowStock} {lowStock === 1 ? 'product' : 'products'} running low</div>
          </div>
        )}
      </div>

      {/* Briefing text body */}
      <div className="vd-advisor-body">{briefing}</div>

      {canAsk && (
        <>
          <button
            type="button"
            onClick={() => setChatOpen(!chatOpen)}
            style={{ background: 'none', border: 'none', color: '#16a34a', fontSize: '13px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0, position: 'relative' }}
          >
            <MessageSquare size={14} /> Ask Zinc a question {chatOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {chatOpen && (
            <div style={{ marginTop: '14px', position: 'relative' }}>
              {history.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px', maxHeight: 260, overflowY: 'auto' }}>
                  {history.map((h, i) => (
                    <div
                      key={i}
                      style={{
                        alignSelf: h.role === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '85%',
                        background: h.role === 'user' ? 'var(--brand)' : 'var(--surface-raised)',
                        color: h.role === 'user' ? '#fff' : 'var(--text)',
                        padding: '8px 12px',
                        borderRadius: '12px',
                        fontSize: '13px',
                        lineHeight: 1.5,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {h.content}
                    </div>
                  ))}
                  {chatLoading && <div style={{ fontSize: '12px', color: 'var(--text-3)' }}>Zinc is thinking…</div>}
                </div>
              )}
              <form onSubmit={handleAsk} style={{ display: 'flex', gap: '8px' }}>
                <input
                  className="input"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. Which product should I restock first?"
                  aria-label="Question for Zinc"
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn-primary" disabled={chatLoading || !question.trim()} style={{ padding: '0 14px' }} aria-label="Ask">
                  <Send size={15} />
                </button>
              </form>
              <p style={{ margin: '8px 0 0', fontSize: '11px', color: 'var(--text-3)' }}>Each question uses 1 AI conversation from your plan.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
