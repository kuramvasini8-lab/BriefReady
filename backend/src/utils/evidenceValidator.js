import { cleanString, cleanStringArray, findEvidenceSpan } from './textUtils.js';

const PRIORITY_RISK_MAP = {
  high: 'High',
  critical: 'High',
  medium: 'Medium',
  moderate: 'Medium',
  low: 'Low',
  minor: 'Low',
};

const PRIORITY_RANK = {
  High: 1,
  Critical: 1,
  Medium: 2,
  Important: 2,
  Low: 3,
  Additional: 3,
};

const PRIORITY_QUESTION_MAP = {
  critical: 'Critical',
  high: 'Critical',
  important: 'Important',
  medium: 'Important',
  additional: 'Additional',
  low: 'Additional',
};

/**
 * Canonical taxonomy for normalizing synonymous Missing Requirement titles
 * so the same scope gap is labeled consistently across repeated analyses.
 * Never injects missing requirements that Gemini did not identify.
 */
const CANONICAL_MISSING_RULES = [
  {
    canonical: 'Payment Methods & Processing',
    pattern: /\b(payment|payments|gateway|checkout payment|stripe|razorpay|billing)\b/i,
  },
  {
    canonical: 'User Accounts & Authentication',
    pattern: /\b(user account|customer account|authentication|login|sign ?in|registration|user role)\b/i,
  },
  {
    canonical: 'Admin Dashboard & Management',
    pattern: /\b(admin|administrator|back ?office|cms|content management panel|dashboard)\b/i,
  },
  {
    canonical: 'Product Catalogue & Inventory Management',
    pattern: /\b(product catalog|product catalogue|inventory|sku|stock management|product management)\b/i,
  },
  {
    canonical: 'Delivery, Shipping & Order Tracking',
    pattern: /\b(delivery|shipping|fulfil+ment|order tracking|logistics|dispatch)\b/i,
  },
  {
    canonical: 'Project Scope & Page Count',
    pattern: /\b(number of pages|page count|sitemap|site structure|screens count)\b/i,
  },
  {
    canonical: 'Content Responsibility & Assets',
    pattern: /\b(content responsibility|content ownership|copywriting|product images|assets|who will provide)\b/i,
  },
  {
    canonical: 'Design References & Brand Guidelines',
    pattern: /\b(design reference|brand guideline|branding|colour palette|color palette|style guide|ui reference|wireframe)\b/i,
  },
  {
    canonical: 'Project Deadline & Milestones',
    pattern: /\b(deadline|timeline|completion date|launch date|schedule|milestone)\b/i,
  },
  {
    canonical: 'Third-Party Integrations',
    pattern: /\b(third[- ]party|external api|crm|erp|analytics integration|email notification|webhook)\b/i,
  },
  {
    canonical: 'Hosting, Deployment & Maintenance',
    pattern: /\b(hosting|deployment|domain|ssl|server|infrastructure|maintenance|support)\b/i,
  },
  {
    canonical: 'Budget & Constraints',
    pattern: /\b(budget|cost constraint|pricing limit|financial constraint)\b/i,
  },
];

export const canonicalizeMissingTitle = (rawTitle) => {
  const cleaned = cleanString(rawTitle);
  if (!cleaned) return '';
  for (const rule of CANONICAL_MISSING_RULES) {
    if (rule.pattern.test(cleaned)) {
      return rule.canonical;
    }
  }
  return cleaned;
};

