import { Compass } from 'lucide-react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { ApiError } from '../api/client';
import { STATE_ICONS, StatePage, StateScreen } from '../components/states/StateScreen';
import { Button } from '../components/ui/Button';
import { copy } from '../copy/en';

export function NotFoundPage() {
  return (
    <StatePage>
      <StateScreen
        icon={Compass}
        title={copy.errors.notFound}
        body="The link may be old or mistyped. Head back and try again."
        action={
          <Link to="/" className="btn-primary" style={{ textDecoration: 'none' }}>
            Go home
          </Link>
        }
      />
    </StatePage>
  );
}

/** Route error boundary: plain words, never raw error codes. */
export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  const offline = error instanceof ApiError && error.code === 'NETWORK_OFFLINE';
  return (
    <StatePage>
      <StateScreen
        icon={offline ? STATE_ICONS.offline : STATE_ICONS.error}
        title={offline ? 'You are offline' : 'Something went wrong'}
        body={offline ? copy.errors.offline : 'We could not load this. Check your connection and try again.'}
        action={<Button onClick={() => window.location.reload()}>Try again</Button>}
      />
    </StatePage>
  );
}
