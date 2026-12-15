import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { type ProductInput, catalogKeys, createProduct, deleteProduct, getProduct, listProducts, productUploadUrl, updateProduct } from '../../api/catalog';
import { queryKeys } from '../../api/endpoints';
import { type NewProof, createProof, listProofs, proofKeys, proofUploadUrl } from '../../api/proofs';
import { useActiveStore } from '../../state/StoreContext';

export function useProducts(q = '') {
  const { store } = useActiveStore();
  return useQuery({ queryKey: catalogKeys.list(store.id, q), queryFn: () => listProducts(api, store.id, q) });
}

export function useProduct(id: string | undefined) {
  const { store } = useActiveStore();
  const q = useQuery({
    queryKey: catalogKeys.detail(store.id, id ?? ''),
    queryFn: () => getProduct(api, store.id, id!),
    enabled: Boolean(id),
    retry: (n, e) => (e as { status?: number }).status !== 404 && n < 2,
  });
  return { ...q, isPending: Boolean(id) && q.isPending, product: q.data?.product };
}

export function useCatalogActions() {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  const onSuccess = () =>
    Promise.all([qc.invalidateQueries({ queryKey: catalogKeys.all(store.id) }), qc.invalidateQueries({ queryKey: queryKeys.home(store.id) })]);
  return {
    create: useMutation({ mutationFn: (b: ProductInput) => createProduct(api, store.id, b), onSuccess }),
    update: useMutation({ mutationFn: ({ id, ...b }: ProductInput & { id: string }) => updateProduct(api, store.id, id, b), onSuccess }),
    remove: useMutation({ mutationFn: (id: string) => deleteProduct(api, store.id, id), onSuccess }),
    /** R2 presigned PUT: ask for a URL, upload the file there, keep the public URL. */
    uploadPhoto: async (file: File) => {
      const { uploadUrl, publicUrl } = await productUploadUrl(api, store.id, file.type, file.size);
      if (!uploadUrl.startsWith('mock://')) {
        const res = await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
        if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      }
      return publicUrl;
    },
  };
}

export function useProofs() {
  const { store } = useActiveStore();
  return useQuery({ queryKey: proofKeys.all(store.id), queryFn: () => listProofs(api, store.id) });
}

/** Upload a proof file to R2, then record it. Refreshes proofs and products (sellable changes). */
export function useProofActions() {
  const { store } = useActiveStore();
  const qc = useQueryClient();
  return {
    submit: async (file: File, proof: Omit<NewProof, 'fileUrl'>) => {
      const { uploadUrl, publicUrl } = await proofUploadUrl(api, store.id, file.type, file.size);
      if (!uploadUrl.startsWith('mock://')) {
        const res = await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
        if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      }
      const r = await createProof(api, store.id, { ...proof, fileUrl: publicUrl });
      await Promise.all([qc.invalidateQueries({ queryKey: proofKeys.all(store.id) }), qc.invalidateQueries({ queryKey: catalogKeys.all(store.id) })]);
      return r.proof;
    },
  };
}
