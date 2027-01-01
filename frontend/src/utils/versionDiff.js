/**
 * Pure deterministic version comparison utility for BriefReady.
 * Compares any two saved project versions across requirements, risks,
 * clarification questions, brief objectives, deliverables, and pending decisions.
 */

const normalizeKey = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const PRIORITY_RANK = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 3,
  important: 2,
  additional: 1,
};

const diffObjectLists = (oldList = [], newList = [], getKey, compareFields) => {
  const oldMap = new Map();
  const newMap = new Map();

  oldList.forEach((item) => {
    const key = normalizeKey(getKey(item));
    if (key) oldMap.set(key, item);
  });

  newList.forEach((item) => {
    const key = normalizeKey(getKey(item));
    if (key) newMap.set(key, item);
  });

  const added = [];
  const removed = [];
  const modified = [];

  newMap.forEach((newItem, key) => {
    if (!oldMap.has(key)) {
      added.push(newItem);
      return;
    }
    const oldItem = oldMap.get(key);
    const changes = compareFields(oldItem, newItem);
    if (changes.length > 0) {
      modified.push({ before: oldItem, after: newItem, changes });
    }
  });

  oldMap.forEach((oldItem, key) => {
    if (!newMap.has(key)) {
      removed.push(oldItem);
    }
  });

  return { added, removed, modified };
};

const diffStringLists = (oldList = [], newList = []) => {
  const oldMap = new Map(oldList.map((s) => [normalizeKey(s), String(s)]));
  const newMap = new Map(newList.map((s) => [normalizeKey(s), String(s)]));
  const added = [];
  const removed = [];

  newMap.forEach((val, key) => {
    if (key && !oldMap.has(key)) added.push(val);
  });
  oldMap.forEach((val, key) => {
    if (key && !newMap.has(key)) removed.push(val);
  });

  return { added, removed };
};

