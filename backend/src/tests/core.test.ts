import assert from 'node:assert/strict';
import test from 'node:test';
import { generateNumericOtp, hashValue, verifyHashedValue } from '../utils/crypto';
import { signAuthToken, verifyAuthToken } from '../utils/jwt';
import {
  getDayBoundsInUtc,
  getWeekBoundsInUtc,
  getYearBoundsInUtc,
} from '../utils/timezone';

test('OTP generation and SHA-256 verification', () => {
  const otp = generateNumericOtp(6);
  assert.match(otp, /^\d{6}$/);

  const digest = hashValue(otp);
  assert.equal(verifyHashedValue(otp, digest), true);
  assert.equal(verifyHashedValue('000000', digest), otp === '000000');
});

test('JWT signing and verification round-trip', () => {
  const token = signAuthToken({
    sub: '507f1f77bcf86cd799439011',
    email: 'candidate@tradeethiopia.com',
    name: 'Test Candidate',
  });

  const payload = verifyAuthToken(token);
  assert.equal(payload.sub, '507f1f77bcf86cd799439011');
  assert.equal(payload.email, 'candidate@tradeethiopia.com');
  assert.equal(payload.name, 'Test Candidate');
});

test('Africa/Addis_Ababa day, Monday-Sunday week, and year boundaries', () => {
  const dayBounds = getDayBoundsInUtc('2026-12-09', 'Africa/Addis_Ababa');
  assert.equal(dayBounds.startUtc.toISOString(), '2026-12-08T21:00:00.000Z');
  assert.equal(dayBounds.endUtc.toISOString(), '2026-12-09T20:59:59.999Z');

  // 2026-12-09 is a Wednesday -> week must span Mon 2026-12-07 to Sun 2026-12-13
  const weekBounds = getWeekBoundsInUtc('2026-12-09', 'Africa/Addis_Ababa');
  assert.equal(weekBounds.weekStartDate, '2026-12-07');
  assert.equal(weekBounds.weekEndDate, '2026-12-13');
  assert.equal(weekBounds.startUtc.toISOString(), '2026-12-06T21:00:00.000Z');
  assert.equal(weekBounds.endUtc.toISOString(), '2026-12-13T20:59:59.999Z');

  const yearBounds = getYearBoundsInUtc(2026, 'Africa/Addis_Ababa');
  assert.equal(yearBounds.startUtc.toISOString(), '2025-12-31T21:00:00.000Z');
  assert.equal(yearBounds.endUtc.toISOString(), '2026-12-31T20:59:59.999Z');
});
