import { Router } from 'express';
import { getDatabaseStatus } from '../config/db';
import { env } from '../config/env';
import { sendSuccess } from '../utils/apiResponse';
import { getLocalDateString } from '../utils/timezone';
import authRouter from './auth.routes';
import categoryRouter from './category.routes';
import dashboardRouter from './dashboard.routes';
import taskRouter from './task.routes';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(res, 200, 'TradeEthiopia Smart Task Manager API is healthy', {
    status: 'ok',
    database: getDatabaseStatus(),
    timezone: env.APP_TIMEZONE,
    localDate: getLocalDateString(),
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRouter);
router.use('/categories', categoryRouter);
router.use('/tasks', taskRouter);
router.use('/dashboard', dashboardRouter);

export default router;
