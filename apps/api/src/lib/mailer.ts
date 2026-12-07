import nodemailer from 'nodemailer';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: 'gmail-smtp' | 'unconfigured';
  messageId?: string;
  spamNotice: string;
}

export const SPAM_WHITELIST_NOTICE =
  "We've sent a test email to your address. If you don't see it in your inbox within a minute, check your Spam or Junk folder and click 'Not spam' so future Venddly alerts land straight in your inbox.";

let cachedTransporter: nodemailer.Transporter | null = null;

export function isMailerConfigured(): boolean {
  return Boolean(process.env['SMTP_USER']?.trim() && process.env['SMTP_PASS']?.trim());
}

function getTransporter(): nodemailer.Transporter {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env['SMTP_HOST']?.trim() || 'smtp.gmail.com';
  const port = Number(process.env['SMTP_PORT'] || 465);
  const user = process.env['SMTP_USER']?.trim();
  const pass = process.env['SMTP_PASS']?.trim();

  if (!user || !pass) {
    throw new Error('Email SMTP credentials (SMTP_USER, SMTP_PASS) are not configured.');
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  return cachedTransporter;
}

export async function sendEmail(msg: EmailMessage): Promise<EmailSendResult> {
  if (!isMailerConfigured()) {
    return {
      sent: false,
      provider: 'unconfigured',
      spamNotice: SPAM_WHITELIST_NOTICE,
    };
  }

  const from =
    process.env['EMAIL_FROM']?.trim() || `Venddly <${process.env['SMTP_USER']!.trim()}>`;

  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from,
    to: msg.to,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
  });

  return {
    sent: true,
    provider: 'gmail-smtp',
    messageId: info.messageId,
    spamNotice: SPAM_WHITELIST_NOTICE,
  };
}

export async function sendMerchantTestEmail(params: {
  to: string;
  storeName: string;
}): Promise<EmailSendResult> {
  const safeStore = params.storeName || 'your Venddly store';

  return sendEmail({
    to: params.to,
    subject: `Venddly test alert for ${safeStore}`,
    text: [
      `Hi from Venddly,`,
      ``,
      `This is a test email to confirm alerts for ${safeStore} can reach your inbox.`,
      `If you found this email in your Spam or Junk folder, please mark it as "Not spam" so future order, WhatsApp disconnect, credit expiry, and billing alerts always land in your main inbox.`,
      ``,
      `Venddly`,
    ].join('\n'),
    html: `
      <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #161614; max-width: 520px; line-height: 1.55;">
        <h2 style="margin: 0 0 12px; font-size: 18px;">Venddly test alert</h2>
        <p style="margin: 0 0 12px;">
          This is a test email to confirm alerts for <strong>${safeStore.replace(/[&<>"']/g, '')}</strong> can reach your inbox.
        </p>
        <p style="margin: 0 0 16px; padding: 12px 14px; background: #FAF5F0; border-left: 3px solid #D96B27; border-radius: 6px;">
          <strong>Important:</strong> If you found this message in your <strong>Spam</strong> or <strong>Junk</strong> folder, click <strong>Not spam</strong> so future order, WhatsApp disconnect, credit expiry, and billing alerts land straight in your inbox.
        </p>
        <p style="margin: 0; font-size: 13px; color: #6B655E;">Venddly</p>
      </div>
    `.trim(),
  });
}
