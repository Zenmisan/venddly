import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { listNotifications, notificationKeys, readAllNotifications } from '../../api/notifications';
import { useActiveStore } from '../../state/StoreContext';

/** The live socket only runs on Inbox, so the bell also checks every minute. */
export function useNotifications() {
  const { store } = useActiveStore();
  return useQuery({ queryKey: notificationKeys.list(store.id), queryFn: () => listNotifications(api, store.id), refetchInterval: 60_000 });
}

export function useReadAll() {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => readAllNotifications(api, store.id), onSuccess: () => qc.invalidateQueries({ queryKey: notificationKeys.list(store.id) }) });
}
