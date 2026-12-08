import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { API_MODE, api } from '../../api';
import { mockPairingCode } from '../onboarding/mockServices';
import { type PairMode, type PairingView, type WhatsAppStatusDto, pairingView } from './pairing';

const POLL_MS = 2000;

/**
 * Starts WhatsApp linking and follows it until connected.
 * Live: POST /stores/:id/whatsapp/pair, then polls GET /whatsapp/status every 2 s (the fleet writes
 * the pairing code or QR there, and status CONNECTED once the phone accepts).
 * Mock: a fake code or QR after a short wait; `confirmMock` stands in for the phone accepting.
 */
export function useWhatsAppPairing(storeId: string | null) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<PairMode | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [requestError, setRequestError] = useState<string>();
  const [mockStatus, setMockStatus] = useState<WhatsAppStatusDto>({ status: 'DISCONNECTED' });

  const statusKey = ['whatsapp-status', storeId, attempt] as const;
  const live = API_MODE === 'live';
  const statusQuery = useQuery({
    queryKey: statusKey,
    queryFn: () => api.get<WhatsAppStatusDto>(`/stores/${encodeURIComponent(storeId!)}/whatsapp/status`),
    enabled: live && Boolean(storeId) && mode !== null,
    refetchInterval: (q) => (q.state.data?.status === 'CONNECTED' ? false : POLL_MS),
  });

  const start = useCallback(
    async (nextMode: PairMode, phoneNumber?: string) => {
      setRequestError(undefined);
      setMode(nextMode);
      setAttempt((a) => a + 1);
      if (!live) {
        setMockStatus({ status: 'PAIRING' });
        setTimeout(
          () =>
            setMockStatus(
              nextMode === 'QR'
                ? { status: 'PAIRING', qrCode: `venddly-sample-qr-${Date.now()}` }
                : { status: 'PAIRING', pairingCode: mockPairingCode().replace('-', '') },
            ),
          600,
        );
        return;
      }
      if (!storeId) {
        setRequestError('Create your store first: go back to Store profile.');
        return;
      }
      try {
        await api.post(`/stores/${encodeURIComponent(storeId)}/whatsapp/pair`, {
          mode: nextMode,
          ...(nextMode === 'PAIRING_CODE' && phoneNumber ? { phoneNumber } : {}),
        });
        await queryClient.invalidateQueries({ queryKey: ['whatsapp-status', storeId] });
      } catch {
        setRequestError('We could not start linking. Check your connection and try again.');
      }
    },
    [live, storeId, queryClient],
  );

  const confirmMock = useCallback(() => {
    setMockStatus({ status: 'CONNECTED', phoneNumber: null });
    if (storeId) void api.post(`/stores/${encodeURIComponent(storeId)}/whatsapp/mock-connect`, {}).then(() => queryClient.invalidateQueries());
  }, [storeId, queryClient]);

  const status = live ? statusQuery.data : mockStatus;
  const view: PairingView | null = mode && status ? pairingView(status, mode) : mode ? { phase: 'waiting' } : null;

  return { mode, view, start, requestError, isLive: live, confirmMock, status };
}
