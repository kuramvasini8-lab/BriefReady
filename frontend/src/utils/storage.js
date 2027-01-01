/**
 * Unified localStorage persistence for BriefReady.
 *
 * Single source of truth (`briefready_workspace_v2`) storing projects and their
 * immutable version snapshots, approval workflow history, and scope change reviews.
 * Seamlessly migrates any legacy `briefready_active_session_v1` entry on first load.
 *
 * Data shape is intentionally normalized so migrating to a backend database later is direct.
 */

const LEGACY_STORAGE_KEY = 'briefready_active_session_v1';
const WORKSPACE_STORAGE_KEY = 'briefready_workspace_v2';

export const createUniqueId = (prefix = 'id') => {
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${suffix}`;
};

export const createDefaultApproval = (status = 'Draft', actor = 'System', note = 'Initial draft created.') => ({
  status,
  approvedBy: '',
  approvedAt: null,
  notes: '',
  history: [
    {
      id: createUniqueId('apr'),
      status,
      actor,
      note,
      timestamp: new Date().toISOString(),
    },
  ],
});

export const createVersionFromSession = (session, versionNumber = 1, label = 'Initial analysis') => {
  const now = new Date().toISOString();
  return {
    versionId: createUniqueId('ver'),
    versionNumber,
    label,
    createdAt: session.analyzedAt || now,
    updatedAt: now,
    approval: session.approval || createDefaultApproval('Draft', 'System', label),
    originalRequest: session.originalRequest || '',
    modelUsed: session.modelUsed || '',
    changesSummary: session.changesSummary || null,
    analysis: session.analysis,
    projectBrief: session.projectBrief,
    projectBriefMarkdown: session.projectBriefMarkdown || '',
    scopeChangeReports: Array.isArray(session.scopeChangeReports)
      ? session.scopeChangeReports
      : [],
  };
};

export const buildEmptyWorkspace = () => ({
  schemaVersion: 2,
  activeProjectId: null,
  activeVersionId: null,
  projects: [],
});

const migrateLegacySession = (legacy) => {
  if (!legacy || typeof legacy !== 'object' || !legacy.analysis) {
    return buildEmptyWorkspace();
  }
  const now = legacy.analyzedAt || new Date().toISOString();
  const projectId = createUniqueId('proj');
  const version = createVersionFromSession(legacy, 1, 'Initial analysis');

  return {
    schemaVersion: 2,
    activeProjectId: projectId,
    activeVersionId: version.versionId,
    projects: [
      {
        id: projectId,
        projectName: legacy.projectName || 'Untitled Project Brief',
        category: legacy.category || 'Other',
        createdAt: now,
        updatedAt: now,
        currentVersionId: version.versionId,
        versions: [version],
      },
    ],
  };
};

export const loadWorkspace = () => {
  try {
    const rawV2 = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray(parsed.projects) &&
        parsed.projects.length > 0
      ) {
        return parsed;
      }
    }

    // One-time seamless migration from legacy single-session storage
    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy);
      const migrated = migrateLegacySession(legacy);
      if (migrated.projects.length > 0) {
        saveWorkspace(migrated);
      }
      return migrated;
    }

    return buildEmptyWorkspace();
  } catch {
    return buildEmptyWorkspace();
  }
};

export const saveWorkspace = (workspace) => {
  try {
    if (!workspace) {
      localStorage.removeItem(WORKSPACE_STORAGE_KEY);
      return;
    }
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // Gracefully handle quota or private mode restrictions
  }
};

export const clearWorkspace = () => {
  try {
    localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore
  }
};

// Backwards-compatible helpers for legacy imports/tests
export const loadSession = () => {
  const ws = loadWorkspace();
  const project = ws.projects.find((p) => p.id === ws.activeProjectId) || ws.projects[0];
  if (!project) return null;
  const version =
    project.versions.find((v) => v.versionId === ws.activeVersionId) ||
    project.versions[project.versions.length - 1];
  if (!version) return null;
  return {
    id: version.versionId,
    projectId: project.id,
    versionId: version.versionId,
    versionNumber: version.versionNumber,
    projectName: project.projectName,
    category: project.category,
    originalRequest: version.originalRequest,
    analyzedAt: version.createdAt,
    updatedAt: version.updatedAt,
    modelUsed: version.modelUsed,
    changesSummary: version.changesSummary,
    approval: version.approval,
    analysis: version.analysis,
    projectBrief: version.projectBrief,
    projectBriefMarkdown: version.projectBriefMarkdown,
    scopeChangeReports: version.scopeChangeReports || [],
  };
};

export const saveSession = (session) => {
  if (!session) {
    clearWorkspace();
    return;
  }
  const migrated = migrateLegacySession(session);
  saveWorkspace(migrated);
};

export const clearSession = clearWorkspace;
