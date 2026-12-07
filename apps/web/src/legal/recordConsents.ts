import { api } from '../api';
import { recordConsent } from '../api/endpoints';
import { type ConsentKey, consentRecords } from './consents';

/** Saves every document a tick box covers to the consent log. Throws if any save fails. */
export async function recordConsents(key: ConsentKey, storeId?: string | null): Promise<void> {
  for (const r of consentRecords(key)) {
    await recordConsent(api, { ...r, ...(storeId ? { storeId } : {}) });
  }
}
