import { useQuery } from '@tanstack/react-query';
import { formatNairaFromKobo, type InsightsMetricDto, type InsightsPeriod } from '@venddly/shared';
import { AlertTriangle, ArrowUpRight, CalendarDays, Package, RefreshCw, Send, Sparkles, TrendingUp, Wallet, type LucideIcon } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api } from '../../api';
import { ApiError } from '../../api/client';
import { askInsights, getInsights, insightsKeys } from '../../api/insights';
import { useActiveStore } from '../../state/StoreContext';

type Tone = InsightsMetricDto['tone'];
type Turn = { role: 'user' | 'assistant'; content: string };

const periodLabels: Record<InsightsPeriod, string> = { '7d': 'Last 7 days', '30d': 'Last 30 days' };
const metricIcons: LucideIcon[] = [TrendingUp, Wallet, AlertTriangle, Package];
const toneStyles: Record<Tone, { bg: string; color: string }> = {
  positive: { bg: 'rgba(22,163,74,0.1)', color: '#16a34a' },
  neutral: { bg: 'rgba(59,130,246,0.1)', color: '#3b82f6' },
  warning: { bg: 'rgba(245,158,11,0.12)', color: '#d97706' },
  critical: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444' },
};
const toneLabel: Record<Tone, string> = { positive: 'Good', neutral: 'Note', warning: 'Watch', critical: 'Act now' };

const SUGGESTED = [
  'How is my business doing?',
  'What products are performing best?',
  'Which customers have not paid yet?',
  'What should I restock next?',
  'What should I do to increase sales?',
];

/** Strip markdown bold/italic so the narrative reads as plain prose (VendorMind's parseSummary). */
function parseSummary(text: string): string[] {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .split(/(?:\n\n|\n(?=\d+\.))/g)
    .map((p) => p.trim())
    .filter(Boolean);
}

function metricValue(m: InsightsMetricDto): string {
  if (m.valueKobo !== undefined) return formatNairaFromKobo(m.valueKobo);
  if (m.valueCount !== undefined) return m.valueCount.toLocaleString('en-NG');
  return '-';
}
function metricDetail(m: InsightsMetricDto): string {
  if (m.changePct === null) return 'Right now';
  return `${m.changePct >= 0 ? '+' : ''}${m.changePct}% vs the period before`;
}

