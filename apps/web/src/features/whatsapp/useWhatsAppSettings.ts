import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { addToIgnoreList } from '../../api/inbox';
import { queryKeys } from '../../api/endpoints';
import { getWhatsAppStatus, listIgnored, listSynced, removeIgnored, resetWhatsApp, whatsappKeys } from '../../api/whatsapp';
import { useActiveStore } from '../../state/StoreContext';

export function useWhatsAppStatus() {
  const { store } = useActiveStore();
  return useQuery({ queryKey: whatsappKeys.status(store.id), queryFn: () => getWhatsAppStatus(api, store.id) });
}
export function useIgnored(q: string) {
  const { store } = useActiveStore();
  return useQuery({ queryKey: whatsappKeys.ignore(store.id, q), queryFn: () => listIgnored(api, store.id, q) });
}
export function useSynced(q: string, enabled: boolean) {
  const { store } = useActiveStore();
  return useQuery({ queryKey: whatsappKeys.synced(store.id, q), queryFn: () => listSynced(api, store.id, q), enabled });
}
export function useWhatsAppActions() {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  const onSuccess = () =>
    Promise.all([qc.invalidateQueries({ queryKey: whatsappKeys.all(store.id) }), qc.invalidateQueries({ queryKey: queryKeys.statusStrip(store.id) })]);
  return {
    reset: useMutation({ mutationFn: () => resetWhatsApp(api, store.id), onSuccess }),
    remove: useMutation({ mutationFn: (id: string) => removeIgnored(api, store.id, id), onSuccess }),
    add: useMutation({ mutationFn: (c: { phoneNumber: string; displayName?: string }) => addToIgnoreList(api, store.id, c), onSuccess }),
  };
}

/** 2348030000000 to +234 803 000 0000. */
export function displayPhone(p: string | null | undefined): string {
  if (!p) return '';
  const m = p.replace(/^\+/, '').match(/^234(\d{3})(\d{3})(\d{4})$/);
  return m ? `+234 ${m[1]} ${m[2]} ${m[3]}` : p;
}
