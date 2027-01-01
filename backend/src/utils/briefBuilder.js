import { cleanString, cleanStringArray, findEvidenceSpan } from './textUtils.js';

/**
 * Builds a structured, editable project brief strictly honoring the Assumption Firewall.
 * Only verified confirmed requirements appear as established requirements.
 * Every unclear and missing item is marked "To be confirmed with client."
 */
export const buildStructuredBrief = ({
  projectName,
  category,
  clientRequest,
  analysis,
  updates = null,
}) => {
  const safeName = cleanString(updates?.projectTitle || projectName, 'Untitled Project Brief');
  const safeCategory = cleanString(category, 'Other');

  const confirmed = Array.isArray(analysis?.confirmedRequirements)
    ? analysis.confirmedRequirements.filter((item) => item.evidenceVerified !== false)
    : [];

  const unclear = Array.isArray(analysis?.unclearRequirements)
    ? analysis.unclearRequirements
    : [];

  const missing = Array.isArray(analysis?.missingRequirements)
    ? analysis.missingRequirements
    : [];

  const risks = Array.isArray(analysis?.risks) ? analysis.risks : [];
  const questions = Array.isArray(analysis?.clarificationQuestions)
    ? analysis.clarificationQuestions
    : [];

  const deliverablesChecklist = Array.isArray(updates?.deliverablesChecklist)
    ? updates.deliverablesChecklist
    : Array.isArray(analysis?.deliverables)
    ? analysis.deliverables.map((d, i) => ({
        id: d.id || `del-${i + 1}`,
        title: typeof d === 'string' ? d : cleanString(d.title),
        completed: Boolean(d?.completed),
        status: cleanString(d?.status, 'To be confirmed'),
      }))
    : [];

  const defaultPendingDecisions = [
    ...unclear.map((u) => `${u.title} — To be confirmed with client.`),
    ...missing.map((m) => `${m.title} — To be confirmed with client.`),
  ];

  const verifiedConfirmedUpdates = Array.isArray(updates?.confirmedRequirements)
    ? updates.confirmedRequirements
        .map((c, idx) => {
          if (!c || typeof c !== 'object') return null;
          const title = cleanString(c.title);
          if (!title) return null;
          const rawEvidence = cleanString(c.evidence);
          if (clientRequest) {
            const span = findEvidenceSpan(clientRequest, rawEvidence);
            if (!span.verified) return null; // Block unverified edits from Confirmed
            return {
              id: cleanString(c.id, `req-c-${idx + 1}`),
              title,
              description: cleanString(c.description),
              evidence: span.exactText,
              category: cleanString(c.category, 'Functional'),
              status: 'CONFIRMED',
            };
          }
          return {
            id: cleanString(c.id, `req-c-${idx + 1}`),
            title,
            description: cleanString(c.description),
            evidence: rawEvidence,
            category: cleanString(c.category, 'Functional'),
            status: 'CONFIRMED',
          };
        })
        .filter(Boolean)
    : null;

  const brief = {
    projectTitle: safeName,
    category: safeCategory,
    generatedAt: new Date().toISOString(),
    projectOverview: cleanString(updates?.projectOverview || analysis?.projectOverview),
    projectObjectives: Array.isArray(updates?.projectObjectives)
      ? cleanStringArray(updates.projectObjectives)
      : cleanStringArray(analysis?.projectObjectives),
    confirmedRequirements: verifiedConfirmedUpdates !== null
      ? verifiedConfirmedUpdates
      : confirmed.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          evidence: c.evidence,
          category: c.category || 'Functional',
          status: 'CONFIRMED',
        })),
    unclearRequirements: unclear.map((u) => ({
      id: u.id,
      title: u.title,
      whyUnclear: u.whyUnclear,
      evidence: u.evidence || '',
      status: 'To be confirmed with client.',
    })),
    missingInformation: missing.map((m) => ({
      id: m.id,
      title: m.title,
      whyItMatters: m.whyItMatters,
      status: 'To be confirmed with client.',
    })),
    scopeRisks: risks.map((r) => ({
      id: r.id,
      title: r.title,
      priority: r.priority,
      impact: r.impact,
    })),
    expectedDeliverables: deliverablesChecklist.map((d) => ({
      id: d.id,
      title: d.title,
      status: d.completed ? 'Completed' : 'To be confirmed with client.',
    })),
    deliverablesChecklist,
    clientClarificationQuestions: questions.map((q) => ({
      id: q.id,
      question: q.question,
      priority: q.priority,
      answered: Boolean(q.answered),
    })),
    pendingDecisions: Array.isArray(updates?.pendingDecisions)
      ? cleanStringArray(updates.pendingDecisions)
      : defaultPendingDecisions,
    optionalSuggestionsNote:
      'Optional AI suggestions are kept separate and are NOT included as approved requirements.',
    originalClientRequest: cleanString(clientRequest),
  };

  return {
    brief,
    markdown: formatBriefAsMarkdown(brief),
  };
};

