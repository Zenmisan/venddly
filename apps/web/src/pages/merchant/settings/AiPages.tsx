import { AI_TONES, type AiGuardrailsInput } from '@venddly/shared';
import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ScreenFooter, ScreenHeader } from '../../../components/layout/ScreenHeader';
import { Banner } from '../../../components/ui/Banner';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ChatBubble } from '../../../components/ui/ChatBubble';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Input } from '../../../components/ui/Input';
import { ToggleRow } from '../../../components/ui/Toggle';
import { ChoiceChips } from '../../../features/onboarding/StepFrame';
import { DAY_KEYS, DAY_LABEL, exampleReply, hoursSummary, type Hours } from '../../../features/settings/settingsModel';
import { SAVE_ERROR, isMissingRoute, useReviews, useRules, useSettingsActions, useStoreSettings } from '../../../features/settings/useSettings';
import { CONSENTS } from '../../../legal/consents';
import { recordConsents } from '../../../legal/recordConsents';
import { useActiveStore } from '../../../state/StoreContext';
import { Body, Page } from '../money/PlanSubPages';
import { ChevronRow, Loading, NotAvailable, Saved, Section } from './parts';

type Tone = (typeof AI_TONES)[number];
const asTone = (t: string | null | undefined): Tone => (AI_TONES as readonly string[]).includes(t ?? '') ? (t as Tone) : 'Friendly';

/* ---------- Personality ---------- */

function usePersonalityForm() {
  const { data } = useStoreSettings();
  const { profile } = useSettingsActions();
  const [aiName, setAiName] = useState('');
  const [tone, setTone] = useState<Tone>('Friendly');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (data && !ready) {
      setAiName(data.store.aiName ?? '');
      setTone(asTone(data.store.aiTone));
      setReady(true);
    }
  }, [data, ready]);
  const nameError = aiName.trim() ? undefined : 'Give your assistant a name.';
  const save = () => (nameError ? Promise.reject(new Error(nameError)) : profile.mutateAsync({ aiName: aiName.trim(), aiTone: tone }));
  const fields = data && (
    <>
      <Input label="AI name" value={aiName} maxLength={60} error={ready && nameError ? nameError : undefined} onChange={(e) => setAiName(e.target.value)} />
      <ChoiceChips label="Tone" options={AI_TONES} value={tone} onChange={setTone} />
    </>
  );
  const preview = data && (
    <div className="flex flex-col gap-1 rounded-lg bg-accent-subtle p-4">
      <p className="type-subtitle lg:type-title">Example reply</p>
      <p className="type-body text-fg-secondary">{exampleReply({ aiName, storeName: data.store.name, tone })}</p>
    </div>
  );
  return { fields, preview, save, saving: profile.isPending, data };
}

/** Figma 31:4108. */
export function PersonalityPage() {
  const f = usePersonalityForm();
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  return (
    <Page>
      <ScreenHeader back="/app/ai" backLabel="AI settings" title="Personality" subtitle={`Choose how ${f.data?.store.aiName || 'your assistant'} introduces the store and responds.`} />
      <Body>
        {!f.data ? (
          <Loading />
        ) : (
          <>
            <Card className="flex flex-col gap-3">{f.fields}</Card>
            {f.preview}
            {error && <Banner tone="danger" title={error} />}
          </>
        )}
      </Body>
      <ScreenFooter>
        <Button
          loading={f.saving}
          className="w-full lg:w-auto"
          onClick={() =>
            f.save().then(
              () => navigate('/app/ai'),
              () => setError(SAVE_ERROR),
            )
          }
        >
          Save personality
        </Button>
      </ScreenFooter>
    </Page>
  );
}

/* ---------- Rules: when to ask you, working hours, taught rules ---------- */

