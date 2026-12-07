import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { Skeleton } from './components/ui/Skeleton';
import { MerchantLayout } from './layouts/MerchantLayout';
import { OnboardingLayout, OnboardingStepRoute } from './layouts/OnboardingLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/merchant/HomePage';
import { MorePage } from './pages/merchant/MorePage';
import { LoginPage } from './pages/LoginPage';
import { ChatOptionsPage } from './pages/merchant/ChatOptionsPage';
import { InboxPage } from './pages/merchant/InboxPage';
import { LegalPage } from './pages/public/LegalPage';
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
      <MerchantLayout />
    </ActiveStoreProvider>
  );
}

/** Screen list from the UI/UX Plan, "All screens, by area". P0 first; P1 areas get placeholders. */
export const routes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      // Public marketing site (P0 core four, P1 rest)
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <PlaceholderPage title="Venddly" /> },
          placeholder('features', 'Features'),
          placeholder('how-it-works', 'How it works'),
          placeholder('pricing', 'Pricing'),
          placeholder('about', 'About'),
          placeholder('blog', 'Blog'),
          placeholder('help', 'Help center'),
          placeholder('contact', 'Contact'),
          { path: 'privacy', element: <LegalPage slug="privacy" /> },
          { path: 'terms', element: <LegalPage slug="terms" /> },
          { path: 'legal/:doc', element: <LegalPage /> },
          // Account (Neon Auth wiring lands in Milestone 2)
          placeholder('forgot-password', 'Forgot password'),
          placeholder('verify-email', 'Verify your email'),
          placeholder('invite/:token', 'Accept team invite'),
        ],
      },

      // Onboarding: welcome, then the ten steps (Figma prototype order). Sign up is step 1.
      { path: 'login', element: <LoginPage /> },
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
          placeholder('notifications', 'Notifications'),
          { path: 'inbox', element: <InboxPage /> },
          { path: 'inbox/:conversationId', element: <InboxPage />, handle: { phoneFullScreen: true } },
          { path: 'inbox/:conversationId/options', element: <ChatOptionsPage />, handle: { phoneFullScreen: true } },
          placeholder('orders', 'Orders'),
          placeholder('orders/:orderId', 'Order detail'),
          placeholder('catalog', 'Catalog'),
          placeholder('catalog/new', 'Add product'),
          placeholder('catalog/upload', 'Bulk upload'),
          placeholder('catalog/:productId', 'Edit product'),
          placeholder('customers', 'Customers'),
          placeholder('customers/ignore-list', 'Ignore list'),
          placeholder('customers/:customerId', 'Customer'),
          placeholder('money', 'Money'),
          placeholder('money/settlements', 'Settlements'),
          placeholder('money/top-up', 'Top up AI credits'),
          placeholder('money/ledger', 'Credit usage history'),
          placeholder('plan', 'Plan and credits'),
          placeholder('ai', 'AI settings'),
          placeholder('insights', 'Insights'),
          placeholder('settings', 'Settings'),
          placeholder('settings/:section', 'Settings'),
          placeholder('guide', 'Platform guide'),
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
