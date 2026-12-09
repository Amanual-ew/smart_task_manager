import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  byDateQuerySchema,
  weeklyQuerySchema,
  yearlyQuerySchema,
} from '../validators/dashboard.validator';

const router = Router();

router.use(requireAuth);

router.get('/stats', dashboardController.getStats);

router.get(
  '/weekly',
  validateRequest({ query: weeklyQuerySchema }),
  dashboardController.getWeekly
);

router.get(
  '/yearly',
  validateRequest({ query: yearlyQuerySchema }),
  dashboardController.getYearly
);

router.get(
  '/by-date',
  validateRequest({ query: byDateQuerySchema }),
  dashboardController.getByDate
);

export default router;
