import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  type WAMessage,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import { Worker } from 'bullmq';
import Groq from 'groq-sdk';
import { pino } from 'pino';
import { prisma } from '@venddly/db';
import { isWhatsAppLid, normalizePhoneNumber, normalizeWhatsAppLid } from '@venddly/shared';
import {
  inboundQueue,
  OUTBOUND_QUEUE,
  publishStoreEvent,
  redis,
  sendStoreAlertEmail,
  type OutboundMessageJob,
} from '@venddly/workers';
import { useRedisBackedAuthState } from './redisAuth';
import type { MessagingTransport } from './transport';

const silentLogger = pino({ level: 'silent' });

function extractMessageText(message: WAMessage['message']): string | null {
  if (!message) return null;
  if (message.conversation) return message.conversation;
  if (message.extendedTextMessage?.text) return message.extendedTextMessage.text;
  if (message.ephemeralMessage?.message) return extractMessageText(message.ephemeralMessage.message);
  if (message.viewOnceMessage?.message) return extractMessageText(message.viewOnceMessage.message);
  if (message.viewOnceMessageV2?.message) return extractMessageText(message.viewOnceMessageV2.message);
  if (message.documentWithCaptionMessage?.message) return extractMessageText(message.documentWithCaptionMessage.message);
  return null;
}

async function transcribeVoiceNote(msg: WAMessage): Promise<string | null> {
  const apiKey = process.env['GROQ_API_KEY'];
  if (!apiKey) return null;
  try {
    const groq = new Groq({ apiKey });
    const buffer = (await downloadMediaMessage(msg, 'buffer', {})) as Buffer;
    const file = new File([new Uint8Array(buffer)], 'voice.ogg', { type: 'audio/ogg; codecs=opus' });
    const res = await groq.audio.transcriptions.create({
      file,
      model: 'whisper-large-v3-turbo',
      response_format: 'text',
    });
    return typeof res === 'string' ? res : ((res as { text?: string }).text ?? null);
  } catch (err) {
    console.warn('[BaileysTransport] Voice transcription failed:', err);
    return null;
  }
}

export class BaileysTransport implements MessagingTransport {
  readonly transportName = 'BAILEYS_V7' as const;
  private sockets = new Map<string, ReturnType<typeof makeWASocket>>();
  private connecting = new Set<string>();
  private disconnectedAt = new Map<string, number>();
  private connectedAt = new Map<string, number>();

