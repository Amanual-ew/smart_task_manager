import mongoose from 'mongoose';
import { OtpVerification } from '../models/otpVerification.model';
import { PasswordReset } from '../models/passwordReset.model';
import { ApiError } from '../utils/apiError';
import {
  generateNumericOtp,
  generateRandomToken,
  hashValue,
  verifyHashedValue,
} from '../utils/crypto';
import { sendLoginOtpEmail, sendPasswordResetOtpEmail } from './email.service';

export const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const OTP_MAX_ATTEMPTS = 5;

export async function issueLoginOtp(
  userId: mongoose.Types.ObjectId,
  email: string,
  name: string,
  enforceCooldown: boolean
): Promise<{ expiresInSeconds: number; resendCooldownSeconds: number }> {
  const now = new Date();

  if (enforceCooldown) {
    const latestActive = await OtpVerification.findOne({
      userId,
      usedAt: null,
      expiresAt: { $gt: now },
    }).sort({ createdAt: -1 });

    if (latestActive) {
      const elapsedMs = now.getTime() - latestActive.lastSentAt.getTime();
      if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
        throw ApiError.tooManyRequests(
          `Please wait ${waitSeconds} seconds before requesting a new OTP.`
        );
      }
    }
  }

  // Invalidate any previous unused login OTPs for this user
  await OtpVerification.updateMany(
    { userId, usedAt: null },
    { $set: { usedAt: now } }
  );

  const rawOtp = generateNumericOtp(6);
  const codeHash = hashValue(rawOtp);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

  await OtpVerification.create({
    userId,
    email,
    codeHash,
    expiresAt,
    attempts: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    lastSentAt: now,
    usedAt: null,
  });

  await sendLoginOtpEmail(email, name, rawOtp);

  return {
    expiresInSeconds: OTP_EXPIRY_MS / 1000,
    resendCooldownSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
  };
}

export async function verifyLoginOtp(
  email: string,
  otp: string
): Promise<mongoose.Types.ObjectId> {
  const now = new Date();
  const record = await OtpVerification.findOne({
    email: email.toLowerCase().trim(),
    usedAt: null,
  })
    .select('+codeHash')
    .sort({ createdAt: -1 });

  if (!record) {
    throw ApiError.badRequest('No active verification code found. Please log in again.');
  }

  if (record.expiresAt <= now) {
    await OtpVerification.updateOne({ _id: record._id }, { $set: { usedAt: now } });
    throw ApiError.badRequest('Verification code has expired. Please request a new code.');
  }

  if (record.attempts >= record.maxAttempts) {
    await OtpVerification.updateOne({ _id: record._id }, { $set: { usedAt: now } });
    throw ApiError.tooManyRequests(
      'Maximum verification attempts exceeded. Please request a new code.'
    );
  }

  const isMatch = verifyHashedValue(otp, record.codeHash);
  if (!isMatch) {
    const nextAttempts = record.attempts + 1;
    const exhausted = nextAttempts >= record.maxAttempts;
    await OtpVerification.updateOne(
      { _id: record._id },
      {
        $inc: { attempts: 1 },
        ...(exhausted ? { $set: { usedAt: now } } : {}),
      }
    );
    const remaining = record.maxAttempts - nextAttempts;
    throw ApiError.badRequest(
      remaining > 0
        ? `Invalid verification code. ${remaining} attempt(s) remaining.`
        : 'Maximum verification attempts exceeded. Please request a new code.'
    );
  }

  // Atomically consume single-use OTP to prevent concurrent replay
  const consumed = await OtpVerification.findOneAndUpdate(
    { _id: record._id, usedAt: null },
    { $set: { usedAt: now } },
    { new: true }
  );

  if (!consumed) {
    throw ApiError.badRequest('Verification code has already been used.');
  }

  return consumed.userId;
}

