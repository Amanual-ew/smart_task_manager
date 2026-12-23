import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required')
    .default('mongodb://127.0.0.1:27017/tradeethiopia_tasks'),
  JWT_SECRET: isProduction
    ? z.string().min(32, 'JWT_SECRET must be at least 32 characters in production')
    : z.string().min(16).optional(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required').default(''),
  COOKIE_NAME: z.string().min(1).default('te_auth_token'),
  APP_TIMEZONE: z.string().min(1).default('Africa/Addis_Ababa'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((val) => val === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  BREVO_API_KEY: z.string().optional().default(''),
  RESEND_API_KEY: z.string().optional().default(''),
  EMAIL_FROM: z
    .string()
    .min(1)
    .default('TradeEthiopia Task Manager <no-reply@tradeethiopia-tasks.local>'),
  REMINDER_CRON_SCHEDULE: z.string().min(1).default('*/15 * * * *'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const rawEnv = parsed.data;

// Generate an ephemeral CSPRNG secret only in non-production when JWT_SECRET is omitted.
const resolvedJwtSecret =
  rawEnv.JWT_SECRET && rawEnv.JWT_SECRET.length >= 16
    ? rawEnv.JWT_SECRET
    : crypto.randomBytes(32).toString('hex');

export const env = {
  ...rawEnv,
  JWT_SECRET: resolvedJwtSecret,
  CORS_ORIGINS: rawEnv.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  IS_PRODUCTION: rawEnv.NODE_ENV === 'production',
} as const;
