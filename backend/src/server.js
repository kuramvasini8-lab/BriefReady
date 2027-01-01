import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config, isGeminiConfigured } from './config/env.js';
import healthRoutes from './routes/healthRoutes.js';
import analysisRoutes from './routes/analysisRoutes.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

// Trust reverse proxy headers when deployed behind Render/Vercel proxies
app.set('trust proxy', 1);

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server requests or local CLI tools without Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (
        config.allowedOrigins.includes(normalized) ||
        config.allowedOrigins.includes('*')
      ) {
        return callback(null, true);
      }
      // In development, allow any localhost / 127.0.0.1 port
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

app.listen(config.port, () => {
  console.log(`BriefReady API running on http://localhost:${config.port}`);
  console.log(
    `Gemini AI configured: ${isGeminiConfigured() ? `YES (${config.geminiModel})` : 'NO (set GEMINI_API_KEY in backend/.env)'}`
  );
});