export async function issuePasswordResetOtp(
  userId: mongoose.Types.ObjectId,
  email: string,
  name: string
): Promise<void> {
  const now = new Date();

  const latestActive = await PasswordReset.findOne({
    userId,
    usedAt: null,
    expiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (latestActive) {
    const elapsedMs = now.getTime() - latestActive.lastSentAt.getTime();
    if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      throw ApiError.tooManyRequests(
        `Please wait ${waitSeconds} seconds before requesting another reset code.`
      );
    }
  }

  await PasswordReset.updateMany({ userId, usedAt: null }, { $set: { usedAt: now } });

  const rawOtp = generateNumericOtp(6);
  const codeHash = hashValue(rawOtp);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

  await PasswordReset.create({
    userId,
    email,
    codeHash,
    expiresAt,
    attempts: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    lastSentAt: now,
    verifiedAt: null,
    usedAt: null,
  });

  await sendPasswordResetOtpEmail(email, name, rawOtp);
}

export async function verifyPasswordResetOtp(
  email: string,
  otp: string
): Promise<{ resetToken: string }> {
  const now = new Date();
  const record = await PasswordReset.findOne({
    email: email.toLowerCase().trim(),
    usedAt: null,
  })
    .select('+codeHash')
    .sort({ createdAt: -1 });

  if (!record) {
    throw ApiError.badRequest('No active password reset request found.');
  }

  if (record.expiresAt <= now) {
    await PasswordReset.updateOne({ _id: record._id }, { $set: { usedAt: now } });
    throw ApiError.badRequest('Reset code has expired. Please request a new one.');
  }

  if (record.attempts >= record.maxAttempts) {
    await PasswordReset.updateOne({ _id: record._id }, { $set: { usedAt: now } });
    throw ApiError.tooManyRequests(
      'Maximum reset verification attempts exceeded. Please request a new code.'
    );
  }

  const isMatch = verifyHashedValue(otp, record.codeHash);
  if (!isMatch) {
    const nextAttempts = record.attempts + 1;
    const exhausted = nextAttempts >= record.maxAttempts;
    await PasswordReset.updateOne(
      { _id: record._id },
      {
        $inc: { attempts: 1 },
        ...(exhausted ? { $set: { usedAt: now } } : {}),
      }
    );
    const remaining = record.maxAttempts - nextAttempts;
    throw ApiError.badRequest(
      remaining > 0
        ? `Invalid reset code. ${remaining} attempt(s) remaining.`
        : 'Maximum reset verification attempts exceeded. Please request a new code.'
    );
  }

  const resetToken = generateRandomToken(32);
  const resetTokenHash = hashValue(resetToken);

  await PasswordReset.updateOne(
    { _id: record._id, usedAt: null },
    {
      $set: {
        verifiedAt: now,
        resetTokenHash,
      },
    }
  );

  return { resetToken };
}

export async function consumePasswordResetVerification(params: {
  email: string;
  otp?: string;
  resetToken?: string;
}): Promise<mongoose.Types.ObjectId> {
  const now = new Date();
  const email = params.email.toLowerCase().trim();

  const record = await PasswordReset.findOne({
    email,
    usedAt: null,
  })
    .select('+codeHash +resetTokenHash')
    .sort({ createdAt: -1 });

  if (!record) {
    throw ApiError.badRequest('No active password reset request found.');
  }

  if (record.expiresAt <= now) {
    await PasswordReset.updateOne({ _id: record._id }, { $set: { usedAt: now } });
    throw ApiError.badRequest('Password reset verification has expired. Please request a new code.');
  }

  if (record.attempts >= record.maxAttempts) {
    await PasswordReset.updateOne({ _id: record._id }, { $set: { usedAt: now } });
    throw ApiError.tooManyRequests(
      'Maximum reset verification attempts exceeded. Please request a new code.'
    );
  }

  let verified = false;
  if (params.resetToken && record.resetTokenHash && record.verifiedAt) {
    verified = verifyHashedValue(params.resetToken, record.resetTokenHash);
  } else if (params.otp) {
    verified = verifyHashedValue(params.otp, record.codeHash);
  }

  if (!verified) {
    const nextAttempts = record.attempts + 1;
    const exhausted = nextAttempts >= record.maxAttempts;
    await PasswordReset.updateOne(
      { _id: record._id },
      {
        $inc: { attempts: 1 },
        ...(exhausted ? { $set: { usedAt: now } } : {}),
      }
    );
    throw ApiError.badRequest('Invalid or unverified password reset credentials.');
  }

  const consumed = await PasswordReset.findOneAndUpdate(
    { _id: record._id, usedAt: null },
    { $set: { usedAt: now, verifiedAt: record.verifiedAt ?? now } },
    { new: true }
  );

  if (!consumed) {
    throw ApiError.badRequest('Password reset verification has already been used.');
  }

  return consumed.userId;
}
