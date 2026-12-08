import { formatNairaFromKobo } from '@venddly/shared';
import {
  Bot,
  CircleCheck,
  Download,
  Inbox,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  TriangleAlert,
  Wallet,
  Wifi,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { BarChart, type Bar } from '../../components/charts/BarChart';
import { MeterList } from '../../components/charts/MeterList';
import { ProgressRing } from '../../components/charts/ProgressRing';
import { ThemeToggle } from '../../components/ThemeToggle';
import { AiCard } from '../../components/ui/AiCard';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card, CardTitle } from '../../components/ui/Card';
import { Drawer } from '../../components/ui/Drawer';
import { EmptyState } from '../../components/ui/EmptyState';
import { FilterPills } from '../../components/ui/FilterPills';
import { Input } from '../../components/ui/Input';
import { PageHeader } from '../../components/ui/PageHeader';
import { Select } from '../../components/ui/Select';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatCard, TrendChip } from '../../components/ui/StatCard';
import { Toggle } from '../../components/ui/Toggle';

/**
 * Design-port review page (dev and sample-data mode only): every restyled component and its
 * states on one screen, in the current theme. Sample numbers here are for review only.
 */
const DAYS = ['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Today'];
const week: Bar[] = [21_000_00, 0, 35_500_00, 12_000_00, 52_000_00, 41_000_00, 48_500_00].map((value, i) => ({
  label: DAYS[i]!,
  value,
  highlight: i === 6,
}));
const emptyWeek: Bar[] = DAYS.map((label, i) => ({ label, value: 0, highlight: i === 6 }));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="type-overline text-fg-tertiary">{title}</h2>
      {children}
    </section>
  );
}

