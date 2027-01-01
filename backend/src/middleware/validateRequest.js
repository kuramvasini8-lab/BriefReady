import { config } from '../config/env.js';
import { AppError } from '../services/geminiService.js';

const normalizeCategory = (category) => {
  if (!category || typeof category !== 'string') return 'Other';
  const trimmed = category.trim();
  const match = config.allowedCategories.find(
    (c) => c.toLowerCase() === trimmed.toLowerCase()
  );
  return match || 'Other';
};

export const validateAnalyzePayload = (req, _res, next) => {
  const { projectName = '', category = 'Other', clientRequest = '' } = req.body || {};

  if (typeof clientRequest !== 'string') {
    return next(
      new AppError('Client request text must be a string.', 400, 'VALIDATION_ERROR')
    );
  }

  const trimmedRequest = clientRequest.trim();
  if (!trimmedRequest) {
    return next(
      new AppError(
        'Please paste the original client project request before analysing.',
        400,
        'EMPTY_INPUT'
      )
    );
  }

  if (trimmedRequest.length < config.minRequestLength) {
    return next(
      new AppError(
        `Please enter at least ${config.minRequestLength} characters so BriefReady can perform a meaningful review.`,
        400,
        'INPUT_TOO_SHORT'
      )
    );
  }

  if (trimmedRequest.length > config.maxRequestLength) {
    return next(
      new AppError(
        `Client request exceeds the ${config.maxRequestLength.toLocaleString()} character limit.`,
        400,
        'INPUT_TOO_LONG'
      )
    );
  }

  const safeProjectName =
    typeof projectName === 'string'
      ? projectName.trim().slice(0, config.maxProjectNameLength)
      : '';

  req.validatedInput = {
    projectName: safeProjectName,
    category: normalizeCategory(category),
    clientRequest: trimmedRequest,
  };

  return next();
};

export const validateReanalyzePayload = (req, _res, next) => {
  const {
    projectName = '',
    category = 'Other',
    updatedRequest = '',
    clientRequest = '',
    originalRequest = '',
    previousAnalysis = null,
  } = req.body || {};

  const targetText = typeof updatedRequest === 'string' && updatedRequest.trim()
    ? updatedRequest.trim()
    : typeof clientRequest === 'string'
    ? clientRequest.trim()
    : '';

  if (!targetText) {
    return next(
      new AppError(
        'Please provide the updated project request to reanalyse.',
        400,
        'EMPTY_INPUT'
      )
    );
  }

  if (targetText.length < config.minRequestLength) {
    return next(
      new AppError(
        `Please enter at least ${config.minRequestLength} characters to reanalyse.`,
        400,
        'INPUT_TOO_SHORT'
      )
    );
  }

  if (targetText.length > config.maxRequestLength) {
    return next(
      new AppError(
        `Updated request exceeds the ${config.maxRequestLength.toLocaleString()} character limit.`,
        400,
        'INPUT_TOO_LONG'
      )
    );
  }

  req.validatedInput = {
    projectName:
      typeof projectName === 'string'
        ? projectName.trim().slice(0, config.maxProjectNameLength)
        : '',
    category: normalizeCategory(category),
    clientRequest: targetText,
    previousRequest: typeof originalRequest === 'string' ? originalRequest.trim() : '',
    previousAnalysis,
  };

  return next();
};

export const validateGenerateBriefPayload = (req, _res, next) => {
  const {
    projectName = '',
    category = 'Other',
    clientRequest = '',
    analysis = null,
    updates = null,
  } = req.body || {};

  if (!analysis || typeof analysis !== 'object' || Array.isArray(analysis)) {
    return next(
      new AppError(
        'A valid analysis object is required to generate a project brief.',
        400,
        'VALIDATION_ERROR'
      )
    );
  }

  const safeClientRequest =
    typeof clientRequest === 'string'
      ? clientRequest.trim().slice(0, config.maxRequestLength)
      : '';

  req.validatedBriefInput = {
    projectName:
      typeof projectName === 'string'
        ? projectName.trim().slice(0, config.maxProjectNameLength)
        : '',
    category: normalizeCategory(category),
    clientRequest: safeClientRequest,
    analysis,
    updates:
      updates && typeof updates === 'object' && !Array.isArray(updates) ? updates : null,
  };

  return next();
};

export const validateScopeChangePayload = (req, _res, next) => {
  const {
    projectName = '',
    category = 'Other',
    baselineStatus = 'Draft',
    currentScope = null,
    updatedClientMessage = '',
  } = req.body || {};

  if (typeof updatedClientMessage !== 'string') {
    return next(
      new AppError('Updated client message must be a string.', 400, 'VALIDATION_ERROR')
    );
  }

  const trimmed = updatedClientMessage.trim();
  if (!trimmed) {
    return next(
      new AppError(
        'Please paste the updated client message before running Scope Change Detector.',
        400,
        'EMPTY_INPUT'
      )
    );
  }

  if (trimmed.length < config.minRequestLength) {
    return next(
      new AppError(
        `Please enter at least ${config.minRequestLength} characters so BriefReady can detect scope changes.`,
        400,
        'INPUT_TOO_SHORT'
      )
    );
  }

  if (trimmed.length > config.maxRequestLength) {
    return next(
      new AppError(
        `Updated message exceeds the ${config.maxRequestLength.toLocaleString()} character limit.`,
        400,
        'INPUT_TOO_LONG'
      )
    );
  }

  if (!currentScope || typeof currentScope !== 'object' || Array.isArray(currentScope)) {
    return next(
      new AppError(
        'Current project scope context is required to compare changes.',
        400,
        'VALIDATION_ERROR'
      )
    );
  }

  req.validatedScopeChange = {
    projectName:
      typeof projectName === 'string'
        ? projectName.trim().slice(0, config.maxProjectNameLength)
        : '',
    category: normalizeCategory(category),
    baselineStatus: typeof baselineStatus === 'string' ? baselineStatus.trim() : 'Draft',
    currentScope,
    updatedClientMessage: trimmed,
  };

  return next();
};
