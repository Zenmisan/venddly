import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { lazy, Suspense, type ComponentType } from 'react';
import { Skeleton } from './components/ui/Skeleton';
import { AppStatusGate } from './components/states/AppStatusGate';
import { PublicLayout } from './layouts/PublicLayout';
import { NotFoundPage, RouteErrorPage } from './pages/NotFoundPage';
import { ActiveStoreProvider } from './state/StoreContext';

/**
 * Every page is its own chunk, loaded when its route is first opened (keeps first load small).
 * `page()` wraps the lazy component in a Suspense fallback so routes need no extra markup.
 */
function page<M, K extends keyof M>(load: () => Promise<M>, name: K): M[K] {
  const Lazy = lazy(() => load().then((m) => ({ default: m[name] as ComponentType<object> })));
  return function LazyPage(props: object) {
    return (
      <Suspense fallback={<div className="skeleton" style={{ height: 240, borderRadius: 16, margin: '1rem' }} aria-busy />}>
        <Lazy {...props} />
      </Suspense>
    );
  } as M[K];
}

const MerchantLayout = page(() => import('./layouts/MerchantLayout'), 'MerchantLayout');
const AdminLayout = page(() => import('./pages/admin/AdminPages'), 'AdminLayout');
const AdminProofsPage = page(() => import('./pages/admin/AdminPages'), 'AdminProofsPage');
const OnboardingLayout = page(() => import('./layouts/OnboardingLayout'), 'OnboardingLayout');
const OnboardingStepRoute = page(() => import('./layouts/OnboardingLayout'), 'OnboardingStepRoute');
const HomePage = page(() => import('./pages/merchant/HomePage'), 'HomePage');
const MorePage = page(() => import('./pages/merchant/MorePage'), 'MorePage');
const LoginPage = page(() => import('./pages/LoginPage'), 'LoginPage');
const ForgotPasswordPage = page(() => import('./pages/auth/AuthPages'), 'ForgotPasswordPage');
const ResetPasswordPage = page(() => import('./pages/auth/AuthPages'), 'ResetPasswordPage');
const VerifyEmailPage = page(() => import('./pages/auth/AuthPages'), 'VerifyEmailPage');
const ChatOptionsPage = page(() => import('./pages/merchant/ChatOptionsPage'), 'ChatOptionsPage');
const InsightsPage = page(() => import('./pages/merchant/InsightsPage'), 'InsightsPage');
const CustomersPage = page(() => import('./pages/merchant/CustomersPage'), 'CustomersPage');
const GuidePage = page(() => import('./pages/merchant/GuidePage'), 'GuidePage');
const InboxPage = page(() => import('./pages/merchant/InboxPage'), 'InboxPage');
const CancellationPolicyPage = page(() => import('./pages/merchant/CancellationPolicyPage'), 'CancellationPolicyPage');
const CatalogPage = page(() => import('./pages/merchant/CatalogPage'), 'CatalogPage');
const DisconnectWhatsAppPage = page(() => import('./pages/merchant/DisconnectWhatsAppPage'), 'DisconnectWhatsAppPage');
const DisputePage = page(() => import('./pages/merchant/DisputePage'), 'DisputePage');
const RelinkWhatsAppPage = page(() => import('./pages/merchant/RelinkWhatsAppPage'), 'RelinkWhatsAppPage');
const ProtectedChatsPage = page(() => import('./pages/merchant/WhatsAppSettingsPage'), 'ProtectedChatsPage');
const WhatsAppSettingsPage = page(() => import('./pages/merchant/WhatsAppSettingsPage'), 'WhatsAppSettingsPage');
const ProductDetailPage = page(() => import('./pages/merchant/ProductDetailPage'), 'ProductDetailPage');
const ProductFormPage = page(() => import('./pages/merchant/ProductFormPage'), 'ProductFormPage');
const OrdersPage = page(() => import('./pages/merchant/OrdersPage'), 'OrdersPage');
const RefundPage = page(() => import('./pages/merchant/RefundPage'), 'RefundPage');
const AccountPage = page(() => import('./pages/merchant/settings/AccountPage'), 'AccountPage');
const NotificationCenterPage = page(() => import('./pages/merchant/NotificationsPage'), 'NotificationCenterPage');
const BankTransferPage = page(() => import('./pages/merchant/money/MoneyPages'), 'BankTransferPage');
const MoneyOwedPage = page(() => import('./pages/merchant/money/MoneyPages'), 'MoneyOwedPage');
const PayoutAccountPage = page(() => import('./pages/merchant/money/MoneyPages'), 'PayoutAccountPage');
const PayoutsPage = page(() => import('./pages/merchant/money/MoneyPages'), 'PayoutsPage');
const SettlementsPage = page(() => import('./pages/merchant/money/MoneyPages'), 'SettlementsPage');
const StoreLevelPage = page(() => import('./pages/merchant/money/MoneyPages'), 'StoreLevelPage');
const PlanPage = page(() => import('./pages/merchant/money/PlanPage'), 'PlanPage');
const AiSettingsPage = page(() => import('./pages/merchant/settings/AiPages'), 'AiSettingsPage');
const AwayMessagePage = page(() => import('./pages/merchant/settings/AiPages'), 'AwayMessagePage');
const ChatModePage = page(() => import('./pages/merchant/settings/AiPages'), 'ChatModePage');
const HoursPage = page(() => import('./pages/merchant/settings/AiPages'), 'HoursPage');
const PersonalityPage = page(() => import('./pages/merchant/settings/AiPages'), 'PersonalityPage');
const StoreBriefPage = page(() => import('./pages/merchant/settings/StoreBriefPage'), 'StoreBriefPage');
const ReviewRepliesPage = page(() => import('./pages/merchant/settings/AiPages'), 'ReviewRepliesPage');
const RulesPage = page(() => import('./pages/merchant/settings/AiPages'), 'RulesPage');
const ConsentLogPage = page(() => import('./pages/merchant/settings/StorePages'), 'ConsentLogPage');
const DeleteAccountPage = page(() => import('./pages/merchant/settings/StorePages'), 'DeleteAccountPage');
const DeliveryZonesPage = page(() => import('./pages/merchant/settings/StorePages'), 'DeliveryZonesPage');
const InviteTeammatePage = page(() => import('./pages/merchant/settings/StorePages'), 'InviteTeammatePage');
const NotificationsPage = page(() => import('./pages/merchant/settings/StorePages'), 'NotificationsPage');
const PrivacyLegalPage = page(() => import('./pages/merchant/settings/StorePages'), 'PrivacyLegalPage');
const StoreSettingsPage = page(() => import('./pages/merchant/settings/StorePages'), 'StoreSettingsPage');
const TeamPage = page(() => import('./pages/merchant/settings/StorePages'), 'TeamPage');
const CancelPlanPage = page(() => import('./pages/merchant/money/PlanSubPages'), 'CancelPlanPage');
const ChoosePlanPage = page(() => import('./pages/merchant/money/PlanSubPages'), 'ChoosePlanPage');
const CreditHistoryPage = page(() => import('./pages/merchant/money/PlanSubPages'), 'CreditHistoryPage');
const InvoicesPage = page(() => import('./pages/merchant/money/PlanSubPages'), 'InvoicesPage');
const RenewalPage = page(() => import('./pages/merchant/money/PlanSubPages'), 'RenewalPage');
const TopUpPage = page(() => import('./pages/merchant/money/PlanSubPages'), 'TopUpPage');
const LegalPage = page(() => import('./pages/public/LegalPage'), 'LegalPage');
const FeaturesPage = page(() => import('./pages/public/MarketingPages'), 'FeaturesPage');
const HowItWorksPage = page(() => import('./pages/public/MarketingPages'), 'HowItWorksPage');
const LandingPage = page(() => import('./pages/public/VmLandingPage'), 'LandingPage');
const PricingPage = page(() => import('./pages/public/PricingPage'), 'PricingPage');
const DemoPage = page(() => import('./pages/DemoPage'), 'DemoPage');
const ComponentGallery = page(() => import('./pages/dev/ComponentGallery'), 'ComponentGallery');
const ContactPage = page(() => import('./pages/public/ContactPage'), 'ContactPage');
const AboutPage = page(() => import('./pages/public/InfoPages'), 'AboutPage');
const BlogPage = page(() => import('./pages/public/InfoPages'), 'BlogPage');
const HelpPage = page(() => import('./pages/public/InfoPages'), 'HelpPage');
const AcceptInvitePage = page(() => import('./pages/auth/AcceptInvitePage'), 'AcceptInvitePage');
const WelcomePage = page(() => import('./pages/onboarding/WelcomePage'), 'WelcomePage');
const PlaceholderPage = page(() => import('./pages/PlaceholderPage'), 'PlaceholderPage');
const TrackOrderPage = page(() => import('./pages/public/TrackOrderPage'), 'TrackOrderPage');

