import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { Skeleton } from './components/ui/Skeleton';
import { MerchantLayout } from './layouts/MerchantLayout';
import { AppStatusGate } from './components/states/AppStatusGate';
import { OnboardingLayout, OnboardingStepRoute } from './layouts/OnboardingLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/merchant/HomePage';
import { MorePage } from './pages/merchant/MorePage';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from './pages/auth/AuthPages';
import { ChatOptionsPage } from './pages/merchant/ChatOptionsPage';
import { InsightsPage } from './pages/merchant/InsightsPage';
import { CustomersPage } from './pages/merchant/CustomersPage';
import { GuidePage } from './pages/merchant/GuidePage';
import { InboxPage } from './pages/merchant/InboxPage';
import { CancellationPolicyPage } from './pages/merchant/CancellationPolicyPage';
import { CatalogPage } from './pages/merchant/CatalogPage';
import { DisconnectWhatsAppPage } from './pages/merchant/DisconnectWhatsAppPage';
import { DisputePage } from './pages/merchant/DisputePage';
import { RelinkWhatsAppPage } from './pages/merchant/RelinkWhatsAppPage';
import { ProtectedChatsPage, WhatsAppSettingsPage } from './pages/merchant/WhatsAppSettingsPage';
import { ProductDetailPage } from './pages/merchant/ProductDetailPage';
import { ProductFormPage } from './pages/merchant/ProductFormPage';
import { OrdersPage } from './pages/merchant/OrdersPage';
import { RefundPage } from './pages/merchant/RefundPage';
import { AccountPage } from './pages/merchant/settings/AccountPage';
import { NotificationCenterPage } from './pages/merchant/NotificationsPage';
import { BankTransferPage, MoneyOwedPage, PayoutAccountPage, PayoutsPage, SettlementsPage, StoreLevelPage } from './pages/merchant/money/MoneyPages';
import { PlanPage } from './pages/merchant/money/PlanPage';
import { AiSettingsPage, AwayMessagePage, ChatModePage, HoursPage, PersonalityPage, ReviewRepliesPage, RulesPage } from './pages/merchant/settings/AiPages';
import {
  ConsentLogPage,
  DeleteAccountPage,
  DeliveryZonesPage,
  InviteTeammatePage,
  NotificationsPage,
  PrivacyLegalPage,
  StoreSettingsPage,
  TeamPage,
} from './pages/merchant/settings/StorePages';
import { CancelPlanPage, ChoosePlanPage, CreditHistoryPage, InvoicesPage, RenewalPage, TopUpPage } from './pages/merchant/money/PlanSubPages';
import { LegalPage } from './pages/public/LegalPage';
import { FeaturesPage, HowItWorksPage } from './pages/public/MarketingPages';
import { LandingPage } from './pages/public/VmLandingPage';
import { PricingPage } from './pages/public/PricingPage';
import { DemoPage } from './pages/DemoPage';
import { ComponentGallery } from './pages/dev/ComponentGallery';
import { ContactPage } from './pages/public/ContactPage';
import { AboutPage, BlogPage, HelpPage } from './pages/public/InfoPages';
import { AcceptInvitePage } from './pages/auth/AcceptInvitePage';
import { NotFoundPage, RouteErrorPage } from './pages/NotFoundPage';
import { WelcomePage } from './pages/onboarding/WelcomePage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { TrackOrderPage } from './pages/public/TrackOrderPage';
import { ActiveStoreProvider } from './state/StoreContext';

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
          { path: 'catalog/new', element: <ProductFormPage />, handle: { phoneFullScreen: true } },
          { path: 'catalog/:productId', element: <ProductDetailPage />, handle: { phoneFullScreen: true } },
          { path: 'catalog/:productId/edit', element: <ProductFormPage />, handle: { phoneFullScreen: true } },
          { path: 'catalog/:productId/cancellation', element: <CancellationPolicyPage />, handle: { phoneFullScreen: true } },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/:orderId', element: <OrdersPage />, handle: { phoneFullScreen: true } },
          { path: 'orders/:orderId/refund', element: <RefundPage />, handle: { phoneFullScreen: true } },
          { path: 'orders/:orderId/disputes/:disputeId', element: <DisputePage />, handle: { phoneFullScreen: true } },
          { path: 'customers', element: <CustomersPage /> },
          { path: 'customers/ignore-list', element: <Navigate to="/app/settings/protected-chats" replace /> },
          { path: 'customers/:customerId', element: <CustomersPage /> },
          // Loop B: customer money via Paystack. Loop A (plans and credits) is under plan/.
          { path: 'money', element: <PayoutsPage /> },
          { path: 'money/settlements', element: <SettlementsPage />, handle: { phoneFullScreen: true } },
          { path: 'money/level', element: <StoreLevelPage />, handle: { phoneFullScreen: true } },
          { path: 'money/owed', element: <MoneyOwedPage />, handle: { phoneFullScreen: true } },
          { path: 'money/transfer', element: <BankTransferPage />, handle: { phoneFullScreen: true } },
          { path: 'plan', element: <PlanPage /> },
          { path: 'plan/choose', element: <ChoosePlanPage />, handle: { phoneFullScreen: true } },
          { path: 'plan/top-up', element: <TopUpPage />, handle: { phoneFullScreen: true } },
          { path: 'plan/renewal', element: <RenewalPage />, handle: { phoneFullScreen: true } },
          { path: 'plan/cancel', element: <CancelPlanPage />, handle: { phoneFullScreen: true } },
          { path: 'plan/invoices', element: <InvoicesPage />, handle: { phoneFullScreen: true } },
          { path: 'plan/credits', element: <CreditHistoryPage />, handle: { phoneFullScreen: true } },
          { path: 'ai', element: <AiSettingsPage /> },
          { path: 'ai/personality', element: <PersonalityPage />, handle: { phoneFullScreen: true } },
          { path: 'ai/rules', element: <RulesPage />, handle: { phoneFullScreen: true } },
          { path: 'ai/hours', element: <HoursPage />, handle: { phoneFullScreen: true } },
          { path: 'ai/chat-mode', element: <ChatModePage />, handle: { phoneFullScreen: true } },
          { path: 'ai/away', element: <AwayMessagePage />, handle: { phoneFullScreen: true } },
          { path: 'ai/review', element: <ReviewRepliesPage />, handle: { phoneFullScreen: true } },
          { path: 'insights', element: <InsightsPage /> },
          { path: 'settings', element: <StoreSettingsPage /> },
          { path: 'settings/account', element: <AccountPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/delivery', element: <DeliveryZonesPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/notifications', element: <NotificationsPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/team', element: <TeamPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/team/invite', element: <InviteTeammatePage />, handle: { phoneFullScreen: true } },
          { path: 'settings/privacy', element: <PrivacyLegalPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/privacy/consents', element: <ConsentLogPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/privacy/delete', element: <DeleteAccountPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/whatsapp', element: <WhatsAppSettingsPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/whatsapp/disconnect', element: <DisconnectWhatsAppPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/whatsapp/relink', element: <RelinkWhatsAppPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/payout', element: <PayoutAccountPage />, handle: { phoneFullScreen: true } },
          { path: 'settings/protected-chats', element: <ProtectedChatsPage />, handle: { phoneFullScreen: true } },
          placeholder('settings/:section', 'Settings'),
          { path: 'guide', element: <GuidePage /> },
          { path: 'notifications', element: <NotificationCenterPage />, handle: { phoneFullScreen: true } },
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
