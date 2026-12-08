import { Compass } from 'lucide-react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { ApiError } from '../api/client';
import { STATE_ICONS, StateScreen } from '../components/states/StateScreen';
import { Button, buttonClass } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { copy } from '../copy/en';

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <EmptyState
        icon={Compass}
        title={copy.errors.notFound}
        action={
          <Link to="/" className={buttonClass({ variant: 'secondary' })}>
            Go home
          </Link>
        }
      />
    </main>
  );
}

/** Route error boundary: plain words, never raw error codes. */
export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  const offline = error instanceof ApiError && error.code === 'NETWORK_OFFLINE';
  return (
    <main className="flex min-h-dvh flex-col bg-canvas">
      <StateScreen
        icon={offline ? STATE_ICONS.offline : STATE_ICONS.error}
        title={offline ? 'You are offline' : 'Something went wrong'}
        body={offline ? copy.errors.offline : 'We could not load this. Check your connection and try again.'}
        action={<Button onClick={() => window.location.reload()}>Try again</Button>}
      />
    </main>
  );
}