function useGuardrailsForm() {
  const { data } = useStoreSettings();
  const { guardrails } = useSettingsActions();
  const [g, setG] = useState<AiGuardrailsInput | null>(null);
  const [discountText, setDiscountText] = useState('10');
  const [orderLimitText, setOrderLimitText] = useState('100000');
  useEffect(() => {
    if (data && !g) {
      setG(data.guardrails as AiGuardrailsInput);
      const pct = (data.guardrails as AiGuardrailsInput).maxDiscountPercent;
      if (pct > 0) setDiscountText(String(pct));
      const lim = (data.guardrails as AiGuardrailsInput).approveOrdersOverKobo;
      if (lim) setOrderLimitText(String(lim / 100));
    }
  }, [data, g]);
  const askDiscounts = (g?.maxDiscountPercent ?? 0) === 0;
  const pct = Number(discountText);
  const discountError = !askDiscounts && (!Number.isFinite(pct) || pct < 1 || pct > 50) ? 'Enter a number from 1 to 50.' : undefined;
  const askOrders = g?.approveOrdersOverKobo != null;
  const orderLimit = Number(orderLimitText);
  const orderError = askOrders && (!Number.isFinite(orderLimit) || orderLimit < 1) ? 'Enter an amount in naira.' : undefined;
  const set = (patch: Partial<AiGuardrailsInput>) => setG((x) => (x ? { ...x, ...patch } : x));
  const save = () =>
    !g || discountError || orderError
      ? Promise.reject(new Error('invalid'))
      : guardrails.mutateAsync({ ...g, maxDiscountPercent: askDiscounts ? 0 : pct, approveOrdersOverKobo: askOrders ? Math.round(orderLimit * 100) : null });
  const fields = g && (
    <>
      <ToggleRow
        label="Always ask me about discounts"
        hint={askDiscounts ? 'The AI will not offer or agree to discounts.' : 'The AI can agree to a discount up to your limit.'}
        checked={askDiscounts}
        onChange={(v) => set({ maxDiscountPercent: v ? 0 : Math.min(50, Math.max(1, pct || 10)) })}
      />
      {!askDiscounts && (
        <Input label="Largest discount the AI can give (%)" inputMode="numeric" value={discountText} error={discountError} onChange={(e) => setDiscountText(e.target.value.replace(/\D/g, ''))} className="pb-2" />
      )}
      <ToggleRow
        label={askOrders && orderLimit > 0 ? `Ask me before orders over ₦${orderLimit.toLocaleString('en-NG')}` : 'Ask me before big orders'}
        hint={askOrders ? 'The AI waits for your approval before sending the payment link.' : undefined}
        checked={askOrders}
        onChange={(v) => set({ approveOrdersOverKobo: v ? Math.round((orderLimit || 100000) * 100) : null })}
      />
      {askOrders && (
        <Input label="Order amount (₦)" leading="₦" inputMode="numeric" value={orderLimitText} error={orderError} onChange={(e) => setOrderLimitText(e.target.value.replace(/\D/g, ''))} className="pb-2" />
      )}
      <ToggleRow label="Refund requests" hint="Hand the chat to you when a customer asks for a refund." checked={g.escalateOnRefundRequest} onChange={(v) => set({ escalateOnRefundRequest: v })} />
      <ToggleRow label="Upset customers" hint="Hand the chat to you when a customer sounds angry." checked={g.escalateOnAngryCustomer} onChange={(v) => set({ escalateOnAngryCustomer: v })} />
      <ToggleRow label="Custom orders and quotes" hint="Ask you before quoting for something not in your catalog." checked={g.escalateOnCustomQuote} onChange={(v) => set({ escalateOnCustomQuote: v })} />
    </>
  );
  return { fields, save, saving: guardrails.isPending };
}

function WorkingHoursCard({ hours }: { hours: Hours }) {
  return (
    <Section>
      <p className="type-subtitle pb-2">Working hours</p>
      <Link to="/app/ai/hours" className="flex min-h-12 items-center gap-3 border-t border-line py-2">
        <span className="type-body-sm flex-1">{hoursSummary(hours)}</span>
        <span className="type-label text-link">Edit</span>
      </Link>
    </Section>
  );
}

