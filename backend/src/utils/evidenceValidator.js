import { cleanString, cleanStringArray, findEvidenceSpan } from './textUtils.js';

const PRIORITY_RISK_MAP = {
  high: 'High',
  critical: 'High',
  medium: 'Medium',
  moderate: 'Medium',
  low: 'Low',
  minor: 'Low',
};

const PRIORITY_QUESTION_MAP = {
  critical: 'Critical',
  high: 'Critical',
  important: 'Important',
  medium: 'Important',
  additional: 'Additional',
  low: 'Additional',
};

const normalizeRiskPriority = (value) => {
  const key = cleanString(value, 'Medium').toLowerCase();
  return PRIORITY_RISK_MAP[key] || 'Medium';
};

const normalizeQuestionPriority = (value) => {
  const key = cleanString(value, 'Important').toLowerCase();
  return PRIORITY_QUESTION_MAP[key] || 'Important';
};

const normalizeOptionalSuggestions = (rawSuggestions) => {
  if (!Array.isArray(rawSuggestions)) return [];
  return rawSuggestions
    .map((item, idx) => {
      if (typeof item === 'string') {
        const text = item.trim();
        if (!text) return null;
        return {
          id: `sug-${idx + 1}`,
          title: text,
          description: '',
          source: 'ai-suggestion',
          status: 'NOT_CONFIRMED',
          note: 'Optional suggestion — not confirmed by client.',
        };
      }
      if (item && typeof item === 'object') {
        const title = cleanString(item.title || item.name || item.suggestion);
        const description = cleanString(item.description || item.reason || item.note);
        if (!title && !description) return null;
        return {
          id: `sug-${idx + 1}`,
          title: title || description.slice(0, 80),
          description: title ? description : '',
          source: 'ai-suggestion',
          status: 'NOT_CONFIRMED',
          note: 'Optional suggestion — not confirmed by client.',
        };
      }
      return null;
    })
    .filter(Boolean);
};

const normalizeDeliverables = (rawDeliverables) => {
  if (!Array.isArray(rawDeliverables)) return [];
  return rawDeliverables
    .map((item, idx) => {
      if (typeof item === 'string') {
        const title = item.trim();
        if (!title) return null;
        return {
          id: `del-${idx + 1}`,
          title,
          completed: false,
          status: 'To be confirmed',
        };
      }
      if (item && typeof item === 'object') {
        const title = cleanString(item.title || item.name || item.item);
        if (!title) return null;
        return {
          id: cleanString(item.id, `del-${idx + 1}`),
          title,
          completed: Boolean(item.completed),
          status: cleanString(item.status, 'To be confirmed'),
        };
      }
      return null;
    })
    .filter(Boolean);
};

/**
 * Validates and enforces the Assumption Firewall on raw AI output.
 *
 * Guarantees:
 * 1. Every confirmed requirement has an EXACT verified quote found inside `originalRequest`.
 * 2. Fabricated or empty quotes are strictly rejected from Confirmed and logged in `downgradedItems`.
 * 3. Unclear requirements only carry evidence strings that exist verbatim in `originalRequest`.
 * 4. Vague terms are kept only if they appear inside `originalRequest`.
 * 5. AI suggestions are strictly isolated in `optionalSuggestions` with status `NOT_CONFIRMED`.
 */
