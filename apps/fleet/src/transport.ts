/**
 * Channel-agnostic transport contract.
 * Implemented by Baileys v7 for Beta (0-500 merchants); future adapters for Go `whatsmeow`,
 * Official Meta Cloud API, and Telegram Bot API implement this exact interface.
 */
export interface MessagingTransport {
  readonly transportName: 'BAILEYS_V7' | 'WHATSMEOW' | 'META_CLOUD' | 'TELEGRAM';
  startForStore(storeId: string): Promise<void>;
  stopForStore(storeId: string): Promise<void>;
  requestPairingCode(storeId: string, phoneNumber: string): Promise<string>;
  sendMessage(params: {
    storeId: string;
    replyJid: string;
    content: string;
    mediaUrl?: string;
  }): Promise<{ externalMessageId?: string }>;
}
