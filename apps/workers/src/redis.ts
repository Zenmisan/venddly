import Redis from 'ioredis';

const REDIS_URL = process.env['REDIS_URL'] || 'redis://127.0.0.1:6379';

export const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

export interface StoreRealtimeEvent {
  event:
    | 'message.received'
    | 'message.sent'
    | 'conversation.updated'
    | 'order.created'
    | 'order.updated'
    | 'whatsapp.status'
    | 'billing.alert'
    | 'notification.new';
  storeId: string;
  timestamp: string;
  data: Record<string, unknown>;
}

export async function publishStoreEvent(
  storeId: string,
  event: StoreRealtimeEvent['event'],
  data: Record<string, unknown>,
): Promise<void> {
  const payload: StoreRealtimeEvent = {
    event,
    storeId,
    timestamp: new Date().toISOString(),
    data,
  };
  await redis.publish(`venddly:events:${storeId}`, JSON.stringify(payload));
}
