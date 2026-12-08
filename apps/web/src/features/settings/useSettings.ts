import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { ApiError } from '../../api/client';
import { queryKeys } from '../../api/endpoints';
import * as s from '../../api/settings';
import { useActiveStore } from '../../state/StoreContext';
import { parseHours } from './settingsModel';

export const SAVE_ERROR = 'We could not save your changes. Check your connection and try again.';

/** A proposed route (api_requests #21) that the server does not have yet. */
export const isMissingRoute = (e: unknown) => e instanceof ApiError && (e.status === 404 || e.status === 405 || e.status === 501);

export function useStoreSettings() {
  const { store } = useActiveStore();
  return useQuery({
    queryKey: s.settingsKeys.settings(store.id),
    queryFn: () => s.getSettings(api, store.id),
    select: (d) => ({ ...d, hours: parseHours(d.businessHours) }),
  });
}

function useStoreQuery<T>(key: (id: string) => readonly unknown[], fn: (storeId: string) => Promise<T>) {
  const { store } = useActiveStore();
  return useQuery({ queryKey: key(store.id), queryFn: () => fn(store.id), retry: (n, e) => !isMissingRoute(e) && n < 2 });
}
export const useZones = () => useStoreQuery(s.settingsKeys.zones, (id) => s.listZones(api, id));
export const useRules = () => useStoreQuery(s.settingsKeys.rules, (id) => s.listRules(api, id));
export const useTeam = () => useStoreQuery(s.settingsKeys.team, (id) => s.listTeam(api, id));
export const useConsents = () => useStoreQuery(s.settingsKeys.consents, (id) => s.listConsents(api, id));
export const useReviews = () => useStoreQuery(s.settingsKeys.reviews, (id) => s.listReviews(api, id));

/** All settings writes; each refreshes settings, the status strip and /me (store name, isLive). */
export function useSettingsActions() {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: s.settingsKeys.all(store.id) }),
      qc.invalidateQueries({ queryKey: queryKeys.statusStrip(store.id) }),
      qc.invalidateQueries({ queryKey: queryKeys.me }),
    ]);
  const m = <A,>(fn: (storeId: string, a: A) => Promise<unknown>) => useMutation({ mutationFn: (a: A) => fn(store.id, a), onSuccess });
  return {
    profile: m((id, b: Parameters<typeof s.updateProfile>[2]) => s.updateProfile(api, id, b)),
    greeting: m((id, b: Parameters<typeof s.updateGreeting>[2]) => s.updateGreeting(api, id, b)),
    hours: m((id, b: Parameters<typeof s.updateHours>[2]) => s.updateHours(api, id, b)),
    guardrails: m((id, b: Parameters<typeof s.updateGuardrails>[2]) => s.updateGuardrails(api, id, b)),
    notifications: m((id, b: Parameters<typeof s.updateNotifications>[2]) => s.updateNotifications(api, id, b)),
    live: m((id, b: Parameters<typeof s.setLive>[2]) => s.setLive(api, id, b)),
    addZone: m((id, b: Parameters<typeof s.createZone>[2]) => s.createZone(api, id, b)),
    editZone: m((id, b: { zoneId: string } & Parameters<typeof s.updateZone>[3]) => { const { zoneId, ...rest } = b; return s.updateZone(api, id, zoneId, rest); }),
    removeZone: m((id, zoneId: string) => s.deleteZone(api, id, zoneId)),
    addRule: m((id, b: Parameters<typeof s.createRule>[2]) => s.createRule(api, id, b)),
    removeRule: m((id, ruleId: string) => s.deleteRule(api, id, ruleId)),
    setRole: m((id, b: { memberId: string; role: Parameters<typeof s.updateMember>[3] }) => s.updateMember(api, id, b.memberId, b.role)),
    removeMember: m((id, memberId: string) => s.removeMember(api, id, memberId)),
    invite: m((id, b: Parameters<typeof s.inviteMember>[2]) => s.inviteMember(api, id, b)),
    review: m((id, b: { reviewId: string; verdict: 'OK' | 'WRONG'; correctAnswer?: string }) => s.resolveReview(api, id, b.reviewId, b)),
  };
}
