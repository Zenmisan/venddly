import type { ProofDocumentDto, ProofType } from '@venddly/shared';
import type { ApiClient } from './client';

/** Proof documents for regulated categories (request #40). */
const base = (storeId: string) => `/stores/${encodeURIComponent(storeId)}/proofs`;

export const proofKeys = { all: (storeId: string) => ['proofs', storeId] as const };

export interface NewProof {
  productId: string | null;
  type: ProofType;
  number?: string | null;
  fileUrl: string;
  expiresAt?: string | null;
}

export const listProofs = (api: ApiClient, storeId: string) => api.get<{ items: ProofDocumentDto[] }>(base(storeId));
export const proofUploadUrl = (api: ApiClient, storeId: string, contentType: string, sizeBytes: number) =>
  api.post<{ uploadUrl: string; publicUrl: string }>(`${base(storeId)}/upload-url`, { contentType, sizeBytes });
export const createProof = (api: ApiClient, storeId: string, body: NewProof) => api.post<{ proof: ProofDocumentDto }>(base(storeId), body);
export const deleteProof = (api: ApiClient, storeId: string, id: string) => api.delete<{ ok: true }>(`${base(storeId)}/${encodeURIComponent(id)}`);
