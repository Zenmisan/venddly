import type { ProofDocumentDto, ProofStatus } from '@venddly/shared';
import type { ApiClient } from './client';

/** Venddly staff routes (request #40 A4). The API allows only ADMIN_EMAILS / ADMIN_USER_IDS. */
export type AdminProof = ProofDocumentDto & { storeName: string; productName: string | null; productCategoryId: string | null };
export type AdminProofFilter = ProofStatus | 'ALL';

export const adminKeys = { proofs: (status: AdminProofFilter) => ['admin', 'proofs', status] as const };

export const listAdminProofs = (api: ApiClient, status: AdminProofFilter) => api.get<{ items: AdminProof[] }>(`/admin/proofs?status=${status}`);
export const reviewProof = (api: ApiClient, id: string, body: { status: 'VERIFIED_FOR_LISTING' | 'REJECTED'; reviewerNote?: string | null }) =>
  api.patch<{ proof: ProofDocumentDto }>(`/admin/proofs/${encodeURIComponent(id)}`, body);
