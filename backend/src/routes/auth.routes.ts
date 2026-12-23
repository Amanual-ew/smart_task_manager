import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { authRateLimiter } from '../middlewares/rateLimit.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { googleLoginSchema } from '../validators/auth.validator';

const router = Router();

router.post(
  '/google',
  authRateLimiter,
  validateRequest({ body: googleLoginSchema }),
  authController.googleLogin
);

router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.getMe);

export default router;
