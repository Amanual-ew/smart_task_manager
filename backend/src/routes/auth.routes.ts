import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { authRateLimiter, otpRateLimiter } from '../middlewares/rateLimit.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyOtpSchema,
  verifyResetOtpSchema,
} from '../validators/auth.validator';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validateRequest({ body: registerSchema }),
  authController.register
);

router.post(
  '/login',
  authRateLimiter,
  validateRequest({ body: loginSchema }),
  authController.login
);

router.post(
  '/verify-otp',
  otpRateLimiter,
  validateRequest({ body: verifyOtpSchema }),
  authController.verifyOtp
);

router.post(
  '/resend-otp',
  otpRateLimiter,
  validateRequest({ body: resendOtpSchema }),
  authController.resendOtp
);

router.post(
  '/forgot-password',
  authRateLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  authController.forgotPassword
);

router.post(
  '/verify-reset-otp',
  otpRateLimiter,
  validateRequest({ body: verifyResetOtpSchema }),
  authController.verifyResetOtp
);

router.post(
  '/reset-password',
  authRateLimiter,
  validateRequest({ body: resetPasswordSchema }),
  authController.resetPassword
);

router.post('/logout', authController.logout);

router.get('/me', requireAuth, authController.getMe);

export default router;
