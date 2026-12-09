import nodemailer, { Transporter } from 'nodemailer';
import { env } from './env';

let transporter: Transporter | null = null;

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

export function getMailerTransporter(): Transporter {
  if (transporter) {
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
    // Development fallback: captures email payload as JSON without crashing when SMTP is unset
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return transporter;
}

export async function verifyMailerConnection(): Promise<boolean> {
  if (env.BREVO_API_KEY) {
    console.log('Email transport ready via Brevo HTTPS API (port 443)');
    return true;
  }

  if (env.RESEND_API_KEY) {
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
