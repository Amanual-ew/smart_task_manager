import bcrypt from 'bcryptjs';
import { User } from '../models/user.model';
import { ApiError } from '../utils/apiError';
import { signAuthToken } from '../utils/jwt';
import {
  consumePasswordResetVerification,
  issueLoginOtp,
  issuePasswordResetOtp,
  verifyLoginOtp,
  verifyPasswordResetOtp,
} from './otp.service';

const BCRYPT_SALT_ROUNDS = 12;

export interface SafeUserDto {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

function toSafeUser(user: {
  _id: unknown;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}): SafeUserDto {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<SafeUserDto> {
  const normalizedEmail = input.email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash,
  });

  return toSafeUser(user);
}

export async function loginWithPassword(input: {
  email: string;
  password: string;
}): Promise<{
  requiresOtp: true;
  email: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}> {
  const normalizedEmail = input.email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password.');
  }

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) {
    throw ApiError.unauthorized('Invalid email or password.');
  }

  const otpMeta = await issueLoginOtp(user._id, user.email, user.name, false);

  return {
    requiresOtp: true,
    email: user.email,
    ...otpMeta,
  };
}

export async function verifyOtpAndIssueSession(input: {
  email: string;
  otp: string;
}): Promise<{ user: SafeUserDto; token: string }> {
  const userId = await verifyLoginOtp(input.email, input.otp);

  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.unauthorized('Account not found.');
  }

  const token = signAuthToken({
    sub: String(user._id),
    email: user.email,
    name: user.name,
  });

  return {
    user: toSafeUser(user),
    token,
  };
}

export async function resendOtp(email: string): Promise<{
  email: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}> {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw ApiError.badRequest('No pending login verification found for this email.');
  }

  const otpMeta = await issueLoginOtp(user._id, user.email, user.name, true);
  return {
    email: user.email,
    ...otpMeta,
  };
}

export async function requestPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    // Return silently to prevent email enumeration
    return;
  }

  await issuePasswordResetOtp(user._id, user.email, user.name);
}

export async function verifyResetCode(input: {
  email: string;
  otp: string;
}): Promise<{ resetToken: string }> {
  return verifyPasswordResetOtp(input.email, input.otp);
}

export async function resetUserPassword(input: {
  email: string;
  otp?: string;
  resetToken?: string;
  newPassword: string;
}): Promise<void> {
  const userId = await consumePasswordResetVerification({
    email: input.email,
    otp: input.otp,
    resetToken: input.resetToken,
  });

  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_SALT_ROUNDS);
  const updated = await User.findByIdAndUpdate(userId, { $set: { passwordHash } });

  if (!updated) {
    throw ApiError.notFound('Account not found.');
  }
}

export async function getAuthenticatedUser(userId: string): Promise<SafeUserDto> {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.unauthorized('User session is no longer valid.');
  }
  return toSafeUser(user);
}
