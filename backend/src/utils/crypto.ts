import crypto from 'crypto';

/**
 * Generates a cryptographically secure 6-digit numeric OTP.
 */
export function generateNumericOtp(digits = 6): string {
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits);
  return String(crypto.randomInt(min, max));
}

/**
 * Generates a random URL-safe token for verified password reset sessions.
 */
export function generateRandomToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('hex');
}

/**
 * Hashes an OTP or token using SHA-256 before database storage.
 */
export function hashValue(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Constant-time comparison between a raw input and a stored SHA-256 hex digest.
 */
export function verifyHashedValue(rawValue: string, expectedHash: string): boolean {
  const rawHash = hashValue(rawValue);
  const a = Buffer.from(rawHash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}
