import { Queue } from 'bullmq';
import { redis } from './redis';

export const INBOUND_QUEUE = 'venddly-inbound';
export const OUTBOUND_QUEUE = 'venddly-outbound';
export const RELEASE_RESERVATION_QUEUE = 'venddly-release-reservation';
export const EMBED_PRODUCT_QUEUE = 'venddly-embed-product';

export interface InboundMessageJob {
  storeId: string;
  channel: 'WHATSAPP' | 'TELEGRAM';
  replyJid: string;
  customerPhone?: string;
  customerLid?: string;
  customerName?: string;
  whatsappMsgId: string;
  content: string;
  mediaType?: 'text' | 'audio' | 'location' | 'image';
  timestamp: number;
}

export interface OutboundMessageJob {
  storeId: string;
  channel: 'WHATSAPP' | 'TELEGRAM';
  replyJid: string;
  content: string;
  mediaUrl?: string;
  conversationId?: string;
}

export interface ReleaseReservationJob {
  orderId: string;
}

export interface EmbedProductJob {
  productId: string;
  storeId: string;
}

const queueOpts = { connection: redis as unknown as { host: string } };

export const inboundQueue = new Queue<InboundMessageJob>(INBOUND_QUEUE, queueOpts);
export const outboundQueue = new Queue<OutboundMessageJob>(OUTBOUND_QUEUE, queueOpts);
export const releaseReservationQueue = new Queue<ReleaseReservationJob>(RELEASE_RESERVATION_QUEUE, queueOpts);
export const embedProductQueue = new Queue<EmbedProductJob>(EMBED_PRODUCT_QUEUE, queueOpts);
