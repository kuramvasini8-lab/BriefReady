import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  allowedOrigins: parseOrigins(process.env.FRONTEND_URL),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 30,
  minRequestLength: 15,
  maxRequestLength: 12000,
  maxProjectNameLength: 120,
  allowedCategories: [
    'Website',
    'E-commerce',
    'Mobile Application',
    'Web Application',
    'Software Development',
    'Other',
  ],
};

export const isGeminiConfigured = () => {
  const key = config.geminiApiKey;
  return Boolean(key && key !== 'your_gemini_api_key_here' && key.length > 10);
};