export function TaughtRules({
  title = 'What the AI has learned',
  topicLabel = 'Topic',
  topicPlaceholder = 'e.g. Fabric care',
  answerLabel = 'What the AI should say',
  answerPlaceholder = 'e.g. Hand wash Ankara in cold water.',
  addLabel = 'Add rule',
  empty = 'Nothing yet. Teach the AI from Review replies, or add a rule here.',
}: { title?: string; topicLabel?: string; topicPlaceholder?: string; answerLabel?: string; answerPlaceholder?: string; addLabel?: string; empty?: string } = {}) {
  const rules = useRules();
  const { addRule, removeRule } = useSettingsActions();
  const [topic, setTopic] = useState('');
  const [instruction, setInstruction] = useState('');
  const [error, setError] = useState<string>();
  const add = async () => {
    if (topic.trim().length < 2 || instruction.trim().length < 4) return setError(`Fill in both "${topicLabel}" and "${answerLabel}".`);
    setError(undefined);
    try {
      await addRule.mutateAsync({ triggerTopic: topic.trim(), instruction: instruction.trim() });
      setTopic('');
      setInstruction('');
    } catch {
      setError(SAVE_ERROR);
    }
  };
  return (
    <Section title={title}>
      {(rules.data?.items ?? []).map((r) => (
        <div key={r.id} className="flex items-start gap-2 border-t border-line py-2 first:border-0">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="type-label">{r.triggerTopic}</span>
            <span className="type-body-sm text-fg-secondary">{r.instruction}</span>
          </span>
          <button type="button" aria-label={`Remove rule ${r.triggerTopic}`} className="flex size-11 items-center justify-center text-fg-secondary hover:text-danger" onClick={() => removeRule.mutate(r.id)}>
            <Trash2 className="size-5" strokeWidth={1.5} />
          </button>
        </div>
      ))}
      {rules.data && !rules.data.items.length && <p className="type-body-sm text-fg-secondary">{empty}</p>}
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        <Input label={topicLabel} placeholder={topicPlaceholder} value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={160} />
        <Input label={answerLabel} placeholder={answerPlaceholder} value={instruction} onChange={(e) => setInstruction(e.target.value)} maxLength={1000} error={error} />
        <Button variant="secondary" size="sm" loading={addRule.isPending} onClick={() => void add()} className="self-start">
          {addLabel}
        </Button>
      </div>
    </Section>
  );
}

/** Figma 31:4145. */
export function RulesPage() {
  const { data } = useStoreSettings();
  const f = useGuardrailsForm();
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  return (
    <Page>
      <ScreenHeader back="/app/ai" backLabel="AI settings" title="Rules" subtitle="Decide when the AI needs your approval." />
      <Body>
        {!data ? (
          <Loading />
        ) : (
          <>
            <Section title="When to ask you">{f.fields}</Section>
            <WorkingHoursCard hours={data.hours} />
            <TaughtRules />
            {error && <Banner tone="danger" title={error} />}
          </>
        )}
      </Body>
      <ScreenFooter>
        <Button loading={f.saving} className="w-full lg:w-auto" onClick={() => f.save().then(() => navigate('/app/ai'), () => setError(SAVE_ERROR))}>
          Save rules
        </Button>
      </ScreenFooter>
    </Page>
  );
}

/* ---------- Working hours ---------- */