  async startForStore(storeId: string): Promise<void> {
    if (this.connecting.has(storeId)) return;
    this.connecting.add(storeId);

    try {
      await this.stopForStore(storeId);
      const { state, saveCreds } = await useRedisBackedAuthState(storeId);
      const { version } = await fetchLatestBaileysVersion();

      const sock = makeWASocket({
        version,
        auth: state,
        logger: silentLogger,
        browser: ['Mac OS', 'Chrome', '121.0.0.0'],
        connectTimeoutMs: 120_000,
        defaultQueryTimeoutMs: 0,
        keepAliveIntervalMs: 15_000,
        retryRequestDelayMs: 250,
        generateHighQualityLinkPreview: false,
        syncFullHistory: false,
        markOnlineOnConnect: true,
        shouldIgnoreJid: (jid) =>
          jid === 'status@broadcast' ||
          jid?.endsWith('@broadcast') ||
          jid?.endsWith('@g.us') ||
          jid?.endsWith('@newsletter'),
        getMessage: async () => ({ conversation: '' }),
      });

      this.sockets.set(storeId, sock);
      sock.ev.on('creds.update', saveCreds);

      // Lightweight Contact Metadata Sync (names + phones/LIDs ONLY — never personal messages)
      sock.ev.on('contacts.upsert', async (contacts) => {
        const consent = await prisma.consentLog.findFirst({
          where: { storeId, documentType: 'CONTACT_SYNC_CONSENT' },
        });
        if (!consent) return;

        for (const c of contacts) {
          const displayName = c.name || c.notify || null;
          if (!c.id) continue;
          if (isWhatsAppLid(c.id)) {
            const lid = normalizeWhatsAppLid(c.id);
            if (!lid) continue;
            await prisma.syncedContact
              .upsert({
                where: { storeId_whatsappLid: { storeId, whatsappLid: lid } },
                update: { ...(displayName ? { displayName } : {}) },
                create: { storeId, whatsappLid: lid, displayName },
              })
              .catch(() => {});
          } else if (c.id.endsWith('@s.whatsapp.net')) {
            const phone = normalizePhoneNumber(c.id);
            if (!phone) continue;
            await prisma.syncedContact
              .upsert({
                where: { storeId_phoneNumber: { storeId, phoneNumber: phone } },
                update: { ...(displayName ? { displayName } : {}) },
                create: { storeId, phoneNumber: phone, displayName },
              })
              .catch(() => {});
          }
        }

        await prisma.whatsAppConnection.updateMany({
          where: { storeId },
          data: { contactSyncDone: true },
        });
        await publishStoreEvent(storeId, 'whatsapp.status', { contactSyncDone: true });
      });

      sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          await prisma.whatsAppConnection.updateMany({
            where: { storeId },
            data: { status: 'PAIRING', qrCode: qr },
          });
          await publishStoreEvent(storeId, 'whatsapp.status', { status: 'PAIRING', qrCode: qr });
        }

        if (connection === 'open') {
          this.connecting.delete(storeId);
          this.connectedAt.set(storeId, Date.now());
          const mePhone = sock.user?.id ? normalizePhoneNumber(sock.user.id.split(':')[0] || '') : null;
          await prisma.whatsAppConnection.updateMany({
            where: { storeId },
            data: {
              status: 'CONNECTED',
              qrCode: null,
              pairingCode: null,
              phoneNumber: mePhone,
              displayName: sock.user?.name ?? null,
              lastConnectedAt: new Date(),
            },
          });
          await publishStoreEvent(storeId, 'whatsapp.status', { status: 'CONNECTED', phoneNumber: mePhone });
        }

        if (connection === 'close') {
          this.sockets.delete(storeId);
          this.connecting.delete(storeId);
          this.disconnectedAt.set(storeId, Date.now());
          const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
          const loggedOut = statusCode === DisconnectReason.loggedOut || statusCode === 401;
          const restartRequired = statusCode === DisconnectReason.restartRequired || statusCode === 515;

          if (restartRequired) {
            // Normal WhatsApp post-pairing handshake restart: keep PAIRING status and reconnect fast
            setTimeout(() => {
              this.startForStore(storeId).catch(console.error);
            }, 400);
            return;
          }

          await prisma.whatsAppConnection.updateMany({
            where: { storeId },
            data: { status: loggedOut ? 'LOGGED_OUT' : 'DISCONNECTED', lastDisconnectAt: new Date() },
          });
          await publishStoreEvent(storeId, 'whatsapp.status', {
            status: loggedOut ? 'LOGGED_OUT' : 'DISCONNECTED',
          });

          if (loggedOut) {
            await prisma.whatsAppAuthKey.deleteMany({ where: { storeId } });
            await redis.del(`wa_auth:${storeId}`);
            await sendStoreAlertEmail({
              storeId,
              subject: 'Action needed: Your WhatsApp disconnected from Venddly',
              headline: 'WhatsApp disconnected',
              body: 'Your store WhatsApp session was logged out, so your AI assistant is paused until you re-link your phone.',
              ctaLabel: 'Reconnect WhatsApp',
              ctaPath: '/settings',
            });
          } else if (statusCode !== 440) {
            setTimeout(() => {
              this.startForStore(storeId).catch(console.error);
            }, 3000);
          }
        }
      });

      sock.ev.on('messages.upsert', async (m) => {
        if (m.type !== 'notify') return;

        for (const msg of m.messages) {
          if (!msg.message) continue;
          const remoteJid = msg.key.remoteJid || '';
          const isPn = remoteJid.endsWith('@s.whatsapp.net');
          const isLid = isWhatsAppLid(remoteJid);
          if (!isPn && !isLid) continue;

          // Resolve PN & LID cleanly without ever conflating them
          let customerPhone: string | undefined;
          let customerLid: string | undefined;

          if (isPn) {
            customerPhone = normalizePhoneNumber(remoteJid);
          } else if (isLid) {
            customerLid = normalizeWhatsAppLid(remoteJid) ?? undefined;
            const altJid = (msg.key as { remoteJidAlt?: string }).remoteJidAlt;
            if (altJid && altJid.endsWith('@s.whatsapp.net')) {
              customerPhone = normalizePhoneNumber(altJid);
            } else {
              const lidRepo = (sock.signalRepository as { lidMapping?: { getPNForLID?: (lid: string) => Promise<string | null> } })?.lidMapping;
              const mappedPn = lidRepo?.getPNForLID ? await lidRepo.getPNForLID(remoteJid).catch(() => null) : null;
              if (mappedPn && !isWhatsAppLid(mappedPn)) {
                customerPhone = normalizePhoneNumber(mappedPn);
              }
            }
          }

          const messageId = msg.key.id || '';

          // Deterministic Manual Phone Reply Detection (`fromMe: true` not sent by Venddly AI)
          if (msg.key.fromMe) {
            const wasBotMsg = messageId ? await redis.get(`bot_sent_msg:${messageId}`) : null;
            if (!wasBotMsg) {
              await this.handleMerchantManualPhoneReply(storeId, customerPhone, customerLid);
            }
            continue;
          }

          // Reconnect stale message timestamp guard
          const ts = Number(msg.messageTimestamp) * 1000 || Date.now();
          const cutoff = (this.disconnectedAt.get(storeId) ?? this.connectedAt.get(storeId) ?? 0) - 30_000;
          if (cutoff > 0 && ts < cutoff) continue;

          // 24h Redis message dedup
          if (messageId) {
            const firstSeen = await redis.set(`msg_seen:${storeId}:${messageId}`, '1', 'EX', 86_400, 'NX');
            if (!firstSeen) continue;
          }

          let content = extractMessageText(msg.message);
          let mediaType: 'text' | 'audio' | 'location' = 'text';

          if (!content && msg.message.locationMessage) {
            mediaType = 'location';
            content = `[Location shared: lat ${msg.message.locationMessage.degreesLatitude}, lng ${msg.message.locationMessage.degreesLongitude}]`;
          } else if (!content && msg.message.audioMessage) {
            mediaType = 'audio';
            content = (await transcribeVoiceNote(msg)) || '[Voice note received but could not be transcribed]';
          }

          if (!content) continue;

          await inboundQueue.add(
            `${storeId}:${messageId}`,
            {
              storeId,
              channel: 'WHATSAPP',
              replyJid: remoteJid,
              customerPhone,
              customerLid,
              customerName: msg.pushName?.trim() || undefined,
              whatsappMsgId: messageId,
              content,
              mediaType,
              timestamp: ts,
            },
            { jobId: messageId || undefined },
          );
        }
      });
    } catch (err) {
      this.connecting.delete(storeId);
      throw err;
    }
  }

  private async handleMerchantManualPhoneReply(
    storeId: string,
    customerPhone?: string,
    customerLid?: string,
  ): Promise<void> {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { manualPauseMinutes: true },
    });
    if (!store) return;

    const customer = await prisma.customer.findFirst({
      where: {
        storeId,
        OR: [
          ...(customerPhone ? [{ phoneNumber: customerPhone }] : []),
          ...(customerLid ? [{ whatsappLid: customerLid }] : []),
        ],
      },
    });
    if (!customer) return;

    const pauseUntil =
      store.manualPauseMinutes === -1
        ? new Date('2099-01-01T00:00:00Z')
        : new Date(Date.now() + store.manualPauseMinutes * 60 * 1000);

    const updated = await prisma.conversation.updateMany({
      where: { storeId, customerId: customer.id, channel: 'WHATSAPP' },
      data: { state: 'PAUSED', aiPausedUntil: pauseUntil, aiPausedReason: 'PHONE_REPLY' },
    });

    if (updated.count > 0) {
      await publishStoreEvent(storeId, 'conversation.updated', {
        customerId: customer.id,
        state: 'PAUSED',
        aiPausedUntil: pauseUntil.toISOString(),
        aiPausedReason: 'PHONE_REPLY',
      });
    }
  }

  async stopForStore(storeId: string): Promise<void> {
    const existing = this.sockets.get(storeId);
    if (!existing) return;
    this.sockets.delete(storeId);
    try {
      existing.end(undefined);
    } catch {
      // ignore teardown errors
    }
  }

  async requestPairingCode(storeId: string, phoneNumber: string): Promise<string> {
    // Always start from a clean socket & fresh unpaired creds so changing phone numbers never reuses stale auth
    await this.stopForStore(storeId);
    await prisma.whatsAppAuthKey.deleteMany({ where: { storeId } });
    await redis.del(`wa_auth:${storeId}`);

    await this.startForStore(storeId);
    // Give the newly opened Baileys WebSocket a moment to complete its initial handshake before requesting a pairing code
    await new Promise((r) => setTimeout(r, 1500));

    const sock = this.sockets.get(storeId);
    if (!sock) throw new Error('WhatsApp socket failed to initialize');
    const cleanPhone = normalizePhoneNumber(phoneNumber);
    const code = await sock.requestPairingCode(cleanPhone);
    await prisma.whatsAppConnection.updateMany({
      where: { storeId },
      data: { status: 'PAIRING', pairingCode: code },
    });
    await publishStoreEvent(storeId, 'whatsapp.status', { status: 'PAIRING', pairingCode: code });
    return code;
  }

  async sendMessage(params: {
    storeId: string;
    replyJid: string;
    content: string;
    mediaUrl?: string;
  }): Promise<{ externalMessageId?: string }> {
    const sock = this.sockets.get(params.storeId);
    if (!sock) throw new Error(`No active WhatsApp socket for store ${params.storeId}`);

    const sent = params.mediaUrl
      ? await sock.sendMessage(params.replyJid, { image: { url: params.mediaUrl }, caption: params.content })
      : await sock.sendMessage(params.replyJid, { text: params.content });

    const externalMessageId = sent?.key?.id ?? undefined;
    if (externalMessageId) {
      // Tag bot-sent message IDs for 5 minutes so `fromMe: true` echoes do not trigger manual-reply pause
      await redis.set(`bot_sent_msg:${externalMessageId}`, '1', 'EX', 300);
    }
    return { externalMessageId };
  }
}

export const baileysTransport = new BaileysTransport();

export function startOutboundWorker() {
  return new Worker<OutboundMessageJob>(
    OUTBOUND_QUEUE,
    async (job) => {
      await baileysTransport.sendMessage({
        storeId: job.data.storeId,
        replyJid: job.data.replyJid,
        content: job.data.content,
        mediaUrl: job.data.mediaUrl,
      });
    },
    { connection: redis as unknown as { host: string }, concurrency: 5 },
  );
}
