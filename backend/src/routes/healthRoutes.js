import { Router } from 'express';
import { config, isGeminiConfigured } from '../config/env.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'BriefReady API',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    aiConfigured: isGeminiConfigured(),
    model: config.geminiModel,
  });
});

export default router;