export function HoursPage() {
  const { data } = useStoreSettings();
  const { hours: save } = useSettingsActions();
  const navigate = useNavigate();
  const [h, setH] = useState<Hours | null>(null);
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (data && !h) setH(data.hours);
  }, [data, h]);
  const bad = h ? DAY_KEYS.filter((d) => !h.days[d].closed && h.days[d].open >= h.days[d].close) : [];
  const submit = async () => {
    if (!h) return;
    if (bad.length) return setError(`Closing time must be after opening time (${bad.map((d) => DAY_LABEL[d]).join(', ')}).`);
    setError(undefined);
    try {
      await save.mutateAsync(h);
      navigate(-1);
    } catch {
      setError(SAVE_ERROR);
    }
  };
  const setDay = (d: (typeof DAY_KEYS)[number], patch: Partial<Hours['days']['mon']>) => setH((x) => (x ? { ...x, days: { ...x.days, [d]: { ...x.days[d], ...patch } } } : x));
  return (
    <Page>
      <ScreenHeader back="/app/ai/rules" backLabel="Rules" title="Working hours" subtitle="Outside these hours the AI sends your off-hours message." />
      <Body>
        {!h ? (
          <Loading />
        ) : (
          <>
            <Section>
              <ToggleRow label="Use working hours" hint={h.enabled ? hoursSummary(h) : 'Off: the AI replies at any time.'} checked={h.enabled} onChange={(v) => setH({ ...h, enabled: v })} />
            </Section>
            {h.enabled && (
              <>
                <Section title="Days">
                  {DAY_KEYS.map((d) => (
                    <div key={d} className="flex flex-wrap items-center gap-2 border-t border-line py-2 first:border-0">
                      <span className="type-label w-10">{DAY_LABEL[d]}</span>
                      {h.days[d].closed ? (
                        <span className="type-body-sm flex-1 text-fg-secondary">Closed</span>
                      ) : (
                        <span className="flex flex-1 items-center gap-2">
                          <input type="time" aria-label={`${DAY_LABEL[d]} opens`} value={h.days[d].open} onChange={(e) => setDay(d, { open: e.target.value })} className="type-body-sm min-h-11 rounded-md border border-line bg-surface px-2" />
                          <span className="type-body-sm text-fg-secondary">to</span>
                          <input type="time" aria-label={`${DAY_LABEL[d]} closes`} value={h.days[d].close} onChange={(e) => setDay(d, { close: e.target.value })} className="type-body-sm min-h-11 rounded-md border border-line bg-surface px-2" />
                        </span>
                      )}
                      <Checkbox label="Closed" checked={h.days[d].closed} onChange={(e) => setDay(d, { closed: e.target.checked })} />
                    </div>
                  ))}
                </Section>
                <Card className="flex flex-col gap-2">
                  <Input
                    label="Off-hours message"
                    placeholder="Thanks for your message! We are closed now and will reply when we open."
                    value={h.offHoursGreeting ?? ''}
                    maxLength={400}
                    onChange={(e) => setH({ ...h, offHoursGreeting: e.target.value || undefined })}
                  />
                </Card>
              </>
            )}
            {error && <Banner tone="danger" title={error} />}
          </>
        )}
      </Body>
      <ScreenFooter>
        <Button loading={save.isPending} className="w-full lg:w-auto" onClick={() => void submit()}>
          Save working hours
        </Button>
      </ScreenFooter>
    </Page>
  );
}

/* ---------- Away message ---------- */

const DEFAULT_GREETING = 'Hi! Thanks for messaging us. How can I help?';

/** Figma 31:4182 (phone), 31:5074 (web). Saved through PATCH /greeting with the other greeting fields. */
export function AwayMessagePage() {
  const { data } = useStoreSettings();
  const { greeting } = useSettingsActions();
  const navigate = useNavigate();
  const [text, setText] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (data && text === null) {
      setText(data.store.awayMessageText ?? 'Hi, we are away. We will reply soon.');
      setEnabled(data.store.awayMessageEnabled);
    }
  }, [data, text]);
  const submit = async () => {
    if (!data || text === null) return;
    if (enabled && text.trim().length < 5) return setError('Write a short message for customers.');
    setError(undefined);
    const st = data.store;
    try {
      await greeting.mutateAsync({
        customGreeting: st.customGreeting && st.customGreeting.length >= 5 ? st.customGreeting : DEFAULT_GREETING,
        chatMode: st.chatMode,
        manualPauseMinutes: st.manualPauseMinutes,
        awayMessageEnabled: enabled,
        awayMessageText: text.trim() || undefined,
        buyerDisclosureText: st.buyerDisclosureText ?? undefined,
      });
      navigate('/app/ai');
    } catch {
      setError(SAVE_ERROR);
    }
  };
  return (
    <Page>
      <ScreenHeader back="/app/ai" backLabel="AI settings" title="Away message" subtitle="Customers see this when the AI is off." />
      <Body>
        {text === null ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <Card className="flex flex-col gap-2">
              <ToggleRow label="Send an away message" checked={enabled} onChange={setEnabled} />
              <Input label="Message" value={text} maxLength={400} disabled={!enabled} onChange={(e) => setText(e.target.value)} error={error} />
            </Card>
            <div className="flex flex-col gap-3 rounded-lg bg-accent-subtle p-4">
              <p className="type-subtitle">Customer preview</p>
              {enabled ? <ChatBubble sender="merchant">{text || ' '}</ChatBubble> : <p className="type-body-sm text-fg-secondary">No reply is sent while the AI is off.</p>}
            </div>
          </div>
        )}
      </Body>
      <ScreenFooter>
        <Button loading={greeting.isPending} className="w-full lg:w-auto" onClick={() => void submit()}>
          Save away message
        </Button>
      </ScreenFooter>
    </Page>
  );
}