const normalizeKey = (value) =>
  cleanString(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const spansOverlap = (a, b) => {
  if (!a || !b) return false;
  if (typeof a.start !== 'number' || typeof b.start !== 'number') return false;
  return a.start < b.end && b.start < a.end;
};

const toTitleCasePhrase = (phrase) => {
  const cleaned = cleanString(phrase);
  if (!cleaned) return 'Unclear Expectation';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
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
  const seen = new Set();
  return rawSuggestions
    .map((item) => {
      if (typeof item === 'string') {
        const text = item.trim();
        if (!text) return null;
        return {
          id: '',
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
          id: '',
          title: title || description.slice(0, 80),
          description: title ? description : '',
          source: 'ai-suggestion',
          status: 'NOT_CONFIRMED',
          note: 'Optional suggestion — not confirmed by client.',
        };
      }
      return null;
    })
    .filter((item) => {
      if (!item) return false;
      const key = normalizeKey(item.title);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((item, idx) => ({ ...item, id: `sug-${idx + 1}` }));
};

const normalizeDeliverables = (rawDeliverables) => {
  if (!Array.isArray(rawDeliverables)) return [];
  const seen = new Set();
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
    .filter((item) => {
      if (!item) return false;
      const key = normalizeKey(item.title);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

/**
 * Validates and enforces the Assumption Firewall + deterministic consistency rules.
 *
 * Guarantees:
 * 1. Every confirmed requirement has an EXACT verified quote found inside `originalRequest`.
 * 2. Fabricated or empty quotes are strictly rejected from Confirmed and logged in `downgradedItems`.
 * 3. Every verified vague term referring to a client expectation is deterministically represented
 *    in `unclearRequirements` (never silently dropped).
 * 4. Missing requirements are canonicalized into consistent categories and deduplicated.
 * 5. Missing requirements never contradict confirmed requirements with identical titles.
 * 6. All arrays are deterministically ordered with stable sequential IDs.
 * 7. AI suggestions are strictly isolated in `optionalSuggestions` with status `NOT_CONFIRMED`.
 */
export const validateAndEnforceFirewall = (rawAnalysis, originalRequest) => {
  if (!rawAnalysis || typeof rawAnalysis !== 'object' || Array.isArray(rawAnalysis)) {
    throw new Error('AI response is not a valid JSON object.');
  }

  const downgradedItems = [];
  const promotedItems = [];
  const auditNotes = [];

  // 1. Validate & Deduplicate Confirmed Requirements
  const rawConfirmed = Array.isArray(rawAnalysis.confirmedRequirements)
    ? rawAnalysis.confirmedRequirements
    : [];

  const confirmedRequirements = [];
  const seenConfirmedTitles = new Set();
  const seenConfirmedSpans = new Set();

  rawConfirmed.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const title = cleanString(item.title);
    const description = cleanString(item.description);
    const rawEvidence = cleanString(item.evidence);
    const category = cleanString(item.category, 'Functional');

    if (!title) return;

    const span = findEvidenceSpan(originalRequest, rawEvidence);

    if (!span.verified) {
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

    const titleKey = normalizeKey(title);
    const spanKey = `${span.start}:${span.end}`;
    if (seenConfirmedTitles.has(titleKey) || seenConfirmedSpans.has(spanKey)) return;
    seenConfirmedTitles.add(titleKey);
    seenConfirmedSpans.add(spanKey);

    confirmedRequirements.push({
      id: '',
      title,
      description: description || `Explicitly stated in client request: "${span.exactText}"`,
      evidence: span.exactText,
      evidenceSpan: { start: span.start, end: span.end, matchType: span.matchType },
      evidenceVerified: true,
      category,
      status: 'CONFIRMED',
    });
  });

  // Sort Confirmed deterministically by appearance in the original request, then title
  confirmedRequirements.sort((a, b) => {
    const startDiff = (a.evidenceSpan?.start ?? Number.MAX_SAFE_INTEGER) -
      (b.evidenceSpan?.start ?? Number.MAX_SAFE_INTEGER);
    return startDiff !== 0 ? startDiff : a.title.localeCompare(b.title);
  });
  confirmedRequirements.forEach((item, idx) => {
    item.id = `req-c-${idx + 1}`;
  });

  // 2. Validate & Deduplicate Unclear Requirements
  const rawUnclear = Array.isArray(rawAnalysis.unclearRequirements)
    ? rawAnalysis.unclearRequirements
    : [];

  const unclearRequirements = [];
  const seenUnclearTitles = new Set();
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
    const titleKey = normalizeKey(title);
    if (seenUnclearTitles.has(titleKey)) return;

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

    seenUnclearTitles.add(titleKey);
    unclearRequirements.push({
      id: '',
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

  // 3. Validate & Deduplicate Vague Terms (must exist verbatim in originalRequest)
  const rawVagueTerms = Array.isArray(rawAnalysis.vagueTerms) ? rawAnalysis.vagueTerms : [];
  const vagueTerms = [];
  const seenVagueSpans = new Set();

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
    const spanKey = `${activeSpan.start}:${activeSpan.end}`;
    if (seenVagueSpans.has(spanKey)) return;
    seenVagueSpans.add(spanKey);

    vagueTerms.push({
      id: '',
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

  vagueTerms.sort((a, b) => a.evidenceSpan.start - b.evidenceSpan.start);
  vagueTerms.forEach((item, idx) => {
    item.id = `vague-${idx + 1}`;
  });

  // 4. DETERMINISTIC CONSISTENCY RULE:
  // Every verified vague expression referring to a client expectation MUST be represented
  // in Unclear Requirements so it never disappears between runs.
  vagueTerms.forEach((vt) => {
    const termNorm = normalizeKey(vt.term);
    const isCovered = unclearRequirements.some((u) => {
      if (u.evidenceSpan && spansOverlap(u.evidenceSpan, vt.evidenceSpan)) return true;
      const uEvidence = normalizeKey(u.evidence);
      const uTitle = normalizeKey(u.title);
      return (termNorm && uEvidence.includes(termNorm)) || (termNorm && uTitle.includes(termNorm));
    });

    if (!isCovered) {
      const promotedTitle = toTitleCasePhrase(vt.originalContext || vt.term);
      unclearRequirements.push({
        id: '',
        title: promotedTitle,
        description: `The client wrote "${vt.originalContext || vt.term}" without measurable criteria or specific expectations.`,
        evidence: vt.originalContext || vt.term,
        evidenceSpan: { ...vt.evidenceSpan },
        evidenceVerified: true,
        whyUnclear: vt.reason,
        status: 'UNCLEAR',
        promotedFromVagueTerm: true,
      });
      promotedItems.push({
        term: vt.term,
        evidence: vt.originalContext || vt.term,
        title: promotedTitle,
      });
    }
  });

  // Sort Unclear deterministically by appearance order in original request, then title
  unclearRequirements.sort((a, b) => {
    const aStart = a.evidenceSpan?.start ?? Number.MAX_SAFE_INTEGER;
    const bStart = b.evidenceSpan?.start ?? Number.MAX_SAFE_INTEGER;
    return aStart !== bStart ? aStart - bStart : a.title.localeCompare(b.title);
  });
  unclearRequirements.forEach((item, idx) => {
    item.id = `req-u-${idx + 1}`;
  });

  // 5. Validate, Canonicalize & Deduplicate Missing Requirements
  const rawMissing = Array.isArray(rawAnalysis.missingRequirements)
    ? rawAnalysis.missingRequirements
    : [];

  const missingRequirements = [];
  const seenMissingCanonical = new Set();

  rawMissing.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const rawTitle = cleanString(item.title);
    if (!rawTitle) return;

    const canonicalTitle = canonicalizeMissingTitle(rawTitle);
    const canonicalKey = normalizeKey(canonicalTitle);

    // Guard against duplicate categories / synonymous phrasing
    if (seenMissingCanonical.has(canonicalKey)) return;

    // Guard against Missing contradicting an exact Confirmed requirement
    if (seenConfirmedTitles.has(canonicalKey)) {
      auditNotes.push(
        `Removed missing requirement "${canonicalTitle}" because it matches an already confirmed requirement.`
      );
      return;
    }

    seenMissingCanonical.add(canonicalKey);
    missingRequirements.push({
      id: '',
      title: canonicalTitle,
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
    });
  });

  // Stable deterministic ordering for Missing Requirements
  missingRequirements.sort((a, b) => a.title.localeCompare(b.title));
  missingRequirements.forEach((item, idx) => {
    item.id = `req-m-${idx + 1}`;
  });

  // 6. Validate, Deduplicate & Sort Risks
  const rawRisks = Array.isArray(rawAnalysis.risks) ? rawAnalysis.risks : [];
  const seenRiskTitles = new Set();
  const risks = rawRisks
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const title = cleanString(item.title);
      if (!title) return null;
      const key = normalizeKey(title);
      if (seenRiskTitles.has(key)) return null;
      seenRiskTitles.add(key);
      return {
        id: '',
        title,
        description: cleanString(item.description),
        priority: normalizeRiskPriority(item.priority),
        relatedRequirement: canonicalizeMissingTitle(
          cleanString(item.relatedRequirement, 'General scope')
        ),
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
    .sort((a, b) => {
      const pDiff = (PRIORITY_RANK[a.priority] || 2) - (PRIORITY_RANK[b.priority] || 2);
      return pDiff !== 0 ? pDiff : a.title.localeCompare(b.title);
    })
    .map((item, idx) => ({ ...item, id: `risk-${idx + 1}` }));

  // 7. Validate, Deduplicate & Sort Clarification Questions
  const rawQuestions = Array.isArray(rawAnalysis.clarificationQuestions)
    ? rawAnalysis.clarificationQuestions
    : [];
  const seenQuestions = new Set();
  const clarificationQuestions = rawQuestions
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const question = cleanString(item.question);
      if (!question) return null;
      const dedupeKey = normalizeKey(question);
      if (seenQuestions.has(dedupeKey)) return null;
      seenQuestions.add(dedupeKey);
      return {
        id: '',
        question,
        reason: cleanString(item.reason, 'Clarifies an unresolved project decision.'),
        priority: normalizeQuestionPriority(item.priority),
        relatedRequirement: canonicalizeMissingTitle(
          cleanString(item.relatedRequirement, 'Project scope')
        ),
        answered: Boolean(item.answered),
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const pDiff = (PRIORITY_RANK[a.priority] || 2) - (PRIORITY_RANK[b.priority] || 2);
      if (pDiff !== 0) return pDiff;
      const relDiff = a.relatedRequirement.localeCompare(b.relatedRequirement);
      return relDiff !== 0 ? relDiff : a.question.localeCompare(b.question);
    })
    .map((item, idx) => ({ ...item, id: `q-${idx + 1}` }));

  // 8. Optional Suggestions (strictly isolated) + any downgraded confirmed items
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

  // 9. Deliverables (default checklist if AI returned empty)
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

  // 10. Build Firewall & Consistency Audit Report
  const movedCount = downgradedItems.filter(
    (d) => d.action === 'MOVED_TO_OPTIONAL_SUGGESTIONS'
  ).length;
  if (movedCount > 0) {
    auditNotes.unshift(
      `${movedCount} item(s) lacked exact supporting quotes in the original request and were moved out of Confirmed Requirements.`
    );
  }
  if (promotedItems.length > 0) {
    auditNotes.push(
      `Promoted ${promotedItems.length} vague expression(s) into Unclear Requirements for deterministic consistency.`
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
    promotedFromVagueTerms: promotedItems.length,
    missingIdentified: missingRequirements.length,
    suggestionsIsolated: optionalSuggestions.length,
    downgradedItems,
    promotedItems,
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
