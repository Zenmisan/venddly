import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { queryKeys } from '../../api/endpoints';
import { cancelPlan, getMoneyOverview, payDebt, getPlans, listInvoices, listLedger, listSettlements, moneyKeys, subscribe, topUp } from '../../api/money';
import { useActiveStore } from '../../state/StoreContext';

export function useMoneyOverview() {
  const { store } = useActiveStore();
  return useQuery({ queryKey: moneyKeys.overview(store.id), queryFn: () => getMoneyOverview(api, store.id) });
}
export const usePlans = () => useQuery({ queryKey: moneyKeys.plans, queryFn: () => getPlans(api), staleTime: 3_600_000 });
export function useSettlements() {
  const { store } = useActiveStore();
  return useQuery({ queryKey: moneyKeys.settlements(store.id), queryFn: () => listSettlements(api, store.id) });
}
export function useLedger() {
  const { store } = useActiveStore();
  return useQuery({ queryKey: moneyKeys.ledger(store.id), queryFn: () => listLedger(api, store.id) });
}
export function useInvoices() {
  const { store } = useActiveStore();
  return useQuery({ queryKey: moneyKeys.invoices(store.id), queryFn: () => listInvoices(api, store.id) });
}

/** Paystack checkout: go to the hosted page. Sample-data mode returns mock:// and stays put. */
export function goToCheckout(url: string): boolean {
  if (url.startsWith('mock://')) return false;
  window.location.assign(url);
  return true;
}

export function useBillingActions() {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  const onSuccess = () =>
    Promise.all([qc.invalidateQueries({ queryKey: moneyKeys.all(store.id) }), qc.invalidateQueries({ queryKey: queryKeys.statusStrip(store.id) })]);
  return {
    subscribe: useMutation({ mutationFn: (b: Parameters<typeof subscribe>[2]) => subscribe(api, store.id, b), onSuccess }),
    topUp: useMutation({ mutationFn: (packageId: string) => topUp(api, store.id, { packageId, acceptedExpiryAndNoRefund: true }), onSuccess }),
    cancel: useMutation({ mutationFn: () => cancelPlan(api, store.id), onSuccess }),
    payDebt: useMutation({ mutationFn: () => payDebt(api, store.id), onSuccess }),
  };
}

export const MONEY_ERROR = 'That did not go through. Check your connection and try again.';
