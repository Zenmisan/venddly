import type { ApiClient } from './client';

/** Practice chat with the store's own AI (POST /stores/:storeId/ai/sandbox). Nothing is sent on WhatsApp. */
export interface SandboxTurn {
  role: 'user' | 'assistant';
  content: string;
}

export function sendSandboxMessage(api: ApiClient, storeId: string, message: string, history: SandboxTurn[]) {
  return api.post<{ reply: string }>(`/stores/${encodeURIComponent(storeId)}/ai/sandbox`, { message, history });
}
