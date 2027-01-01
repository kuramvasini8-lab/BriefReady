import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

export const apiRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests from this client. Please wait a few minutes and try again.',
    },
  },
});

export const analyzeRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: Math.max(10, Math.floor(config.rateLimitMaxRequests / 2)),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'ANALYZE_RATE_LIMITED',
      message: 'Analysis limit reached for this window. Please wait briefly before running another analysis.',
    },
  },
});
