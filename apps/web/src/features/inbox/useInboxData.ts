import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { API_MODE, api } from '../../api';
import {
  addToIgnoreList,
  getConversation,
  inboxKeys,
  listConversations,
  markPersonal,
  sendMessage,
  setTakeover,
} from '../../api/inbox';
import { queryKeys } from '../../api/endpoints';
import { notificationKeys } from '../../api/notifications';
import { useActiveStore } from '../../state/StoreContext';

export function useConversations(filter: string, q: string) {
  const { store } = useActiveStore();
  return useQuery({
    queryKey: inboxKeys.list(store.id, filter, q),
    queryFn: () => listConversations(api, store.id, filter, q),
    refetchInterval: 20_000, // fallback; the WebSocket refreshes sooner
  });
}

export function useConversation(id: string | undefined) {
  const { store } = useActiveStore();
  return useQuery({
    queryKey: inboxKeys.detail(store.id, id ?? ''),
    queryFn: () => getConversation(api, store.id, id!),
    enabled: Boolean(id),
  });
}

/** Mutations refresh the list, the open chat, the status strip and Home (handoff counts). */
export function useInboxActions(id: string) {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: inboxKeys.all(store.id) }),
      qc.invalidateQueries({ queryKey: queryKeys.statusStrip(store.id) }),
      qc.invalidateQueries({ queryKey: queryKeys.home(store.id) }),
    ]);
  return {
    send: useMutation({ mutationFn: (content: string) => sendMessage(api, store.id, id, content), onSuccess: refresh }),
    takeOver: useMutation({ mutationFn: () => setTakeover(api, store.id, id, 'TAKEOVER'), onSuccess: refresh }),
    resume: useMutation({ mutationFn: () => setTakeover(api, store.id, id, 'RESUME_AI'), onSuccess: refresh }),
    markPersonal: useMutation({ mutationFn: () => markPersonal(api, store.id, id), onSuccess: refresh }),
    ignore: useMutation({
      mutationFn: (c: { phoneNumber: string; displayName?: string }) => addToIgnoreList(api, store.id, c),
      onSuccess: refresh,
    }),
  };
}

const INBOX_EVENTS = new Set(['message.received', 'message.sent', 'conversation.updated']);

/** Live updates from GET /api/v1/ws (contract section 10). Reconnects with backoff; live mode only. */
export function useInboxSocket() {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  useEffect(() => {
    if (API_MODE !== 'live') return;
    let ws: WebSocket | null = null;
    let retry = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closed = false;
    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${proto}://${window.location.host}/api/v1/ws?storeId=${encodeURIComponent(store.id)}`);
      ws.onopen = () => {
        retry = 0;
      };
      ws.onmessage = (e) => {
        try {
          const env = JSON.parse(String(e.data)) as { event?: string };
          if (env.event === 'notification.new') void qc.invalidateQueries({ queryKey: notificationKeys.list(store.id) });
          if (env.event && INBOX_EVENTS.has(env.event)) {
            void qc.invalidateQueries({ queryKey: inboxKeys.all(store.id) });
            void qc.invalidateQueries({ queryKey: queryKeys.statusStrip(store.id) });
          }
        } catch {
          /* ignore malformed frames */
        }
      };
      ws.onclose = () => {
        if (closed) return;
        timer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** retry++));
      };
    };
    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      ws?.close();
    };
  }, [store.id, qc]);
}
