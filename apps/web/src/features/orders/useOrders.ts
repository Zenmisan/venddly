import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { queryKeys } from '../../api/endpoints';
import {
  type OverLimitAction,
  acceptDispute,
  decideOverLimit,
  disputeUploadUrl,
  getOrder,
  listOrders,
  orderKeys,
  refundOrder,
  resendPaymentLink,
  sendDisputeEvidence,
  setOrderStatus,
} from '../../api/orders';
import { useActiveStore } from '../../state/StoreContext';
import { orderFilterStatuses } from './ordersModel';

export function useOrderList(filter: string) {
  const { store } = useActiveStore();
  return useQuery({
    queryKey: orderKeys.list(store.id, filter),
    queryFn: () => listOrders(api, store.id, orderFilterStatuses(filter)),
    refetchInterval: 30_000,
  });
}

export function useOrder(id: string | undefined) {
  const { store } = useActiveStore();
  return useQuery({ queryKey: orderKeys.detail(store.id, id ?? ''), queryFn: () => getOrder(api, store.id, id!), enabled: Boolean(id) });
}

export function useOrderActions(id: string) {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: orderKeys.all(store.id) }),
      qc.invalidateQueries({ queryKey: queryKeys.home(store.id) }),
    ]);
  return {
    setStatus: useMutation({ mutationFn: (s: Parameters<typeof setOrderStatus>[3]) => setOrderStatus(api, store.id, id, s), onSuccess }),
    refund: useMutation({ mutationFn: (b: Parameters<typeof refundOrder>[3]) => refundOrder(api, store.id, id, b), onSuccess }),
    overLimit: useMutation({ mutationFn: (a: OverLimitAction) => decideOverLimit(api, store.id, id, a), onSuccess }),
    resend: useMutation({ mutationFn: () => resendPaymentLink(api, store.id, id), onSuccess }),
    evidence: useMutation({
      mutationFn: ({ disputeId, ...b }: { disputeId: string; evidenceUrls: string[]; note?: string }) => sendDisputeEvidence(api, store.id, disputeId, b),
      onSuccess,
    }),
    acceptDispute: useMutation({ mutationFn: (disputeId: string) => acceptDispute(api, store.id, disputeId), onSuccess }),
    /** R2 presigned PUT for dispute proof. */
    uploadProof: async (disputeId: string, file: File) => {
      const { uploadUrl, publicUrl } = await disputeUploadUrl(api, store.id, disputeId, file.type, file.size);
      if (!uploadUrl.startsWith('mock://')) {
        const res = await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
        if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      }
      return publicUrl;
    },
  };
}

export const ACTION_ERROR = 'That did not go through. Check your connection and try again.';
