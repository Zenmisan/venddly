import nodemailer from 'nodemailer';
import { prisma } from '@venddly/db';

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

function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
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
      <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #10231F; max-width: 520px; line-height: 1.55;">
        <h2 style="margin: 0 0 12px; font-size: 18px;">Venddly test alert</h2>
        <p style="margin: 0 0 12px;">
          This is a test email to confirm alerts for <strong>${escapeHtml(safeStore)}</strong> can reach your inbox.
        </p>
        <p style="margin: 0 0 16px; padding: 12px 14px; background: #DDF2E7; border-left: 3px solid #00664E; border-radius: 6px;">
          <strong>Important:</strong> If you found this message in your <strong>Spam</strong> or <strong>Junk</strong> folder, click <strong>Not spam</strong> so future order, WhatsApp disconnect, credit expiry, and billing alerts land straight in your inbox.
        </p>
        <p style="margin: 0; font-size: 13px; color: #52635D;">Venddly</p>
      </div>
    `.trim(),
  });
}

export async function sendStoreAlertEmail(params: {
  storeId: string;
  subject: string;
  headline: string;
  body: string;
  ctaLabel?: string;
  ctaPath?: string;
}): Promise<void> {
  if (!isMailerConfigured()) return;

  try {
    const owner = await prisma.storeMember.findFirst({
      where: { storeId: params.storeId, role: 'OWNER' },
      include: {
        user: { select: { email: true } },
        store: { select: { name: true, notificationPrefsJson: true } },
      },
    });
    if (!owner?.user?.email) return;

    const prefs = (owner.store.notificationPrefsJson ?? {}) as { channels?: { email?: boolean } };
    if (prefs.channels?.email === false) return;

    const webBase = (process.env['WEB_APP_URL'] || 'http://localhost:5173').replace(/\/$/, '');
    const ctaUrl = params.ctaPath ? `${webBase}${params.ctaPath}` : null;

    await sendEmail({
      to: owner.user.email,
      subject: params.subject,
      text: [params.headline, '', params.body, ...(ctaUrl ? ['', `${params.ctaLabel || 'Open Venddly'}: ${ctaUrl}`] : []), '', 'Venddly'].join('\n'),
      html: `
        <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #10231F; max-width: 520px; line-height: 1.55;">
          <h2 style="margin: 0 0 10px; font-size: 18px;">${escapeHtml(params.headline)}</h2>
          <p style="margin: 0 0 16px;">${escapeHtml(params.body)}</p>
          ${ctaUrl ? `<p style="margin: 0 0 16px;"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:10px 16px;background:#00664E;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;">${escapeHtml(params.ctaLabel || 'Open Venddly')}</a></p>` : ''}
          <p style="margin: 0; font-size: 12px; color: #52635D;">Sent for ${escapeHtml(owner.store.name)} via Venddly.</p>
        </div>
      `.trim(),
    });
  } catch (err) {
    console.error('[Mailer] Failed to send store alert email:', err);
  }
}

export async function sendTeamInviteEmail(params: {
  to: string;
  storeName: string;
  inviterName: string;
  role: string;
  inviteId: string;
}): Promise<EmailSendResult> {
  const webBase = (process.env['WEB_APP_URL'] || 'http://localhost:5173').replace(/\/$/, '');
  const acceptUrl = `${webBase}/invite/${encodeURIComponent(params.inviteId)}`;

  return sendEmail({
    to: params.to,
    subject: `You are invited to join ${params.storeName} on Venddly`,
    text: [
      `${params.inviterName} invited you to join ${params.storeName} on Venddly as ${params.role}.`,
      ``,
      `Accept your invite: ${acceptUrl}`,
      ``,
      `If you found this email in Spam, mark it as "Not spam" so future Venddly alerts reach your inbox.`,
    ].join('\n'),
    html: `
      <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #10231F; max-width: 520px; line-height: 1.55;">
        <h2 style="margin: 0 0 12px; font-size: 18px;">Join ${escapeHtml(params.storeName)} on Venddly</h2>
        <p style="margin: 0 0 14px;"><strong>${escapeHtml(params.inviterName)}</strong> invited you as <strong>${escapeHtml(params.role)}</strong>.</p>
        <p style="margin: 0 0 16px;"><a href="${escapeHtml(acceptUrl)}" style="display:inline-block;padding:10px 16px;background:#00664E;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;">Accept invitation</a></p>
        <p style="margin: 0; font-size: 12px; color: #52635D;">If this landed in Spam, click "Not spam" so future store notifications reach your inbox.</p>
      </div>
    `.trim(),
  });
}