export function ComponentGallery() {
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'delivered'>('all');
  const [drawer, setDrawer] = useState(false);
  const [on, setOn] = useState(true);
  const naira = (k: number) => formatNairaFromKobo(k);

  return (
    <div className="min-h-dvh bg-canvas bg-wash">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-8 sm:px-8">
        <PageHeader
          title="Component gallery"
          status={
            <>
              <Badge tone="success">
                <Wifi aria-hidden /> WhatsApp connected
              </Badge>
              <Badge tone="accent">
                <Bot aria-hidden /> AI live
              </Badge>
            </>
          }
          sub="VendorMind design port, phase 1. Sample numbers for review only."
          actions={
            <>
              <ThemeToggle />
              <Button variant="secondary" size="sm">
                <RefreshCw className="size-4" aria-hidden /> Refresh
              </Button>
              <Button size="sm">
                <Download className="size-4" aria-hidden /> Export CSV
              </Button>
            </>
          }
        />

        <Section title="Stat tiles">
          <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={Wallet} tone="success" label="Sales today" value={naira(48_500_00)} trend={<TrendChip pct={18} />} sub="7 paid orders" to="#" />
            <StatCard icon={ShoppingBag} tone="info" label="Orders to act on" value="4" sub="2 waiting for payment" />
            <StatCard icon={MessageCircle} tone="warning" label="Chats need you" value="3" sub="Oldest 1 h ago" />
            <StatCard icon={Package} tone="violet" label="Credits left" value="1,240" sub="Renews 2 Jan" />
          </div>
        </Section>

        <Section title="AI briefing card">
          <AiCard
            title="Zinc's briefing"
            subtitle="Today, 8:00"
            badge={<Badge tone="accent">Daily</Badge>}
            aside={<Button variant="ghost" size="sm">Ask</Button>}
            text="Sales are up 18% on yesterday. Ankara scarf sold out at 2pm; restock it before the weekend. Three chats are waiting for you."
          />
        </Section>

        <Section title="Chart row (live, new store, setup, needs you)">
          <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
            <Card className="flex flex-col gap-4 p-5">
              <div className="flex items-baseline justify-between gap-3">
                <CardTitle>Sales this week</CardTitle>
                <span className="num type-label text-fg-secondary">{naira(210_000_00)}</span>
              </div>
              <BarChart bars={week} formatValue={naira} caption="Sales per day, last 7 days" />
            </Card>
            <Card className="flex flex-col gap-3 p-5">
              <CardTitle>From chat to paid</CardTitle>
              <MeterList
                total={64}
                items={[
                  { label: 'Chats', value: 64, tone: 'info' },
                  { label: 'Added to cart', value: 29, tone: 'violet' },
                  { label: 'Started checkout', value: 21, tone: 'warning' },
                  { label: 'Paid', value: 17, tone: 'success' },
                ]}
              />
              <p className="type-caption text-fg-tertiary">
                <span className="num">27%</span> of chats ended in a payment, last 7 days
              </p>
            </Card>
            <Card className="flex flex-col gap-4 p-5">
              <CardTitle>Sales this week</CardTitle>
              <BarChart bars={emptyWeek} formatValue={naira} caption="Sales per day, last 7 days" emptyText="Your first sale shows up here" />
              <Button variant="secondary" size="sm" className="self-start">
                Link WhatsApp
              </Button>
            </Card>
            <div className="flex flex-col gap-4">
              <Card className="flex items-center gap-4 p-5">
                <ProgressRing done={3} total={5} label="3 of 5 setup steps done" />
                <div className="min-w-0">
                  <CardTitle>Getting ready to sell</CardTitle>
                  <p className="type-body-sm text-fg-secondary">Next: add your bank account</p>
                </div>
              </Card>
              <Card className="flex flex-col gap-2 p-5">
                <CardTitle>Needs you</CardTitle>
                <MeterList
                  items={[
                    { label: 'Chats waiting for you', value: 3, tone: 'warning', to: '#' },
                    { label: 'Orders to approve', value: 1, tone: 'info', to: '#' },
                    { label: 'Disputes', value: 0, tone: 'danger', to: '#' },
                    { label: 'Low stock', value: 2, tone: 'violet', to: '#' },
                  ]}
                />
              </Card>
            </div>
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
            <Button size="sm">Small</Button>
          </div>
        </Section>

        <Section title="Badges and filter pills">
          <div className="flex flex-wrap gap-2">
            <Badge tone="success">
              <CircleCheck aria-hidden /> Paid
            </Badge>
            <Badge tone="warning">Pending</Badge>
            <Badge tone="danger">Needs you</Badge>
            <Badge tone="accent">AI live</Badge>
            <Badge tone="info">Delivered</Badge>
            <Badge>Draft</Badge>
          </div>
          <FilterPills
            label="Filter orders"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All', count: 42 },
              { value: 'pending', label: 'Pending', count: 4 },
              { value: 'paid', label: 'Paid', count: 31 },
              { value: 'delivered', label: 'Delivered', count: 7 },
            ]}
          />
        </Section>

        <Section title="Form fields">
          <Card className="grid gap-4 p-5 sm:grid-cols-2">
            <Input label="Store name" placeholder="e.g. Ada's Fabrics" />
            <Input label="Price" leading="₦" defaultValue="16,500" hint="What the buyer pays" />
            <Input label="Phone number" error="Enter an 11-digit Nigerian number" defaultValue="0803" />
            <Select label="Tone" defaultValue="friendly">
              <option value="friendly">Friendly</option>
              <option value="professional">Professional</option>
            </Select>
            <div className="flex items-center gap-3">
              <Toggle checked={on} onChange={setOn} label="AI replies" />
              <span className="type-label">AI replies</span>
            </div>
          </Card>
        </Section>

        <Section title="Banners">
          <div className="flex flex-col gap-3">
            <Banner tone="info" title="Your AI is live" body="It answers new chats within seconds." />
            <Banner tone="warning" title="Credits running low" body="About 2 days left at this pace." action={<Button size="sm">Top up</Button>} />
            <Banner tone="danger" title="WhatsApp disconnected" body="Buyers are not getting replies." action={<Button size="sm">Relink</Button>} />
          </div>
        </Section>

        <Section title="Cards, empty and loading">
          <div className="grid gap-4 md:grid-cols-3">
            <Card variant="raised" className="p-5">
              <CardTitle>Raised card</CardTitle>
              <p className="type-body-sm text-fg-secondary">For hero panels such as balances.</p>
              <p className="type-stat mt-3">{naira(1_250_000_00)}</p>
            </Card>
            <Card className="p-0">
              <EmptyState icon={Inbox} title="No chats yet" body="Chats show up here when buyers message you." />
            </Card>
            <Card className="flex flex-col gap-3 p-5">
              <Skeleton className="h-9 w-9" />
              <Skeleton className="h-7 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </Card>
          </div>
        </Section>

        <Section title="Drawer">
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setDrawer(true)}>
              <Search className="size-4" aria-hidden /> Open order drawer
            </Button>
          </div>
          <Drawer
            open={drawer}
            onClose={() => setDrawer(false)}
            title={<span className="num">#VD-1042</span>}
            footer={
              <>
                <Button className="flex-1">Mark delivered</Button>
                <Button variant="secondary" onClick={() => setDrawer(false)}>
                  Close
                </Button>
              </>
            }
          >
            <div className="flex flex-col gap-4">
              <Banner tone="warning" title="Waiting for payment" body="The link expires in 22 minutes." />
              <Card variant="flat">
                <p className="type-overline text-fg-tertiary">Customer</p>
                <p className="type-label">Amaka</p>
                <p className="num type-body-sm text-fg-secondary">+234 803 123 4567</p>
              </Card>
              <Card variant="flat" className="flex items-center justify-between">
                <span className="type-label">2 x Ankara scarf</span>
                <span className="num type-label">{naira(16_500_00)}</span>
              </Card>
              <p className="flex items-center gap-2 type-body-sm text-fg-secondary">
                <TriangleAlert className="size-4 text-warning" aria-hidden /> Stock is held until the link expires.
              </p>
            </div>
          </Drawer>
        </Section>
      </div>
    </div>
  );
}
