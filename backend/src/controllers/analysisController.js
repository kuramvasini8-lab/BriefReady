import {
  analyzeWithGemini,
  detectScopeChangesWithGemini,
} from '../services/geminiService.js';
import { validateAndEnforceFirewall } from '../utils/evidenceValidator.js';
import { buildStructuredBrief } from '../utils/briefBuilder.js';
import { validateScopeChanges } from '../utils/scopeChangeValidator.js';

const deriveProjectName = (projectName, category) => {
  if (projectName) return projectName;
  return `${category || 'Project'} Brief Review`;
};

const computeChangesSummary = (previousAnalysis, nextAnalysis) => {
  if (!previousAnalysis || !previousAnalysis.summary) return null;
  const prev = previousAnalysis.summary;
  const next = nextAnalysis.summary;

  return {
    confirmedDelta: next.confirmedCount - (prev.confirmedCount ?? 0),
    unclearDelta: next.unclearCount - (prev.unclearCount ?? 0),
    missingDelta: next.missingCount - (prev.missingCount ?? 0),
    highRiskDelta: next.highRiskCount - (prev.highRiskCount ?? 0),
  };
};

export const analyzeProject = async (req, res, next) => {
  try {
    const { projectName, category, clientRequest } = req.validatedInput;
    const resolvedName = deriveProjectName(projectName, category);

    const { rawAnalysis, modelUsed } = await analyzeWithGemini({
      projectName: resolvedName,
      category,
      clientRequest,
    });

    const validatedAnalysis = validateAndEnforceFirewall(rawAnalysis, clientRequest);
    const { brief, markdown } = buildStructuredBrief({
      projectName: resolvedName,
      category,
      clientRequest,
      analysis: validatedAnalysis,
    });

    return res.status(200).json({
      success: true,
      data: {
        id: `br-${Date.now()}`,
        projectName: resolvedName,
        category,
        originalRequest: clientRequest,
        analyzedAt: new Date().toISOString(),
        modelUsed,
        analysis: validatedAnalysis,
        projectBrief: brief,
        projectBriefMarkdown: markdown,
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const reanalyzeProject = async (req, res, next) => {
  try {
    const { projectName, category, clientRequest, previousRequest, previousAnalysis } =
      req.validatedInput;
    const resolvedName = deriveProjectName(projectName, category);

    const { rawAnalysis, modelUsed } = await analyzeWithGemini({
      projectName: resolvedName,
      category,
      clientRequest,
      isReanalysis: true,
      previousRequest,
    });

    const validatedAnalysis = validateAndEnforceFirewall(rawAnalysis, clientRequest);
    const { brief, markdown } = buildStructuredBrief({
      projectName: resolvedName,
      category,
      clientRequest,
      analysis: validatedAnalysis,
    });

    return res.status(200).json({
      success: true,
      data: {
        id: `br-${Date.now()}`,
        projectName: resolvedName,
        category,
        originalRequest: clientRequest,
        analyzedAt: new Date().toISOString(),
        modelUsed,
        changesSummary: computeChangesSummary(previousAnalysis, validatedAnalysis),
        analysis: validatedAnalysis,
        projectBrief: brief,
        projectBriefMarkdown: markdown,
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const generateBrief = (req, res, next) => {
  try {
    const { projectName, category, clientRequest, analysis, updates } =
      req.validatedBriefInput;
    const resolvedName = deriveProjectName(projectName, category);

    // Re-enforce Assumption Firewall on confirmed items if original clientRequest is present
    const safeAnalysis = clientRequest
      ? validateAndEnforceFirewall(analysis, clientRequest)
      : analysis;

    const { brief, markdown } = buildStructuredBrief({
      projectName: resolvedName,
      category,
      clientRequest,
      analysis: safeAnalysis,
      updates,
    });

    return res.status(200).json({
      success: true,
      data: {
        projectBrief: brief,
        projectBriefMarkdown: markdown,
        firewallStatus: safeAnalysis?.assumptionFirewallReport?.firewallStatus || 'STRICT_VERIFIED',
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const detectScopeChanges = async (req, res, next) => {
  try {
    const {
      projectName,
      category,
      baselineStatus,
      currentScope,
      updatedClientMessage,
    } = req.validatedScopeChange;
    const resolvedName = deriveProjectName(projectName, category);

    const { rawScopeChanges, modelUsed } = await detectScopeChangesWithGemini({
      projectName: resolvedName,
      category,
      baselineStatus,
      currentScope,
      updatedClientMessage,
    });

    const validated = validateScopeChanges(
      rawScopeChanges,
      updatedClientMessage,
      baselineStatus
    );

    return res.status(200).json({
      success: true,
      data: {
        id: `scd-${Date.now()}`,
        detectedAt: new Date().toISOString(),
        modelUsed,
        baselineStatus,
        updatedClientMessage,
        ...validated,
      },
    });
  } catch (err) {
    return next(err);
  }
};
