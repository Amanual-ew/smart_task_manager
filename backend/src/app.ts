import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import apiRouter from './routes';
import { ApiError } from './utils/apiError';

export function createApp() {
  const app = express();

  // Respect X-Forwarded-* headers behind reverse proxies (Render, Railway, Cloud Run, Nginx)
  app.set('trust proxy', 1);

  // Security headers
  app.use(helmet());

  // Strict origin allowlist CORS with credentials enabled for HttpOnly cookies
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow server-to-server / curl requests without an Origin header
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(ApiError.forbidden('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  // Body & cookie parsing with payload limit
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Mount REST API routes
  app.use('/api', apiRouter);

  // 404 & centralized error handler
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