/* ---------- Chat mode and pause timer (no Figma frame) ---------- */

const MODES = [
  {
    id: 'SMART_AUTO',
    label: 'Smart Auto',
    body: 'For a number you also use for personal chats. New chats get a quick shop-or-personal check, or go straight to shopping if they ask about products. If they say it is personal, the AI stays quiet.',
  },
  {
    id: 'STRICT_BUSINESS',
    label: 'Strict Business',
    body: 'The AI ignores casual greetings like "Hi" and only replies when someone asks about your store, products or prices.',
  },
  {
    id: 'DEDICATED_LINE',
    label: 'Dedicated Line',
    body: 'For a number used only for the business. Every chat is treated as a customer and answered right away, except numbers on your ignore list.',
  },
] as const;

const PAUSES = [
  { v: 15, label: '15 minutes' },
  { v: 30, label: '30 minutes' },
  { v: 60, label: '1 hour' },
  { v: 240, label: '4 hours' },
  { v: 1440, label: '24 hours' },
  { v: -1, label: 'Until I turn it back on' },
];
export const modeLabel = (m: string) => MODES.find((x) => x.id === m)?.label ?? m;

/** Chat mode, pause timer and greeting: PATCH /greeting. */
export function ChatModePage() {
  const { data } = useStoreSettings();
  const { greeting } = useSettingsActions();
  const navigate = useNavigate();
  const [mode, setMode] = useState<(typeof MODES)[number]['id'] | null>(null);
  const [pause, setPause] = useState(30);
  const [hello, setHello] = useState('');
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (data && mode === null) {
      setMode(data.store.chatMode);
      setPause(data.store.manualPauseMinutes);
      setHello(data.store.customGreeting ?? DEFAULT_GREETING);
    }
  }, [data, mode]);
  const submit = async () => {
    if (!data || !mode) return;
    if (hello.trim().length < 5) return setError('Write a greeting of at least 5 characters.');
    setError(undefined);
    const st = data.store;
    try {
      await greeting.mutateAsync({
        customGreeting: hello.trim(),
        chatMode: mode,
        manualPauseMinutes: pause,
        awayMessageEnabled: st.awayMessageEnabled,
        awayMessageText: st.awayMessageText ?? undefined,
        buyerDisclosureText: st.buyerDisclosureText ?? undefined,
      });
      navigate('/app/ai');
    } catch {
      setError(SAVE_ERROR);
    }
  };
  const pauses = PAUSES.some((p) => p.v === pause) ? PAUSES : [...PAUSES, { v: pause, label: `${pause} minutes` }];
  return (
    <Page>
      <ScreenHeader back="/app/ai" backLabel="AI settings" title="Chat mode" subtitle="Choose which chats the AI answers, and how long it waits when you reply yourself." />
      <Body>
        {mode === null ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <fieldset className="flex flex-col gap-2">
              <legend className="type-subtitle pb-2">Which chats the AI answers</legend>
              {MODES.map((m) => (
                <label key={m.id} className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${mode === m.id ? 'border-accent bg-accent-subtle' : 'border-line bg-surface'}`}>
                  <input type="radio" name="chat-mode" className="mt-1 size-5 accent-[var(--color-accent)]" checked={mode === m.id} onChange={() => setMode(m.id)} />
                  <span className="flex flex-col gap-1">
                    <span className="type-label">{m.label}</span>
                    <span className="type-body-sm text-fg-secondary">{m.body}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="flex flex-col gap-3">
              <Card className="flex flex-col gap-2">
                <p className="type-subtitle">When you reply from your phone</p>
                <p className="type-body-sm text-fg-secondary">The AI pauses in that chat so you are not talking over each other.</p>
                <label className="type-label flex flex-col gap-1">
                  Pause the AI for
                  <select value={pause} onChange={(e) => setPause(Number(e.target.value))} className="type-body min-h-11 rounded-md border border-line bg-surface px-3">
                    {pauses.map((p) => (
                      <option key={p.v} value={p.v}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
              </Card>
              <Card className="flex flex-col gap-2">
                <Input label="Greeting for new chats" value={hello} maxLength={500} onChange={(e) => setHello(e.target.value)} error={error} />
                <ChatBubble sender="ai" label={data?.store.aiName ?? undefined}>
                  {hello || ' '}
                </ChatBubble>
              </Card>
            </div>
          </div>
        )}
      </Body>
      <ScreenFooter>
        <Button loading={greeting.isPending} className="w-full lg:w-auto" onClick={() => void submit()}>
          Save chat mode
        </Button>
      </ScreenFooter>
    </Page>
  );
}

/* ---------- Review replies ---------- */

/** Figma 31:4219 (phone), 31:5165 (web). "Mark wrong and teach": the server saves the right answer as an AI rule. */
export function ReviewRepliesPage() {
  const reviews = useReviews();
  const { review } = useSettingsActions();
  const { data } = useStoreSettings();
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState<string>();
  const current = reviews.data?.items[0];
  const left = reviews.data?.items.length ?? 0;

  const decide = async (verdict: 'OK' | 'WRONG') => {
    if (!current) return;
    if (verdict === 'WRONG' && answer.trim().length < 4) return setError('Write the right answer so the AI can learn it.');
    setError(undefined);
    try {
      await review.mutateAsync({ reviewId: current.id, verdict, ...(verdict === 'WRONG' ? { correctAnswer: answer.trim() } : {}) });
      setAnswer('');
    } catch {
      setError(SAVE_ERROR);
    }
  };

  return (
    <Page>
      <ScreenHeader back="/app/ai" backLabel="AI settings" title="Review replies" subtitle={left > 1 ? `Check an answer against your product information. ${left} to check.` : 'Check an answer against your product information.'} />
      <Body>
        {reviews.isPending ? (
          <Loading />
        ) : reviews.isError && isMissingRoute(reviews.error) ? (
          <NotAvailable what="Reviewing AI replies" />
        ) : !current ? (
          <Card className="flex flex-col gap-1">
            <p className="type-subtitle">All checked</p>
            <p className="type-body-sm text-fg-secondary">When the AI says something your product information does not back up, it shows here.</p>
          </Card>
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <div className="flex flex-col gap-3">
              <ChatBubble sender="buyer">{current.customerMessage}</ChatBubble>
              <ChatBubble sender="ai" label={data?.store.aiName ?? undefined}>
                {current.aiReply}
              </ChatBubble>
              <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
                <p className="type-caption uppercase text-warning">Review needed</p>
                <p className="type-subtitle">Check the product information</p>
                <p className="type-body-sm text-fg-secondary">{current.reason} Mark it wrong to teach the AI.</p>
              </div>
            </div>
            <Card className="flex flex-col gap-2">
              <Input label="What is the right answer?" placeholder="e.g. It is water resistant, not waterproof" value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={1000} error={error} />
            </Card>
          </div>
        )}
      </Body>
      {current && (
        <ScreenFooter>
          <Button loading={review.isPending} className="w-full lg:w-auto" onClick={() => void decide('WRONG')}>
            Mark wrong and teach
          </Button>
          <Button variant="ghost" className="w-full lg:w-auto" onClick={() => void decide('OK')}>
            This is fine
          </Button>
        </ScreenFooter>
      )}
    </Page>
  );
}

/* ---------- Hub ---------- */

function Availability() {
  const { data } = useStoreSettings();
  const { live } = useSettingsActions();
  const { store } = useActiveStore();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string>();
  if (!data) return null;
  const on = data.store.isLive;
  const toggle = async () => {
    setError(undefined);
    if (!on && !agreed) return setError('Tick the box to agree before you turn the AI on.');
    try {
      if (!on) await recordConsents('goLive', store.id);
      await live.mutateAsync(on ? { isLive: false } : { isLive: true, acceptedGoLiveConsent: true });
    } catch {
      setError(SAVE_ERROR);
    }
  };
  return (
    <div className={`flex flex-col gap-2 rounded-lg p-4 ${on ? 'bg-accent-subtle' : 'bg-warning-subtle'}`}>
      <div className="flex items-center justify-between">
        <p className="type-title">Availability</p>
        <span className={`type-caption ${on ? 'text-link' : 'text-warning'}`}>{on ? 'AI is on' : 'AI is off'}</span>
      </div>
      <p className="type-body-sm text-fg-secondary">
        {on ? 'You can pause the AI for one conversation without turning it off for the store.' : 'Customers get your away message. Turn the AI on to reply to them again.'}
      </p>
      {!on && <Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} label={CONSENTS.goLive.wording} />}
      {error && <p className="type-body-sm text-danger">{error}</p>}
      <Button variant={on ? 'secondary' : 'primary'} loading={live.isPending} onClick={() => void toggle()}>
        {on ? 'Turn off AI' : 'Turn on AI'}
      </Button>
    </div>
  );
}

/** AI settings: Figma 27:2288 (phone hub), 27:1631 / 31:4983 (web: profile and rules on one page). */
export function AiSettingsPage() {
  const { data, isError, refetch } = useStoreSettings();
  const reviews = useReviews();
  const personality = usePersonalityForm();
  const guard = useGuardrailsForm();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  if (isError)
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="type-label">We could not load your AI settings.</p>
        <Button size="sm" variant="secondary" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  if (!data) return <Loading />;
  const st = data.store;
  const toCheck = reviews.data?.items.length;
  const saveAll = async () => {
    setSaved(false);
    setError(undefined);
    try {
      await Promise.all([personality.save(), guard.save()]);
      setSaved(true);
    } catch {
      setError(SAVE_ERROR);
    }
  };
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-display">
          <span className="lg:hidden">Assistant settings</span>
          <span className="hidden lg:inline">Assistant profile and rules</span>
        </h1>
        <p className="type-body-sm text-fg-secondary">
          Choose how {st.aiName || 'your assistant'} speaks and when you want to step in.
        </p>
      </div>

      {/* Phone: hub list (Figma 27:2288) */}
      <div className="flex flex-col gap-3 lg:hidden">
        <Availability />
        <Card className="flex flex-col p-0">
          <ChevronRow to="/app/ai/brief" label="Store brief" value={st.description ? 'Greeting, about, questions' : 'Not filled in yet'} />
          <ChevronRow to="/app/ai/personality" label="Name" value={st.aiName ?? 'Not set'} />
          <ChevronRow to="/app/ai/personality" label="Tone" value={st.aiTone} />
          <ChevronRow to="/app/ai/rules" label="Rules" value="Discounts, hand-offs, working hours" />
          <ChevronRow to="/app/ai/chat-mode" label="Chat mode" value={modeLabel(st.chatMode)} />
          <ChevronRow to="/app/ai/away" label="Away message" value="Used when the AI is off" />
          <ChevronRow to="/app/ai/review" label="Review replies" value={toCheck ? `${toCheck} to check` : 'Nothing to check'} />
        </Card>
      </div>

      {/* Desktop: profile and rules together (Figma 31:4983) */}
      <div className="hidden flex-col gap-4 lg:flex">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] items-start gap-4">
          <div className="flex flex-col gap-4">
            <Section title="Personality">
              <div className="flex flex-col gap-3">{personality.fields}</div>
            </Section>
            {personality.preview}
            <Card className="flex flex-col p-0">
              <ChevronRow to="/app/ai/brief" label="Store brief" value={st.description ? 'Greeting, about, questions' : 'Not filled in yet'} />
              <ChevronRow to="/app/ai/chat-mode" label="Chat mode" value={modeLabel(st.chatMode)} />
              <ChevronRow to="/app/ai/away" label="Away message" value={st.awayMessageEnabled ? (st.awayMessageText ?? '') : 'Off'} />
              <ChevronRow to="/app/ai/review" label="Review replies" value={toCheck ? `${toCheck} to check` : 'Nothing to check'} />
              <ChevronRow to="/app/ai/rules" label="What the AI has learned" value="Rules you taught it" />
            </Card>
          </div>
          <div className="flex flex-col gap-4">
            <Availability />
            <Section title="When to ask you">{guard.fields}</Section>
            <WorkingHoursCard hours={data.hours} />
          </div>
        </div>
        {error && <Banner tone="danger" title={error} />}
        <Saved show={saved} />
        <Button loading={personality.saving || guard.saving} onClick={() => void saveAll()} className="self-end">
          Save settings
        </Button>
      </div>
    </div>
  );
}
