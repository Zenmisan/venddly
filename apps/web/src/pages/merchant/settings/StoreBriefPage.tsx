import { useEffect, useState } from 'react';
import { ScreenFooter, ScreenHeader } from '../../../components/layout/ScreenHeader';
import { Banner } from '../../../components/ui/Banner';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ChatBubble } from '../../../components/ui/ChatBubble';
import { Input } from '../../../components/ui/Input';
import { buyerFirstMessage, defaultGreeting } from '../../../features/settings/settingsModel';
import { SAVE_ERROR, useSettingsActions, useStoreSettings } from '../../../features/settings/useSettings';
import { Body, Page } from '../money/PlanSubPages';
import { TaughtRules } from './AiPages';
import { Loading, Saved, Section } from './parts';

const ABOUT_MAX = 1000;

/**
 * Store brief "/app/ai/brief": everything the AI should know about the shop in one place.
 * Greeting -> PATCH /greeting (other chat-mode fields sent back unchanged), about -> PATCH /profile,
 * buyer questions -> AI rules. Platform rules (disclosure, prices from the catalog, banned goods) always win.
 */
export function StoreBriefPage() {
  const { data } = useStoreSettings();
  const { greeting, profile } = useSettingsActions();
  const [hello, setHello] = useState('');
  const [about, setAbout] = useState('');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data && !ready) {
      setHello(data.store.customGreeting ?? '');
      setAbout(data.store.description ?? '');
      setReady(true);
    }
  }, [data, ready]);

  const storeName = data?.store.name ?? '';
  const helloError = hello.trim() && hello.trim().length < 5 ? 'Write a greeting of at least 5 characters, or leave it empty to use the default.' : undefined;

  const save = async () => {
    if (!data) return;
    setSaved(false);
    if (helloError) return setError(helloError);
    setError(undefined);
    const st = data.store;
    const tasks: Promise<unknown>[] = [];
    // The server needs at least 5 characters, so an emptied greeting is saved as the default line.
    const nextHello = hello.trim() || (st.customGreeting ? defaultGreeting(storeName) : '');
    if (nextHello && nextHello !== st.customGreeting) {
      tasks.push(
        greeting.mutateAsync({
          customGreeting: nextHello,
          chatMode: st.chatMode,
          manualPauseMinutes: st.manualPauseMinutes,
          awayMessageEnabled: st.awayMessageEnabled,
          awayMessageText: st.awayMessageText ?? undefined,
          buyerDisclosureText: st.buyerDisclosureText ?? undefined,
        }),
      );
    }
    if (about.trim() !== (st.description ?? '')) tasks.push(profile.mutateAsync({ description: about.trim() }));
    try {
      await Promise.all(tasks);
      setHello(nextHello);
      setSaved(true);
    } catch {
      setError(SAVE_ERROR);
    }
  };

  return (
    <Page>
      <ScreenHeader
        back="/app/ai"
        backLabel="AI settings"
        title="Store brief"
        subtitle="Tell your AI about your shop. It uses this to greet buyers and answer their questions."
      />
      <Body>
        {!data ? (
          <Loading />
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
            <div className="flex flex-col gap-4">
              <Section title="Greeting">
                <Input
                  label="First line buyers see"
                  placeholder={defaultGreeting(storeName)}
                  value={hello}
                  maxLength={500}
                  error={helloError}
                  hint={`Leave it empty to use: ${defaultGreeting(storeName)}`}
                  onChange={(e) => {
                    setHello(e.target.value);
                    setSaved(false);
                  }}
                />
              </Section>

              <Section title="About your store">
                <div className="field-label">
                  <label htmlFor="brief-about">What should your AI know about the shop?</label>
                  <textarea
                    id="brief-about"
                    className="input"
                    rows={5}
                    maxLength={ABOUT_MAX}
                    placeholder="For example: We bake custom birthday and wedding cakes in Lekki. Orders need 48 hours notice. We do eggless cakes for an extra ₦3,000. Pickup is free from our shop on Admiralty Way."
                    value={about}
                    aria-describedby="brief-about-note"
                    onChange={(e) => {
                      setAbout(e.target.value);
                      setSaved(false);
                    }}
                    style={{ resize: 'vertical', minHeight: 120 }}
                  />
                  <p id="brief-about-note" className="m-0 text-[0.72rem] font-medium text-[var(--text-3)]">
                    What you sell, who it is for, how long orders take, pickup, anything buyers often need to know. Prices and delivery fees come from your catalog and delivery zones. {about.length}/{ABOUT_MAX}
                  </p>
                </div>
              </Section>

              <TaughtRules
                title="Questions buyers ask"
                topicLabel="Question"
                topicPlaceholder="e.g. Do you do eggless cakes?"
                answerLabel="Your answer"
                answerPlaceholder="e.g. Yes, eggless is ₦3,000 extra on any cake."
                addLabel="Add question"
                empty="No questions yet. Add the ones buyers ask you most, and your AI will answer them the same way."
              />
            </div>

            <div className="flex flex-col gap-4 lg:sticky lg:top-4">
              <Card className="flex flex-col gap-3">
                <p className="type-subtitle">What a new buyer sees first</p>
                <ChatBubble sender="ai" label={data.store.aiName ?? storeName} className="max-w-full whitespace-pre-line">
                  {buyerFirstMessage(storeName, hello)}
                </ChatBubble>
                <p className="type-body-sm text-fg-secondary">
                  The part about the AI assistant, HUMAN and STOP is always added, so buyers know they are talking to an AI and can reach you.
                </p>
              </Card>
              <Banner
                tone="info"
                title="Your brief cannot change Venddly's rules"
                body="Your AI always takes prices and stock from your catalog, never sells banned goods, checks ages where needed, and hands over to you when a buyer asks."
              />
            </div>
          </div>
        )}
        {error && <Banner tone="danger" title={error} />}
        <Saved show={saved} />
      </Body>
      <ScreenFooter>
        <Button loading={greeting.isPending || profile.isPending} className="w-full lg:w-auto" onClick={() => void save()} disabled={!data}>
          Save store brief
        </Button>
      </ScreenFooter>
    </Page>
  );
}
