import { Request, Response } from 'express';
import { env } from '../config/env';
import * as authService from '../services/auth.service';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { getAuthCookieOptions, getClearAuthCookieOptions } from '../utils/jwt';

export const googleLogin = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await authService.loginWithGoogle(req.body.credential);
  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
  sendSuccess(res, 200, 'Signed in with Google successfully.', { user });
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.registerUser(req.body);
  sendSuccess(res, 201, 'Registration successful. You may now log in.', { user });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginWithPassword(req.body);
  sendSuccess(
    res,
    200,
    'Verification code sent to your email. Please enter the 6-digit OTP within 5 minutes.',
    result
  );
});

export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await authService.verifyOtpAndIssueSession(req.body);
  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
  sendSuccess(res, 200, 'Login verified successfully.', { user });
});

export const resendOtp = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.resendOtp(req.body.email);
  sendSuccess(res, 200, 'A new verification code has been sent to your email.', result);
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.requestPasswordReset(req.body.email);
  sendSuccess(
    res,
    200,
    'If an account with that email exists, a password reset code has been sent.',
    null
  );
});

export const verifyResetOtp = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.verifyResetCode(req.body);
  sendSuccess(res, 200, 'Reset code verified. You may now set a new password.', result);
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.resetUserPassword(req.body);
  res.clearCookie(env.COOKIE_NAME, getClearAuthCookieOptions());
  sendSuccess(
    res,
    200,
    'Password has been reset successfully. Please log in with your new password.',
    null
  );
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.clearCookie(env.COOKIE_NAME, getClearAuthCookieOptions());
  sendSuccess(res, 200, 'Logged out successfully.', null);
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const user = await authService.getAuthenticatedUser(req.user.id);
  sendSuccess(res, 200, 'Authenticated user retrieved.', { user });
});