export const formatBriefAsMarkdown = (brief) => {
  const lines = [];
  lines.push(`# ${brief.projectTitle}`);
  lines.push(`**Category:** ${brief.category}`);
  lines.push(`**Status:** Draft — Pending Client Confirmation`);
  lines.push('');

  lines.push('## 1. Project Overview');
  lines.push(brief.projectOverview || 'To be confirmed with client.');
  lines.push('');

  lines.push('## 2. Project Objectives');
  if (brief.projectObjectives?.length) {
    brief.projectObjectives.forEach((obj) => lines.push(`- ${obj}`));
  } else {
    lines.push('- To be confirmed with client.');
  }
  lines.push('');

  lines.push('## 3. Confirmed Requirements');
  lines.push('_Only items directly supported by the original client request._');
  if (brief.confirmedRequirements?.length) {
    brief.confirmedRequirements.forEach((req, idx) => {
      lines.push(`${idx + 1}. **${req.title}** (${req.category || 'Functional'}) — ${req.description}`);
      if (req.evidence) {
        lines.push(`   - _Evidence:_ "${req.evidence}"`);
      }
    });
  } else {
    lines.push('- No requirements could be verified directly from the client request.');
  }
  lines.push('');

  lines.push('## 4. Unclear Requirements');
  if (brief.unclearRequirements?.length) {
    brief.unclearRequirements.forEach((req, idx) => {
      lines.push(`${idx + 1}. **${req.title}** — To be confirmed with client.`);
      lines.push(`   - _Reason:_ ${req.whyUnclear}`);
    });
  } else {
    lines.push('- None identified.');
  }
  lines.push('');

  lines.push('## 5. Missing Information');
  if (brief.missingInformation?.length) {
    brief.missingInformation.forEach((item, idx) => {
      lines.push(`${idx + 1}. **${item.title}** — To be confirmed with client.`);
      lines.push(`   - _Why it matters:_ ${item.whyItMatters}`);
    });
  } else {
    lines.push('- None identified.');
  }
  lines.push('');

  lines.push('## 6. Scope Risks');
  if (brief.scopeRisks?.length) {
    brief.scopeRisks.forEach((risk) => {
      lines.push(`- **[${risk.priority.toUpperCase()}] ${risk.title}:** ${risk.impact}`);
    });
  } else {
    lines.push('- None identified.');
  }
  lines.push('');

  lines.push('## 7. Expected Deliverables & Checklist');
  if (brief.deliverablesChecklist?.length) {
    brief.deliverablesChecklist.forEach((item) => {
      const box = item.completed ? '[x]' : '[ ]';
      lines.push(`- ${box} ${item.title}`);
    });
  } else {
    lines.push('- [ ] Finalise project scope with client');
  }
  lines.push('');

  lines.push('## 8. Client Clarification Questions');
  if (brief.clientClarificationQuestions?.length) {
    brief.clientClarificationQuestions.forEach((q, idx) => {
      const status = q.answered ? ' (Answered)' : '';
      lines.push(`${idx + 1}. **[${q.priority}]** ${q.question}${status}`);
    });
  } else {
    lines.push('- None.');
  }
  lines.push('');

  lines.push('## 9. Pending Decisions');
  if (brief.pendingDecisions?.length) {
    brief.pendingDecisions.forEach((d) => lines.push(`- ${d}`));
  } else {
    lines.push('- No pending decisions listed.');
  }
  lines.push('');
  lines.push('---');
  lines.push('_Generated by BriefReady (Assumption Firewall Active). Unconfirmed items require client approval._');

  return lines.join('\n');
};
