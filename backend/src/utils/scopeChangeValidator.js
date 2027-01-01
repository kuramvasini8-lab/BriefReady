import { cleanString, cleanStringArray, findEvidenceSpan } from './textUtils.js';

export const ALLOWED_CHANGE_TYPES = [
  'New requirement',
  'Modified requirement',
  'Removed requirement',
  'Additional deliverable',
  'Timeline change',
  'Budget change',
  'Technical change',
  'Contradiction',
];

const CHANGE_TYPE_MAP = {
  'new requirement': 'New requirement',
  new: 'New requirement',
  addition: 'New requirement',
  'modified requirement': 'Modified requirement',
  modified: 'Modified requirement',
  change: 'Modified requirement',
  'removed requirement': 'Removed requirement',
  removed: 'Removed requirement',
  removal: 'Removed requirement',
  'additional deliverable': 'Additional deliverable',
  deliverable: 'Additional deliverable',
  'timeline change': 'Timeline change',
  timeline: 'Timeline change',
  deadline: 'Timeline change',
  'budget change': 'Budget change',
  budget: 'Budget change',
  cost: 'Budget change',
  'technical change': 'Technical change',
  technical: 'Technical change',
  integration: 'Technical change',
  contradiction: 'Contradiction',
  conflict: 'Contradiction',
};

const LEVEL_MAP = {
  high: 'High',
  critical: 'High',
  medium: 'Medium',
  moderate: 'Medium',
  low: 'Low',
  minor: 'Low',
};

const normalizeChangeType = (value) => {
  const key = cleanString(value).toLowerCase();
  if (CHANGE_TYPE_MAP[key]) return CHANGE_TYPE_MAP[key];
  const exact = ALLOWED_CHANGE_TYPES.find((t) => t.toLowerCase() === key);
  return exact || 'New requirement';
};

const normalizeLevel = (value, fallback = 'Medium') => {
  const key = cleanString(value).toLowerCase();
  return LEVEL_MAP[key] || fallback;
};

/**
 * Enforces the Assumption Firewall on AI-detected scope changes.
 *
 * Rules:
 * 1. Every accepted change MUST carry a verbatim `exactEvidence` substring found inside `updatedClientMessage`.
 * 2. Changes with fabricated or missing evidence are NOT returned as verified scope changes;
 *    they are isolated in `filteredOutChanges` and logged in `firewallAudit`.
 * 3. Every detected change starts with `decision: 'Pending'` and never auto-modifies approved scope.
 */
export const validateScopeChanges = (rawOutput, updatedClientMessage, baselineStatus = 'Draft') => {
  if (!rawOutput || typeof rawOutput !== 'object' || Array.isArray(rawOutput)) {
    throw new Error('Scope change AI response is not a valid JSON object.');
  }

  const rawChanges = Array.isArray(rawOutput.changes) ? rawOutput.changes : [];
  const changes = [];
  const filteredOutChanges = [];
  const auditNotes = [];
  const isApprovedBaseline = String(baselineStatus).toLowerCase() === 'approved';

  rawChanges.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const requirementTitle = cleanString(item.requirementTitle);
    if (!requirementTitle) return;

    const rawEvidence = cleanString(item.exactEvidence);
    const span = findEvidenceSpan(updatedClientMessage, rawEvidence);

    if (!span.verified) {
      filteredOutChanges.push({
        id: `sc-drop-${filteredOutChanges.length + 1}`,
        requirementTitle,
        attemptedEvidence: rawEvidence || '(none provided)',
        reason: rawEvidence
          ? 'Quoted evidence does not appear verbatim in the updated client message.'
          : 'No supporting verbatim evidence was provided from the updated client message.',
      });
      return;
    }

    const changeType = normalizeChangeType(item.changeType);
    const riskLevel = normalizeLevel(item.riskLevel, 'Medium');
    const confidence = normalizeLevel(item.confidence, 'Medium');

    // Enforce approval rule: approved baseline or High/Medium/Contradiction/Budget/Timeline always require approval
    const requiresApproval =
      isApprovedBaseline ||
      Boolean(item.requiresApproval) ||
      ['High', 'Medium'].includes(riskLevel) ||
      ['Contradiction', 'Budget change', 'Timeline change', 'New requirement', 'Removed requirement'].includes(
        changeType
      );

    changes.push({
      id: `sc-${changes.length + 1}`,
      changeType,
      requirementTitle,
      previousRequirement: cleanString(item.previousRequirement, 'Not in current scope'),
      updatedRequirement: cleanString(item.updatedRequirement, span.exactText),
      exactEvidence: span.exactText, // Always the verbatim slice from the updated message
      evidenceSpan: {
        start: span.start,
        end: span.end,
        matchType: span.matchType,
      },
      evidenceVerified: true,
      impactDescription: cleanString(
        item.impactDescription,
        'Potential scope impact if implemented; confirm with client before changing approved work.'
      ),
      affectedDeliverables: cleanStringArray(item.affectedDeliverables),
      riskLevel,
      requiresApproval,
      confidence,
      decision: 'Pending', // Never auto-approve AI-detected scope changes
    });
  });

  if (filteredOutChanges.length > 0) {
    auditNotes.push(
      `Assumption Firewall blocked ${filteredOutChanges.length} detected change(s) whose supporting quote could not be verified verbatim in the updated client message.`
    );
  }
  if (changes.length > 0 && isApprovedBaseline) {
    auditNotes.push(
      'Baseline scope is marked Approved — all detected changes require explicit approval before creating a new version.'
    );
  }
  if (auditNotes.length === 0) {
    auditNotes.push(
      'All detected scope changes passed verbatim evidence verification against the updated client message.'
    );
  }

  const byType = ALLOWED_CHANGE_TYPES.reduce((acc, type) => {
    acc[type] = changes.filter((c) => c.changeType === type).length;
    return acc;
  }, {});

  return {
    summary: cleanString(
      rawOutput.summary,
      changes.length
        ? `Detected ${changes.length} verified scope change(s) compared against the current project scope.`
        : 'No verified scope changes detected in the updated client message.'
    ),
    changes,
    filteredOutChanges,
    firewallAudit: {
      firewallStatus: filteredOutChanges.length > 0 ? 'ITEMS_FILTERED' : 'STRICT_VERIFIED',
      totalSubmitted: rawChanges.length,
      verifiedCount: changes.length,
      blockedCount: filteredOutChanges.length,
      auditNotes,
      verifiedAt: new Date().toISOString(),
    },
    counts: {
      total: changes.length,
      highRisk: changes.filter((c) => c.riskLevel === 'High').length,
      mediumRisk: changes.filter((c) => c.riskLevel === 'Medium').length,
      lowRisk: changes.filter((c) => c.riskLevel === 'Low').length,
      requiresApproval: changes.filter((c) => c.requiresApproval).length,
      uncertain: changes.filter((c) => c.confidence === 'Low').length,
      byType,
    },
  };
};