export const compareVersions = (olderVersion, newerVersion) => {
  if (!olderVersion || !newerVersion) return null;

  const oldA = olderVersion.analysis || {};
  const newA = newerVersion.analysis || {};
  const oldB = olderVersion.projectBrief || {};
  const newB = newerVersion.projectBrief || {};

  // 1. Confirmed Requirements
  const confirmed = diffObjectLists(
    oldA.confirmedRequirements || [],
    newA.confirmedRequirements || [],
    (r) => r.title,
    (a, b) => {
      const diffs = [];
      if ((a.description || '').trim() !== (b.description || '').trim()) diffs.push('description');
      if ((a.evidence || '').trim() !== (b.evidence || '').trim()) diffs.push('evidence');
      if ((a.category || '').trim() !== (b.category || '').trim()) diffs.push('category');
      return diffs;
    }
  );

  // 2. Unclear Requirements
  const unclear = diffObjectLists(
    oldA.unclearRequirements || [],
    newA.unclearRequirements || [],
    (r) => r.title,
    (a, b) => {
      const diffs = [];
      if ((a.whyUnclear || '').trim() !== (b.whyUnclear || '').trim()) diffs.push('reason');
      if ((a.evidence || '').trim() !== (b.evidence || '').trim()) diffs.push('evidence');
      return diffs;
    }
  );

  // 3. Missing Requirements
  const missing = diffObjectLists(
    oldA.missingRequirements || [],
    newA.missingRequirements || [],
    (r) => r.title,
    (a, b) => {
      const diffs = [];
      if ((a.whyItMatters || '').trim() !== (b.whyItMatters || '').trim()) diffs.push('whyItMatters');
      return diffs;
    }
  );

  // 4. Risk Changes (added, resolved, priority increased, priority reduced)
  const riskBase = diffObjectLists(
    oldA.risks || [],
    newA.risks || [],
    (r) => r.title,
    (a, b) => {
      const diffs = [];
      if ((a.priority || '').toLowerCase() !== (b.priority || '').toLowerCase()) diffs.push('priority');
      if ((a.impact || '').trim() !== (b.impact || '').trim()) diffs.push('impact');
      return diffs;
    }
  );

  const risks = {
    added: riskBase.added,
    resolved: riskBase.removed,
    increasedPriority: riskBase.modified.filter(
      (m) =>
        (PRIORITY_RANK[(m.after.priority || '').toLowerCase()] || 2) >
        (PRIORITY_RANK[(m.before.priority || '').toLowerCase()] || 2)
    ),
    reducedPriority: riskBase.modified.filter(
      (m) =>
        (PRIORITY_RANK[(m.after.priority || '').toLowerCase()] || 2) <
        (PRIORITY_RANK[(m.before.priority || '').toLowerCase()] || 2)
    ),
    otherModified: riskBase.modified.filter(
      (m) =>
        (PRIORITY_RANK[(m.after.priority || '').toLowerCase()] || 2) ===
        (PRIORITY_RANK[(m.before.priority || '').toLowerCase()] || 2)
    ),
  };

  // 5. Clarification Question Changes
  const questions = diffObjectLists(
    oldA.clarificationQuestions || [],
    newA.clarificationQuestions || [],
    (q) => q.question,
    (a, b) => {
      const diffs = [];
      if ((a.priority || '').toLowerCase() !== (b.priority || '').toLowerCase()) diffs.push('priority');
      if (Boolean(a.answered) !== Boolean(b.answered)) diffs.push('answered');
      if ((a.reason || '').trim() !== (b.reason || '').trim()) diffs.push('reason');
      return diffs;
    }
  );

  // 6. Brief Changes (overview, objectives, deliverables, pending decisions, approval status)
  const deliverables = diffObjectLists(
    oldB.deliverablesChecklist || oldA.deliverables || [],
    newB.deliverablesChecklist || newA.deliverables || [],
    (d) => (typeof d === 'string' ? d : d.title),
    (a, b) => {
      const diffs = [];
      if (Boolean(a?.completed) !== Boolean(b?.completed)) diffs.push('completed');
      return diffs;
    }
  );

  const objectives = diffStringLists(
    oldB.projectObjectives || oldA.projectObjectives || [],
    newB.projectObjectives || newA.projectObjectives || []
  );

  const pendingDecisions = diffStringLists(
    oldB.pendingDecisions || [],
    newB.pendingDecisions || []
  );

  const overviewChanged =
    (oldB.projectOverview || oldA.projectOverview || '').trim() !==
    (newB.projectOverview || newA.projectOverview || '').trim();

  const approvalChanged =
    (olderVersion.approval?.status || 'Draft') !==
    (newerVersion.approval?.status || 'Draft');

  const totalChanges =
    confirmed.added.length +
    confirmed.removed.length +
    confirmed.modified.length +
    unclear.added.length +
    unclear.removed.length +
    missing.added.length +
    missing.removed.length +
    risks.added.length +
    risks.resolved.length +
    risks.increasedPriority.length +
    risks.reducedPriority.length +
    questions.added.length +
    questions.removed.length +
    questions.modified.length +
    deliverables.added.length +
    deliverables.removed.length +
    deliverables.modified.length +
    objectives.added.length +
    objectives.removed.length +
    pendingDecisions.added.length +
    pendingDecisions.removed.length +
    (overviewChanged ? 1 : 0) +
    (approvalChanged ? 1 : 0);

  return {
    olderMeta: {
      versionId: olderVersion.versionId,
      versionNumber: olderVersion.versionNumber,
      label: olderVersion.label,
      status: olderVersion.approval?.status || 'Draft',
    },
    newerMeta: {
      versionId: newerVersion.versionId,
      versionNumber: newerVersion.versionNumber,
      label: newerVersion.label,
      status: newerVersion.approval?.status || 'Draft',
    },
    totalChanges,
    confirmed,
    unclear,
    missing,
    risks,
    questions,
    brief: {
      overviewChanged,
      oldOverview: oldB.projectOverview || oldA.projectOverview || '',
      newOverview: newB.projectOverview || newA.projectOverview || '',
      approvalChanged,
      oldApprovalStatus: olderVersion.approval?.status || 'Draft',
      newApprovalStatus: newerVersion.approval?.status || 'Draft',
      objectives,
      deliverables,
      pendingDecisions,
    },
  };
};