/** Insights "/app/insights": VendorMind's Insights.tsx (AI business analyst) on Venddly's #25b insights. */
export function InsightsPage() {
  const { store } = useActiveStore();
  const [period, setPeriod] = useState<InsightsPeriod>('7d');
  const { data, isPending, isError, isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: insightsKeys.period(store.id, period),
    queryFn: () => getInsights(api, store.id, period),
  });
  const [messages, setMessages] = useState<Turn[]>([]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPicked, setLastPicked] = useState('');
  const [question, setQuestion] = useState('');

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || asking) return;
    setLastPicked(trimmed);
    setAsking(true);
    setError(null);
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    try {
      const res = await askInsights(api, store.id, period, trimmed);
      setMessages((prev) => [...prev, { role: 'assistant', content: res.answer }]);
    } catch (err) {
      const msg = err instanceof ApiError && err.status === 402 ? 'You are out of AI conversations. Top up credits to keep asking.' : 'The analyst could not answer right now. Try again in a moment.';
      setError(msg);
      setMessages((prev) => [...prev, { role: 'assistant', content: msg }]);
    } finally {
      setAsking(false);
    }
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const q = question;
    setQuestion('');
    await ask(q);
  };

  const loading = isPending;
  const summaryParagraphs = parseSummary(data?.narrative ?? '');
  const metrics = data?.metrics ?? [];

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
        <div>
          <div className="badge" style={{ background: 'rgba(22,163,74,0.08)', color: '#16a34a', marginBottom: '0.65rem' }}>
            <Sparkles size={13} />
            AI Business Insights
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>Your AI business analyst</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-3)', margin: '0.3rem 0 0' }}>Ask what happened, why it happened, and what to do next without digging through raw reports.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.625rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <div className="filter-pills" role="group" aria-label="Period">
            {(Object.keys(periodLabels) as InsightsPeriod[]).map((option) => (
              <button key={option} type="button" aria-pressed={period === option} onClick={() => setPeriod(option)} className={period === option ? 'filter-pill active' : 'filter-pill'}>
                {periodLabels[option]}
              </button>
            ))}
          </div>
          <button className="btn-ghost" onClick={() => void refetch()} disabled={isFetching || asking}>
            <RefreshCw size={13} style={{ animation: isFetching || asking ? 'spin-slow 1s linear infinite' : 'none' }} />
            Refresh
          </button>
        </div>
      </div>

      <div className="animate-fade-up-1" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Summary card */}
        <section className="card-raised vd-insights-summary" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <div className="badge" style={{ background: 'rgba(22,163,74,0.12)', color: '#16a34a' }}>
              <Sparkles size={13} />
              AI Business Analyst
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="badge" style={{ background: 'rgba(59,130,246,0.12)', color: '#3b82f6' }}>{periodLabels[period]}</span>
              {dataUpdatedAt > 0 && <span style={{ fontSize: '0.74rem', color: 'var(--text-3)' }}>Updated {new Date(dataUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
            </div>
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, margin: '0 0 0.9rem', color: 'var(--text)' }}>What happened, why it happened, and what to do next</h2>
          {loading ? (
            <div style={{ display: 'grid', gap: '0.6rem' }} aria-busy>
              {[85, 75, 65, 55].map((w) => (
                <div key={w} className="skeleton" style={{ height: 16, width: `${w}%` }} />
              ))}
            </div>
          ) : isError ? (
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-3)' }}>
              We could not load your insights.{' '}
              <button className="btn-ghost btn-sm" onClick={() => void refetch()}>Try again</button>
            </p>
          ) : summaryParagraphs.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {summaryParagraphs.map((para, i) => (
                <p key={i} style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.75, color: 'var(--text-2)' }}>{para}</p>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-3)' }}>Your analyst writes a summary once your store has sales or chats in this period.</p>
          )}
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1.1rem' }}>
            {['Revenue trend', 'Unpaid orders', 'Best products', 'Restock signals'].map((item) => (
              <span key={item} className="badge vd-soft-badge">
                <ArrowUpRight size={11} />
                {item}
              </span>
            ))}
          </div>
        </section>

        {/* Metric cards */}
        <div className="insights-metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '1rem' }}>
          {(metrics.length ? metrics : (['Sales', 'Awaiting payment', 'Abandoned checkouts', 'Low stock items'] as const).map((label) => ({ key: label, label, changePct: null, tone: 'neutral' as Tone }))).map((m, i) => {
            const t = toneStyles[m.tone];
            const Icon = metricIcons[i] ?? TrendingUp;
            return (
              <div key={m.key} className="stat-card" style={{ display: 'grid', gap: '0.7rem' }}>
                <div className="stat-card-icon" style={{ background: t.bg }}>
                  <Icon size={17} color={t.color} />
                </div>
                <div className="stat-card-value mono" style={{ fontSize: '1.55rem' }}>{loading ? '-' : metricValue(m)}</div>
                <div className="stat-card-label">{m.label}</div>
                <div className="stat-card-sub" style={{ lineHeight: 1.55 }}>{loading ? 'Loading…' : metricDetail(m)}</div>
              </div>
            );
          })}
        </div>

        {/* Question chips */}
        <div className="card" style={{ padding: '1rem' }}>
          <div style={{ marginBottom: '0.9rem' }}>
            <h3 style={{ fontSize: '0.96rem', fontWeight: 800, margin: 0 }}>Suggested questions</h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-3)', margin: '0.2rem 0 0' }}>Tap a question or ask your own. Each question uses 1 AI conversation.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {SUGGESTED.map((q) => (
              <button key={q} type="button" className="btn-ghost" disabled={asking} onClick={() => void ask(q)} style={{ borderRadius: 999, padding: '0.55rem 0.9rem', fontSize: '0.8rem' }}>
                {q}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="card" style={{ padding: '1rem', borderColor: 'rgba(239,68,68,0.18)', background: 'rgba(239,68,68,0.04)' }} role="alert">
            <p style={{ margin: 0, color: '#ef4444', fontWeight: 700 }}>{error}</p>
          </div>
        )}

        {/* Business signals + AI chat */}
        <div className="insights-bottom-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 420px', gap: '1.25rem', alignItems: 'start' }}>
          <section className="card-raised" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>Business signals</h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-3)', margin: '0.2rem 0 0' }}>Interpretation of the numbers that matter most.</p>
              </div>
              <div className="badge" style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6', flexShrink: 0 }}>
                <CalendarDays size={13} />
                {periodLabels[period]}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 64, borderRadius: 8 }} />)
              ) : (data?.signals ?? []).length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-3)' }}>No signals yet for this period.</p>
              ) : (
                data!.signals.map((item) => {
                  const t = toneStyles[item.tone];
                  return (
                    <div key={item.title} className="card" style={{ padding: '0.85rem 1rem', borderLeft: `3px solid ${t.color}` }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: 0, fontWeight: 800, fontSize: '0.88rem' }}>{item.title}</p>
                          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-2)', fontSize: '0.8rem', lineHeight: 1.6 }}>{item.description}</p>
                        </div>
                        <span className="badge" style={{ background: t.bg, color: t.color, flexShrink: 0, fontSize: '0.68rem' }}>{toneLabel[item.tone]}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {(data?.recommendations ?? []).length > 0 && (
              <div className="card" style={{ padding: '1rem' }}>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 800, margin: '0 0 0.7rem' }}>Recommended actions</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {data!.recommendations.map((item, i) => (
                    <div key={item} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                      <span className="badge" style={{ background: 'rgba(22,163,74,0.1)', color: '#16a34a', minWidth: 24, justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
                      <span style={{ fontSize: '0.82rem', lineHeight: 1.65, color: 'var(--text-2)' }}>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(data?.topProducts ?? []).length > 0 && (
              <div className="card" style={{ padding: '1rem' }}>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 800, margin: '0 0 0.7rem' }}>Product performance</h3>
                <div>
                  {data!.topProducts.slice(0, 4).map((product) => (
                    <div key={product.productId} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', padding: '0.65rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
                      <div>
                        <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem' }}>{product.name}</p>
                        <p style={{ margin: '0.1rem 0 0', fontSize: '0.74rem', color: 'var(--text-3)' }}>{product.unitsSold} units sold</p>
                      </div>
                      <p className="mono" style={{ margin: 0, fontWeight: 800, fontSize: '0.88rem', textAlign: 'right' }}>{formatNairaFromKobo(product.salesKobo)}</p>
                    </div>
                  ))}
                </div>
                {data?.bestDay && (
                  <p style={{ margin: '0.7rem 0 0', fontSize: '0.76rem', color: 'var(--text-3)' }}>
                    Best day: <span style={{ color: '#16a34a', fontWeight: 700 }}>{new Date(`${data.bestDay.date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'short' })}</span>, {formatNairaFromKobo(data.bestDay.salesKobo)}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* AI conversational panel */}
          <section className="card-raised" style={{ padding: '1.25rem', display: 'grid', gap: '1rem', height: '100%' }}>
            <div>
              <div className="badge" style={{ background: 'rgba(22,163,74,0.08)', color: '#16a34a', marginBottom: '0.75rem' }}>
                <Sparkles size={13} />
                Ask the analyst
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>Conversational business assistant</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-3)', margin: '0.2rem 0 0' }}>{lastPicked || 'Ask a question and the AI will respond with a direct business recommendation.'}</p>
            </div>
            <div style={{ display: 'grid', gap: '0.75rem', minHeight: 260, maxHeight: 520, overflowY: 'auto', paddingRight: '0.25rem', alignContent: 'start' }} aria-live="polite">
              {messages.length === 0 ? (
                <div className="empty-state" style={{ minHeight: 220 }}>
                  <div className="empty-state-icon"><Sparkles size={20} color="var(--text-3)" /></div>
                  <p style={{ fontWeight: 700, margin: 0 }}>Ask a business question to get started</p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-3)', margin: '0.15rem 0 0' }}>Try revenue, customers, products, restock, or sales strategy.</p>
                </div>
              ) : (
                messages.map((message, index) => (
                  <div key={`${message.role}-${index}`} style={{ display: 'flex', justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start' }}>
                    <div
                      style={{
                        maxWidth: '88%', padding: '0.85rem 0.95rem',
                        borderRadius: message.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        background: message.role === 'user' ? 'var(--brand)' : 'var(--bg)',
                        color: message.role === 'user' ? '#fff' : 'var(--text)',
                        border: message.role === 'user' ? 'none' : '1px solid var(--border)',
                        whiteSpace: 'pre-line', lineHeight: 1.6, boxShadow: 'var(--shadow-xs)', fontSize: '0.86rem',
                      }}
                    >
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, marginBottom: '0.35rem', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{message.role === 'user' ? 'You' : 'AI analyst'}</div>
                      {message.content}
                    </div>
                  </div>
                ))
              )}
              {asking && <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-3)' }}>The analyst is thinking…</p>}
            </div>
            <form onSubmit={(e) => void submit(e)} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <input className="input" aria-label="Question for the analyst" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about sales, restock, customers, or revenue..." style={{ flex: 1 }} />
              <button className="btn-primary" type="submit" disabled={asking || !question.trim()}>
                <Send size={14} />
                Ask
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