export const validateAndEnforceFirewall = (rawAnalysis, originalRequest) => {
  if (!rawAnalysis || typeof rawAnalysis !== 'object' || Array.isArray(rawAnalysis)) {
    throw new Error('AI response is not a valid JSON object.');
  }

  const downgradedItems = [];
  const auditNotes = [];

  // 1. Validate Confirmed Requirements
  const rawConfirmed = Array.isArray(rawAnalysis.confirmedRequirements)
    ? rawAnalysis.confirmedRequirements
    : [];

  const confirmedRequirements = [];
  const seenConfirmedEvidence = new Set();

  rawConfirmed.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const title = cleanString(item.title);
    const description = cleanString(item.description);
    const rawEvidence = cleanString(item.evidence);
    const category = cleanString(item.category, 'Functional');

    if (!title) return;

    const span = findEvidenceSpan(originalRequest, rawEvidence);

    if (!span.verified) {
      // Strictly downgrade: never allow unsupported items into Confirmed
      downgradedItems.push({
        id: `fw-drop-${downgradedItems.length + 1}`,
        originalTitle: title,
        originalDescription: description,
        attemptedEvidence: rawEvidence || '(none provided)',
        fromSection: 'confirmedRequirements',
        action: 'MOVED_TO_OPTIONAL_SUGGESTIONS',
        reason: rawEvidence
          ? 'The supporting quotation does not appear verbatim in the original client request.'
          : 'No supporting quotation from the original client request was provided.',
      });
      return;
    }

    const dedupeKey = `${title.toLowerCase()}::${span.start}:${span.end}`;
    if (seenConfirmedEvidence.has(dedupeKey)) return;
    seenConfirmedEvidence.add(dedupeKey);

    confirmedRequirements.push({
      id: `req-c-${confirmedRequirements.length + 1}`,
      title,
      description: description || `Explicitly stated in client request: "${span.exactText}"`,
      evidence: span.exactText, // Always the exact slice from original text
      evidenceSpan: { start: span.start, end: span.end, matchType: span.matchType },
      evidenceVerified: true,
      category,
      status: 'CONFIRMED',
      sourceIndex: index,
    });
  });

  // 2. Validate Unclear Requirements
  const rawUnclear = Array.isArray(rawAnalysis.unclearRequirements)
    ? rawAnalysis.unclearRequirements
    : [];

  const unclearRequirements = [];
  let unclearWithoutExactEvidence = 0;

  rawUnclear.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const title = cleanString(item.title);
    const description = cleanString(item.description);
    const rawEvidence = cleanString(item.evidence);
    const whyUnclear = cleanString(
      item.whyUnclear,
      'This detail is mentioned in the request but lacks measurable or specific acceptance criteria.'
    );

    if (!title) return;

    const span = findEvidenceSpan(originalRequest, rawEvidence);

    if (!span.verified && rawEvidence) {
      unclearWithoutExactEvidence += 1;
      downgradedItems.push({
        id: `fw-drop-${downgradedItems.length + 1}`,
        originalTitle: title,
        originalDescription: description,
        attemptedEvidence: rawEvidence,
        fromSection: 'unclearRequirements',
        action: 'EVIDENCE_STRIPPED',
        reason: 'Supporting quote could not be verified in the original request, so the quote was removed.',
      });
    }

    unclearRequirements.push({
      id: `req-u-${unclearRequirements.length + 1}`,
      title,
      description: description || whyUnclear,
      evidence: span.verified ? span.exactText : '',
      evidenceSpan: span.verified
        ? { start: span.start, end: span.end, matchType: span.matchType }
        : null,
      evidenceVerified: span.verified,
      whyUnclear,
      status: 'UNCLEAR',
    });
  });

  // 3. Validate Missing Requirements
  const rawMissing = Array.isArray(rawAnalysis.missingRequirements)
    ? rawAnalysis.missingRequirements
    : [];

  const missingRequirements = rawMissing
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const title = cleanString(item.title);
      if (!title) return null;
      return {
        id: '',
        title,
        description: cleanString(item.description, 'Not specified in the client request.'),
        whyItMatters: cleanString(
          item.whyItMatters,
          'Needed to accurately define scope and avoid rework during implementation.'
        ),
        potentialImpact: cleanString(
          item.potentialImpact,
          'Proceeding without confirming this detail risks scope misunderstanding or rework.'
        ),
        status: 'MISSING',
      };
    })
    .filter(Boolean)
    .map((item, idx) => ({ ...item, id: `req-m-${idx + 1}` }));

  // 4. Validate Vague Terms (must exist in originalRequest)
  const rawVagueTerms = Array.isArray(rawAnalysis.vagueTerms) ? rawAnalysis.vagueTerms : [];
  const vagueTerms = [];
  rawVagueTerms.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const term = cleanString(item.term);
    const originalContext = cleanString(item.originalContext);
    const reason = cleanString(item.reason, 'Subjective or unmeasurable phrasing.');
    if (!term) return;

    const termSpan = findEvidenceSpan(originalRequest, term);
    const contextSpan = originalContext
      ? findEvidenceSpan(originalRequest, originalContext)
      : { verified: false };

    if (!termSpan.verified && !contextSpan.verified) {
      auditNotes.push(
        `Filtered vague term "${term}" because it was not found in the original client request.`
      );
      return;
    }

    const activeSpan = termSpan.verified ? termSpan : contextSpan;
    vagueTerms.push({
      id: `vague-${vagueTerms.length + 1}`,
      term: termSpan.verified ? termSpan.exactText : term,
      originalContext: contextSpan.verified ? contextSpan.exactText : activeSpan.exactText,
      evidenceSpan: {
        start: activeSpan.start,
        end: activeSpan.end,
        matchType: activeSpan.matchType,
      },
      evidenceVerified: true,
      reason,
    });
  });

  // 5. Validate Risks
  const rawRisks = Array.isArray(rawAnalysis.risks) ? rawAnalysis.risks : [];
  const risks = rawRisks
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const title = cleanString(item.title);
      if (!title) return null;
      return {
        id: '',
        title,
        description: cleanString(item.description),
        priority: normalizeRiskPriority(item.priority),
        relatedRequirement: cleanString(item.relatedRequirement, 'General scope'),
        whyItMatters: cleanString(item.whyItMatters || item.description),
        impact: cleanString(
          item.impact,
          'Potential risk to project planning or alignment if left unconfirmed.'
        ),
        recommendedClarification: cleanString(
          item.recommendedClarification,
          'Confirm this requirement directly with the client before starting development.'
        ),
      };
    })
    .filter(Boolean)
    .map((item, idx) => ({ ...item, id: `risk-${idx + 1}` }));

  // 6. Validate & deduplicate Clarification Questions
  const rawQuestions = Array.isArray(rawAnalysis.clarificationQuestions)
    ? rawAnalysis.clarificationQuestions
    : [];
  const seenQuestions = new Set();
  const clarificationQuestions = rawQuestions
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const question = cleanString(item.question);
      if (!question) return null;
      const dedupeKey = question.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (seenQuestions.has(dedupeKey)) return null;
      seenQuestions.add(dedupeKey);
      return {
        id: '',
        question,
        reason: cleanString(item.reason, 'Clarifies an unresolved project decision.'),
        priority: normalizeQuestionPriority(item.priority),
        relatedRequirement: cleanString(item.relatedRequirement, 'Project scope'),
        answered: Boolean(item.answered),
      };
    })
    .filter(Boolean)
    .map((item, idx) => ({ ...item, id: `q-${idx + 1}` }));

  // 7. Optional Suggestions (strictly isolated) + any downgraded confirmed items
  const optionalSuggestions = normalizeOptionalSuggestions(rawAnalysis.optionalSuggestions);
  downgradedItems
    .filter((entry) => entry.action === 'MOVED_TO_OPTIONAL_SUGGESTIONS')
    .forEach((entry) => {
      optionalSuggestions.push({
        id: `sug-fw-${optionalSuggestions.length + 1}`,
        title: entry.originalTitle,
        description: entry.originalDescription,
        source: 'firewall-downgraded',
        status: 'NOT_CONFIRMED',
        note: `Blocked from Confirmed by Assumption Firewall: ${entry.reason}`,
      });
    });

  // 8. Deliverables (default checklist if AI returned empty)
  let deliverables = normalizeDeliverables(rawAnalysis.deliverables);
  if (deliverables.length === 0) {
    deliverables = [
      { id: 'del-1', title: 'Finalise project requirements with client', completed: false, status: 'To be confirmed' },
      { id: 'del-2', title: 'Confirm unresolved features and scope boundaries', completed: false, status: 'To be confirmed' },
      { id: 'del-3', title: 'Confirm design direction and visual references', completed: false, status: 'To be confirmed' },
      { id: 'del-4', title: 'Confirm delivery schedule and key milestones', completed: false, status: 'To be confirmed' },
      { id: 'del-5', title: 'Approve final project brief before development', completed: false, status: 'To be confirmed' },
    ];
  }

  // 9. Build Firewall Audit Report
  const movedCount = downgradedItems.filter(
    (d) => d.action === 'MOVED_TO_OPTIONAL_SUGGESTIONS'
  ).length;
  if (movedCount > 0) {
    auditNotes.unshift(
      `${movedCount} item(s) lacked exact supporting quotes in the original request and were moved out of Confirmed Requirements.`
    );
  }
  if (unclearWithoutExactEvidence > 0) {
    auditNotes.push(
      `${unclearWithoutExactEvidence} unclear item(s) had unverified quotes removed to prevent fabricated evidence.`
    );
  }
  if (auditNotes.length === 0) {
    auditNotes.push(
      'All confirmed requirements passed verbatim evidence verification against the original client request.'
    );
  }

  const firewallReport = {
    firewallStatus: downgradedItems.length > 0 ? 'ITEMS_FILTERED' : 'STRICT_VERIFIED',
    totalSubmittedConfirmed: rawConfirmed.length,
    verifiedConfirmed: confirmedRequirements.length,
    unclearVerified: unclearRequirements.filter((u) => u.evidenceVerified).length,
    unclearWithoutExactEvidence,
    missingIdentified: missingRequirements.length,
    suggestionsIsolated: optionalSuggestions.length,
    downgradedItems,
    auditNotes,
    verifiedAt: new Date().toISOString(),
  };

  const summary = {
    confirmedCount: confirmedRequirements.length,
    unclearCount: unclearRequirements.length,
    missingCount: missingRequirements.length,
    vagueTermsCount: vagueTerms.length,
    highRiskCount: risks.filter((r) => r.priority === 'High').length,
    mediumRiskCount: risks.filter((r) => r.priority === 'Medium').length,
    lowRiskCount: risks.filter((r) => r.priority === 'Low').length,
    totalRisks: risks.length,
    totalQuestions: clarificationQuestions.length,
    criticalQuestions: clarificationQuestions.filter((q) => q.priority === 'Critical').length,
    optionalSuggestionsCount: optionalSuggestions.length,
  };

  return {
    projectOverview: cleanString(
      rawAnalysis.projectOverview,
      'Project overview pending clarification based on the submitted client request.'
    ),
    projectObjectives: cleanStringArray(rawAnalysis.projectObjectives),
    confirmedRequirements,
    unclearRequirements,
    missingRequirements,
    vagueTerms,
    risks,
    clarificationQuestions,
    deliverables,
    optionalSuggestions,
    assumptionFirewallReport: firewallReport,
    summary,
  };
};
