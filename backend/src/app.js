import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env.js';
import healthRoutes from './routes/healthRoutes.js';
import analysisRoutes from './routes/analysisRoutes.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

// Trust reverse proxy headers when deployed behind Vercel proxy
app.set('trust proxy', 1);

app.use(helmet());

const getAllowedOrigins = () => {
  const origins = [...config.allowedOrigins];
  if (process.env.VERCEL_URL) {
    origins.push(`https://${process.env.VERCEL_URL}`.replace(/\/+$/, ''));
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`.replace(/\/+$/, ''));
  }
  return origins;
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin, server-to-server, and CLI requests without Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      const allowed = getAllowedOrigins();
      if (allowed.includes(normalized) || allowed.includes('*')) {
        return callback(null, true);
      }
      // Allow localhost / 127.0.0.1 in development
      if (
        config.nodeEnv === 'development' &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)
      ) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use('/api', apiRateLimiter);

app.get('/', (_req, res) => {
  res.json({
    service: 'BriefReady – Project Brief Review API',
    status: 'running',
    health: '/api/health',
  });
});

app.use('/api', healthRoutes);
app.use('/api', analysisRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
