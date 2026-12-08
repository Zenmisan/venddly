import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { appStatus, useAppStatus } from '../../state/appStatus';
import { Button } from '../ui/Button';
import { STATE_ICONS, StateScreen } from './StateScreen';

/** Session expired and maintenance (Figma 16:2308, 16:2327) replace the whole merchant app. */
export function AppStatusGate({ children }: { children: ReactNode }) {
  const status = useAppStatus();
  const navigate = useNavigate();
  const location = useLocation();
  if (status === 'signed-out') {
    return (
      <main className="flex min-h-dvh flex-col bg-canvas">
        <StateScreen
          icon={STATE_ICONS.signedOut}
          title="You were signed out"
          body="Sign in again to continue where you stopped."
          action={
            <Button
              onClick={() => {
                appStatus.reset();
                navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
              }}
            >
              Sign in
            </Button>
          }
        />
      </main>
    );
  }
  if (status === 'maintenance') {
    return (
      <main className="flex min-h-dvh flex-col bg-canvas">
        <StateScreen
          icon={STATE_ICONS.maintenance}
          title="Back in a few minutes"
          body="We are making Venddly better. Your AI keeps replying meanwhile."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                appStatus.reset();
                window.location.reload();
              }}
            >
              Try again
            </Button>
          }
        />
      </main>
    );
  }
  return children;
}
