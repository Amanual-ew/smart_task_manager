import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { getMailerTransporter, isSmtpConfigured } from '../config/mailer';
import { formatDateTimeInAppTimezone } from '../utils/timezone';

interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

function parseSender(rawFrom: string): { name?: string; email: string } {
  const match = rawFrom.match(/^\s*"?([^"<]+?)"?\s*<([^>]+)>\s*$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { email: rawFrom.trim() };
}

async function sendViaBrevoApi(options: SendEmailOptions): Promise<void> {
  const sender = parseSender(env.EMAIL_FROM);
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: sender.name ? { name: sender.name, email: sender.email } : { email: sender.email },
      to: [{ email: options.to }],
      subject: options.subject,
      textContent: options.text,
      htmlContent: options.html,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${body}`);
  }
}

async function sendViaResendApi(options: SendEmailOptions): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [options.to],
      subject: options.subject,
      text: options.text,
      html: options.html,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend API error (${response.status}): ${body}`);
  }
}

async function sendEmail(options: SendEmailOptions): Promise<void> {
  if (env.BREVO_API_KEY) {
    await sendViaBrevoApi(options);
    return;
  }

  if (env.RESEND_API_KEY) {
    await sendViaResendApi(options);
    return;
  }

  const transporter = getMailerTransporter();
  const info = await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });

  if (!env.IS_PRODUCTION) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`[Email Preview URL] ${previewUrl}`);
    } else if (!isSmtpConfigured()) {
      console.log(`[Dev Email Captured] To: ${options.to} | Subject: ${options.subject}`);
      console.log(options.text);
    }
  }
}

export async function sendLoginOtpEmail(
  to: string,
  name: string,
  otp: string
): Promise<void> {
  const subject = 'Your TradeEthiopia Task Manager Login Verification Code';
  const text = [
    `Hello ${name},`,
    '',
    `Your one-time verification code is: ${otp}`,
    'This code expires in 5 minutes and can only be used once.',
    '',
    'If you did not attempt to sign in, please ignore this email or reset your password.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <h2 style="color: #0f172a; margin-top: 0;">Sign-In Verification</h2>
      <p style="color: #334155;">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color: #334155;">Use the one-time verification code below to complete your login:</p>
      <div style="margin: 24px 0; padding: 16px; background: #f8fafc; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #047857;">
        ${escapeHtml(otp)}
      </div>
      <p style="color: #64748b; font-size: 13px;">This code expires in <strong>5 minutes</strong> and can only be used once.</p>
    </div>
  `;

  await sendEmail({ to, subject, text, html });
}

export async function sendPasswordResetOtpEmail(
  to: string,
  name: string,
  otp: string
): Promise<void> {
  const subject = 'Password Reset Verification Code - TradeEthiopia Task Manager';
  const text = [
    `Hello ${name},`,
    '',
    `Your password reset verification code is: ${otp}`,
    'This code expires in 5 minutes and can only be used once.',
    '',
    'If you did not request a password reset, you can safely ignore this message.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <h2 style="color: #0f172a; margin-top: 0;">Password Reset Request</h2>
      <p style="color: #334155;">Hello <strong>${escapeHtml(name)}</strong>,</p>
      <p style="color: #334155;">Enter the verification code below to reset your password:</p>
      <div style="margin: 24px 0; padding: 16px; background: #f8fafc; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0f172a;">
        ${escapeHtml(otp)}
      </div>
      <p style="color: #64748b; font-size: 13px;">This code expires in <strong>5 minutes</strong> and is valid for a single password reset.</p>
    </div>
  `;

  await sendEmail({ to, subject, text, html });
}

export async function sendTaskDeadlineReminderEmail(params: {
  to: string;
  name: string;
  taskTitle: string;
  deadline: Date;
  priority: string;
  categoryName?: string | null;
}): Promise<void> {
  const formattedDeadline = formatDateTimeInAppTimezone(params.deadline);
  const subject = `Reminder: "${params.taskTitle}" is due soon`;

  const textLines = [
    `Hello ${params.name},`,
    '',
    `This is an automated reminder that your task "${params.taskTitle}" is due within the next 24 hours.`,
    `Deadline (${env.APP_TIMEZONE}): ${formattedDeadline}`,
    `Priority: ${params.priority}`,
    ...(params.categoryName ? [`Category: ${params.categoryName}`] : []),
    '',
    'Log in to TradeEthiopia Smart Task Manager to review or mark this task as completed.',
  ];

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <h2 style="color: #0f172a; margin-top: 0;">Upcoming Task Deadline</h2>
      <p style="color: #334155;">Hello <strong>${escapeHtml(params.name)}</strong>,</p>
      <p style="color: #334155;">Your task is due within the next 24 hours:</p>
      <div style="margin: 20px 0; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
        <p style="margin: 0 0 8px 0; font-size: 16px; font-weight: bold; color: #0f172a;">
          ${escapeHtml(params.taskTitle)}
        </p>
        <p style="margin: 4px 0; font-size: 14px; color: #334155;">
          <strong>Deadline (${escapeHtml(env.APP_TIMEZONE)}):</strong> ${escapeHtml(formattedDeadline)}
        </p>
        <p style="margin: 4px 0; font-size: 14px; color: #334155;">
          <strong>Priority:</strong> ${escapeHtml(params.priority)}
        </p>
        ${
          params.categoryName
            ? `<p style="margin: 4px 0; font-size: 14px; color: #334155;"><strong>Category:</strong> ${escapeHtml(params.categoryName)}</p>`
            : ''
        }
      </div>
      <p style="color: #64748b; font-size: 13px;">You will only receive one reminder per deadline unless the deadline is updated.</p>
    </div>
  `;

  await sendEmail({
    to: params.to,
    subject,
    text: textLines.join('\n'),
    html,
  });
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
