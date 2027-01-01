import { Router } from 'express';
import {
  analyzeProject,
  detectScopeChanges,
  generateBrief,
  reanalyzeProject,
} from '../controllers/analysisController.js';
import {
  validateAnalyzePayload,
  validateGenerateBriefPayload,
  validateReanalyzePayload,
  validateScopeChangePayload,
} from '../middleware/validateRequest.js';
import { analyzeRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/analyze', analyzeRateLimiter, validateAnalyzePayload, analyzeProject);
router.post('/reanalyze', analyzeRateLimiter, validateReanalyzePayload, reanalyzeProject);
router.post('/generate-brief', validateGenerateBriefPayload, generateBrief);
router.post(
  '/detect-scope-changes',
  analyzeRateLimiter,
  validateScopeChangePayload,
  detectScopeChanges
);

export default router;
