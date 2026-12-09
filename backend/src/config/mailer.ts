import nodemailer, { Transporter } from 'nodemailer';
import type MailMessage from 'nodemailer/lib/mailer/mail-message';
import type { Address } from 'nodemailer/lib/mailer';
import { env } from './env';

let transporter: Transporter | null = null;

function getBrevoApiKey(): string {
  return (process.env.BREVO_API_KEY || '').trim();
}

function getResendApiKey(): string {
  return (process.env.RESEND_API_KEY || '').trim();
}

function parseAddress(input: string | Address | undefined): { name?: string; email: string } {
  if (!input) {
    return parseAddress(env.EMAIL_FROM);
  }
  if (typeof input !== 'string') {
    return input.name
      ? { name: input.name, email: input.address }
      : { email: input.address };
  }
  const match = input.match(/^\s*"?([^"<]+?)"?\s*<([^>]+)>\s*$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { email: input.trim() };
}

function parseRecipients(
  input: string | Address | Array<string | Address> | undefined
): Array<{ name?: string; email: string }> {
  if (!input) {
    return [];
  }
  const list = Array.isArray(input) ? input : [input];
  return list
    .map((entry) => parseAddress(entry))
    .filter((entry) => Boolean(entry.email));
}

function toStringContent(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  if (Buffer.isBuffer(value)) {
    return value.toString('utf8');
  }
  return '';
}

function createBrevoApiTransport(apiKey: string): Transporter {
  return nodemailer.createTransport({
    name: 'BrevoHttpsApi',
    version: '1.0.0',
    send(mail: MailMessage, callback: (err: Error | null, info: nodemailer.SentMessageInfo) => void) {
      const sender = parseAddress(mail.data.from as string | Address | undefined);
      const recipients = parseRecipients(
        mail.data.to as string | Address | Array<string | Address> | undefined
      );
      const textContent = toStringContent(mail.data.text);
      const htmlContent = toStringContent(mail.data.html);

      fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': apiKey,
        },
        body: JSON.stringify({
          sender: sender.name ? { name: sender.name, email: sender.email } : { email: sender.email },
          to: recipients,
          subject: mail.data.subject || '',
          ...(textContent ? { textContent } : {}),
          ...(htmlContent ? { htmlContent } : {}),
        }),
      })
        .then(async (response) => {
          const raw = await response.text();
          if (!response.ok) {
            throw new Error(`Brevo API error (${response.status}): ${raw}`);
          }
          let messageId = `brevo-${Date.now()}`;
          try {
            const parsed = JSON.parse(raw) as { messageId?: string };
            if (parsed.messageId) {
              messageId = parsed.messageId;
            }
          } catch {
            // Keep fallback messageId
          }
          callback(null, {
            envelope: mail.message.getEnvelope(),
            messageId,
            accepted: recipients.map((r) => r.email),
            rejected: [],
            pending: [],
            response: '250 Brevo HTTPS API accepted',
          });
        })
        .catch((error: unknown) => {
          callback(error instanceof Error ? error : new Error(String(error)), undefined as never);
        });
    },
  });
}

function createResendApiTransport(apiKey: string): Transporter {
  return nodemailer.createTransport({
    name: 'ResendHttpsApi',
    version: '1.0.0',
    send(mail: MailMessage, callback: (err: Error | null, info: nodemailer.SentMessageInfo) => void) {
      const sender = parseAddress(mail.data.from as string | Address | undefined);
      const recipients = parseRecipients(
        mail.data.to as string | Address | Array<string | Address> | undefined
      );
      const fromHeader = sender.name ? `${sender.name} <${sender.email}>` : sender.email;
      const text = toStringContent(mail.data.text);
      const html = toStringContent(mail.data.html);

      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from: fromHeader,
          to: recipients.map((r) => r.email),
          subject: mail.data.subject || '',
          ...(text ? { text } : {}),
          ...(html ? { html } : {}),
        }),
      })
        .then(async (response) => {
          const raw = await response.text();
          if (!response.ok) {
            throw new Error(`Resend API error (${response.status}): ${raw}`);
          }
          let messageId = `resend-${Date.now()}`;
          try {
            const parsed = JSON.parse(raw) as { id?: string };
            if (parsed.id) {
              messageId = parsed.id;
            }
          } catch {
            // Keep fallback messageId
          }
          callback(null, {
            envelope: mail.message.getEnvelope(),
            messageId,
            accepted: recipients.map((r) => r.email),
            rejected: [],
            pending: [],
            response: '250 Resend HTTPS API accepted',
          });
        })
        .catch((error: unknown) => {
          callback(error instanceof Error ? error : new Error(String(error)), undefined as never);
        });
    },
  });
}

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

export function getMailerTransporter(): Transporter {
  if (transporter) {
    return transporter;
  }

  const brevoApiKey = getBrevoApiKey();
  const resendApiKey = getResendApiKey();

  if (brevoApiKey) {
    transporter = createBrevoApiTransport(brevoApiKey);
    return transporter;
  }

  if (resendApiKey) {
    transporter = createResendApiTransport(resendApiKey);
    return transporter;
  }

  if (isSmtpConfigured()) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  } else {
    // Development fallback: captures email payload as JSON without crashing when email creds are unset
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return transporter;
}

export async function verifyMailerConnection(): Promise<boolean> {
  const brevoApiKey = getBrevoApiKey();
  if (brevoApiKey) {
    if (brevoApiKey.startsWith('xsmtpsib-')) {
      console.error(
        'BREVO_API_KEY looks like an SMTP key (xsmtpsib-...). Please use a Brevo API v3 key (xkeysib-...) instead.'
      );
      return false;
    }
    try {
      const response = await fetch('https://api.brevo.com/v3/account', {
        headers: { accept: 'application/json', 'api-key': brevoApiKey },
      });
      if (!response.ok) {
        console.error(`Brevo API verification failed (${response.status}). Check BREVO_API_KEY.`);
        return false;
      }
      console.log('Email transport ready via Brevo HTTPS API (port 443)');
      return true;
    } catch (error) {
      console.error('Brevo API verification failed:', error instanceof Error ? error.message : error);
      return false;
    }
  }

  if (getResendApiKey()) {
    console.log('Email transport ready via Resend HTTPS API (port 443)');
    return true;
  }

  if (!isSmtpConfigured()) {
    console.warn(
      'Email credentials are not configured. Emails will use local JSON transport until SMTP_* or BREVO_API_KEY is set.'
    );
    return false;
  }

  try {
    const client = getMailerTransporter();
    await client.verify();
    console.log(`SMTP transporter verified (${env.SMTP_HOST}:${env.SMTP_PORT})`);
    return true;
  } catch (error) {
    console.error('SMTP verification failed:', error instanceof Error ? error.message : error);
    return false;
  }
}
