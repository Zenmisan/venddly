import type { CreateProductInput, ProductWithVariants } from '@venddly/shared';
import type { ApiClient } from './client';

/** Catalog routes (docs/API_CONTRACT.md section 5). */
export type ProductInput = Partial<CreateProductInput>;

const base = (storeId: string) => `/stores/${encodeURIComponent(storeId)}/products`;

export const catalogKeys = {
  all: (storeId: string) => ['products', storeId] as const,
  list: (storeId: string, q: string) => ['products', storeId, 'list', q] as const,
  detail: (storeId: string, id: string) => ['products', storeId, 'detail', id] as const,
};

export const listProducts = (api: ApiClient, storeId: string, q = '') =>
  api.get<{ items: ProductWithVariants[]; nextCursor: string | null }>(
    `${base(storeId)}?limit=100&includeHidden=true${q ? `&q=${encodeURIComponent(q)}` : ''}`,
  );
export const getProduct = (api: ApiClient, storeId: string, id: string) =>
  api.get<{ product: ProductWithVariants }>(`${base(storeId)}/${encodeURIComponent(id)}`);
export const createProduct = (api: ApiClient, storeId: string, body: ProductInput) => api.post<{ product: ProductWithVariants }>(base(storeId), body);
export const updateProduct = (api: ApiClient, storeId: string, id: string, body: ProductInput) =>
  api.patch<{ product: ProductWithVariants }>(`${base(storeId)}/${encodeURIComponent(id)}`, body);
export const deleteProduct = (api: ApiClient, storeId: string, id: string) => api.delete<{ ok: true }>(`${base(storeId)}/${encodeURIComponent(id)}`);
export const productUploadUrl = (api: ApiClient, storeId: string, contentType: string, sizeBytes: number) =>
  api.post<{ uploadUrl: string; publicUrl: string }>(`${base(storeId)}/upload-url`, { contentType, sizeBytes });