const placeholder = (path: string, title: string): RouteObject => ({ path, element: <PlaceholderPage title={title} /> });

function MerchantApp() {
  return (
    <ActiveStoreProvider
      loading={<Skeleton className="m-4 h-screen" />}
      noStore={<Navigate to="/onboarding/store-profile" replace />}
      signedOut={<Navigate to="/login" replace />}
    >
      <AppStatusGate>
        <MerchantLayout />
      </AppStatusGate>
    </ActiveStoreProvider>
  );
}

/** Screen list from the UI/UX Plan, "All screens, by area". P0 first; P1 areas get placeholders. */
export const routes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      // Landing: VendorMind's landing (own nav and footer), rebranded.
      { index: true, element: <LandingPage /> },
      // Public marketing site (P0 core four, P1 rest)
      {
        element: <PublicLayout />,
        children: [
          { path: 'features', element: <FeaturesPage /> },
          { path: 'how-it-works', element: <HowItWorksPage /> },
          { path: 'pricing', element: <PricingPage /> },
          { path: 'about', element: <AboutPage /> },
          { path: 'blog', element: <BlogPage /> },
          { path: 'help', element: <HelpPage /> },
          { path: 'contact', element: <ContactPage /> },
          { path: 'privacy', element: <LegalPage slug="privacy" /> },
          { path: 'terms', element: <LegalPage slug="terms" /> },
          { path: 'legal/:doc', element: <LegalPage /> },
        ],
      },

      // Onboarding: welcome, then the ten steps (Figma prototype order). Sign up is step 1.
      { path: 'demo', element: <DemoPage /> },
      // Design-port review page; only in dev and sample-data builds.
      ...(import.meta.env.DEV || import.meta.env.VITE_API_MODE === 'mock' ? [{ path: 'dev/components', element: <ComponentGallery /> }] : []),
      { path: 'login', element: <LoginPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'verify-email', element: <VerifyEmailPage /> },
      { path: 'invite/:inviteId', element: <AcceptInvitePage /> },
      { path: 'signup', element: <Navigate to="/onboarding/create-account" replace /> },
      {
        path: 'onboarding',
        element: <OnboardingLayout />,
        children: [
          { index: true, element: <Navigate to="/onboarding/welcome" replace /> },
          { path: 'welcome', element: <WelcomePage /> },
          { path: ':step', element: <OnboardingStepRoute /> },
        ],
      },

      // Venddly staff area (API checks admin access)
      {
        path: 'admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="/admin/proofs" replace /> },
          { path: 'proofs', element: <AdminProofsPage /> },
        ],
      },

      // Merchant app
      {
        path: 'app',
        element: <MerchantApp />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'inbox', element: <InboxPage />, handle: { bleed: true } },
          { path: 'inbox/:conversationId', element: <InboxPage />, handle: { phoneFullScreen: true, bleed: true } },
          { path: 'inbox/:conversationId/options', element: <ChatOptionsPage />, handle: { phoneFullScreen: true } },
          { path: 'catalog', element: <CatalogPage /> },
          { path: 'catalog/new', element: <ProductFormPage /> },
          { path: 'catalog/:productId', element: <ProductDetailPage /> },
          { path: 'catalog/:productId/edit', element: <ProductFormPage /> },
          { path: 'catalog/:productId/cancellation', element: <CancellationPolicyPage /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/:orderId', element: <OrdersPage />, handle: { phoneFullScreen: true } },
          { path: 'orders/:orderId/refund', element: <RefundPage /> },
          { path: 'orders/:orderId/disputes/:disputeId', element: <DisputePage /> },
          { path: 'customers', element: <CustomersPage /> },
          { path: 'customers/ignore-list', element: <Navigate to="/app/settings/protected-chats" replace /> },
          { path: 'customers/:customerId', element: <CustomersPage /> },
          // Loop B: customer money via Paystack. Loop A (plans and credits) is under plan/.
          { path: 'money', element: <PayoutsPage /> },
          { path: 'money/settlements', element: <SettlementsPage /> },
          { path: 'money/level', element: <StoreLevelPage /> },
          { path: 'money/owed', element: <MoneyOwedPage /> },
          { path: 'money/transfer', element: <BankTransferPage /> },
          { path: 'plan', element: <PlanPage /> },
          { path: 'plan/choose', element: <ChoosePlanPage /> },
          { path: 'plan/top-up', element: <TopUpPage /> },
          { path: 'plan/renewal', element: <RenewalPage /> },
          { path: 'plan/cancel', element: <CancelPlanPage /> },
          { path: 'plan/invoices', element: <InvoicesPage /> },
          { path: 'plan/credits', element: <CreditHistoryPage /> },
          { path: 'ai', element: <AiSettingsPage /> },
          { path: 'ai/personality', element: <PersonalityPage /> },
          { path: 'ai/brief', element: <StoreBriefPage /> },
          { path: 'ai/rules', element: <RulesPage /> },
          { path: 'ai/hours', element: <HoursPage /> },
          { path: 'ai/chat-mode', element: <ChatModePage /> },
          { path: 'ai/away', element: <AwayMessagePage /> },
          { path: 'ai/review', element: <ReviewRepliesPage /> },
          { path: 'insights', element: <InsightsPage /> },
          { path: 'settings', element: <StoreSettingsPage /> },
          { path: 'settings/account', element: <AccountPage /> },
          { path: 'settings/delivery', element: <DeliveryZonesPage /> },
          { path: 'settings/notifications', element: <NotificationsPage /> },
          { path: 'settings/team', element: <TeamPage /> },
          { path: 'settings/team/invite', element: <InviteTeammatePage /> },
          { path: 'settings/privacy', element: <PrivacyLegalPage /> },
          { path: 'settings/privacy/consents', element: <ConsentLogPage /> },
          { path: 'settings/privacy/delete', element: <DeleteAccountPage /> },
          { path: 'settings/whatsapp', element: <WhatsAppSettingsPage /> },
          { path: 'settings/whatsapp/disconnect', element: <DisconnectWhatsAppPage /> },
          { path: 'settings/whatsapp/relink', element: <RelinkWhatsAppPage /> },
          { path: 'settings/payout', element: <PayoutAccountPage /> },
          { path: 'settings/protected-chats', element: <ProtectedChatsPage /> },
          placeholder('settings/:section', 'Settings'),
          { path: 'guide', element: <GuidePage /> },
          { path: 'notifications', element: <NotificationCenterPage /> },
          { path: 'more', element: <MorePage /> },
        ],
      },

      // Buyer order tracking and receipt (no login, no merchant shell)
      { path: 't/:trackingToken', element: <TrackOrderPage /> },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
