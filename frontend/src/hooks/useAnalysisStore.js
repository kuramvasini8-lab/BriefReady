import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildEmptyWorkspace,
  clearWorkspace,
  createDefaultApproval,
  createUniqueId,
  createVersionFromSession,
  loadWorkspace,
  saveWorkspace,
} from '../utils/storage';
import { computeBriefMarkdown } from '../utils/formatters';

const deriveActiveContext = (workspace) => {
  if (!workspace?.projects?.length) {
    return { activeProject: null, activeVersion: null, session: null };
  }
  const activeProject =
    workspace.projects.find((p) => p.id === workspace.activeProjectId) ||
    workspace.projects[0];
  const activeVersion =
    activeProject.versions.find((v) => v.versionId === workspace.activeVersionId) ||
    activeProject.versions[activeProject.versions.length - 1] ||
    null;

  if (!activeVersion) {
    return { activeProject, activeVersion: null, session: null };
  }

  const session = {
    id: activeVersion.versionId,
    projectId: activeProject.id,
    versionId: activeVersion.versionId,
    versionNumber: activeVersion.versionNumber,
    versionLabel: activeVersion.label,
    projectName: activeProject.projectName,
    category: activeProject.category,
    projectCreatedAt: activeProject.createdAt,
    originalRequest: activeVersion.originalRequest,
    analyzedAt: activeVersion.createdAt,
    updatedAt: activeVersion.updatedAt,
    modelUsed: activeVersion.modelUsed,
    changesSummary: activeVersion.changesSummary,
    approval: activeVersion.approval || createDefaultApproval('Draft'),
    analysis: activeVersion.analysis,
    projectBrief: activeVersion.projectBrief,
    projectBriefMarkdown: activeVersion.projectBriefMarkdown,
    scopeChangeReports: activeVersion.scopeChangeReports || [],
  };

  return { activeProject, activeVersion, session };
};

const mutateActiveVersion = (workspace, updater) => {
  if (!workspace?.projects?.length) return workspace;
  const targetProject =
    workspace.projects.find((p) => p.id === workspace.activeProjectId) ||
    workspace.projects[0];
  if (!targetProject) return workspace;

  const targetVersionId =
    workspace.activeVersionId ||
    targetProject.versions[targetProject.versions.length - 1]?.versionId;
  const now = new Date().toISOString();

  const nextProjects = workspace.projects.map((project) => {
    if (project.id !== targetProject.id) return project;
    const nextVersions = project.versions.map((ver) => {
      if (ver.versionId !== targetVersionId) return ver;
      const updated = updater(ver, project);
      return { ...updated, updatedAt: now };
    });
    const nextProjectName =
      nextVersions.find((v) => v.versionId === targetVersionId)?.projectBrief
        ?.projectTitle || project.projectName;
    return {
      ...project,
      projectName: nextProjectName,
      updatedAt: now,
      versions: nextVersions,
    };
  });

  return { ...workspace, projects: nextProjects };
};

export const useAnalysisStore = () => {
  const [workspace, setWorkspace] = useState(() => loadWorkspace());
  const [draftInput, setDraftInput] = useState({
    projectName: '',
    category: 'E-commerce',
    clientRequest: '',
  });

  useEffect(() => {
    saveWorkspace(workspace);
  }, [workspace]);

  const { activeProject, activeVersion, session } = useMemo(
    () => deriveActiveContext(workspace),
    [workspace]
  );

  /**
   * Starts a brand new project (from /analyze).
   */
  const setAnalysisSession = useCallback((nextSession, options = {}) => {
    if (!nextSession) {
      setWorkspace(buildEmptyWorkspace());
      clearWorkspace();
      return;
    }

    const { asNewVersion = false, label = '' } = options;

    setWorkspace((prev) => {
      const now = new Date().toISOString();

      if (asNewVersion && prev.activeProjectId) {
        const project = prev.projects.find((p) => p.id === prev.activeProjectId);
        if (project) {
          const maxNum = project.versions.reduce(
            (m, v) => Math.max(m, v.versionNumber || 0),
            0
          );
          const version = createVersionFromSession(
            nextSession,
            maxNum + 1,
            label || 'Updated client requirements'
          );
          const nextProjects = prev.projects.map((p) =>
            p.id === project.id
              ? {
                  ...p,
                  projectName: nextSession.projectName || p.projectName,
                  category: nextSession.category || p.category,
                  updatedAt: now,
                  currentVersionId: version.versionId,
                  versions: [...p.versions, version],
                }
              : p
          );
          return {
            ...prev,
            activeVersionId: version.versionId,
            projects: nextProjects,
          };
        }
      }

      // Create a new project entry with Version 1
      const projectId = createUniqueId('proj');
      const version = createVersionFromSession(
        nextSession,
        1,
        label || 'Initial analysis'
      );
      const newProject = {
        id: projectId,
        projectName: nextSession.projectName || 'Untitled Project Brief',
        category: nextSession.category || 'Other',
        createdAt: nextSession.analyzedAt || now,
        updatedAt: now,
        currentVersionId: version.versionId,
        versions: [version],
      };

      return {
        ...prev,
        activeProjectId: projectId,
        activeVersionId: version.versionId,
        projects: [newProject, ...prev.projects],
      };
    });
  }, []);

  /**
   * Saves a new immutable version snapshot of the current active project.
   */
  const saveNewVersion = useCallback((label = 'Revised project brief', status = 'Draft') => {
    let createdVersion = null;
    setWorkspace((prev) => {
      const project =
        prev.projects.find((p) => p.id === prev.activeProjectId) || prev.projects[0];
      if (!project) return prev;
      const sourceVersion =
        project.versions.find((v) => v.versionId === prev.activeVersionId) ||
        project.versions[project.versions.length - 1];
      if (!sourceVersion) return prev;

      const maxNum = project.versions.reduce(
        (m, v) => Math.max(m, v.versionNumber || 0),
        0
      );
      const cloned = JSON.parse(JSON.stringify(sourceVersion));
      const now = new Date().toISOString();
      createdVersion = {
        ...cloned,
        versionId: createUniqueId('ver'),
        versionNumber: maxNum + 1,
        label: label.trim() || `Version ${maxNum + 1}`,
        createdAt: now,
        updatedAt: now,
        approval: createDefaultApproval(
          status,
          'Project Owner',
          `Created Version ${maxNum + 1}: ${label.trim() || 'Snapshot saved.'}`
        ),
      };

      const nextProjects = prev.projects.map((p) =>
        p.id === project.id
          ? {
              ...p,
              updatedAt: now,
              currentVersionId: createdVersion.versionId,
              versions: [...p.versions, createdVersion],
            }
          : p
      );

      return {
        ...prev,
        activeVersionId: createdVersion.versionId,
        projects: nextProjects,
      };
    });
    return createdVersion;
  }, []);

  const selectProjectVersion = useCallback((projectId, versionId) => {
    setWorkspace((prev) => {
      const project = prev.projects.find((p) => p.id === projectId);
      if (!project) return prev;
      const targetVersion =
        project.versions.find((v) => v.versionId === versionId) ||
        project.versions[project.versions.length - 1];
      if (!targetVersion) return prev;
      return {
        ...prev,
        activeProjectId: project.id,
        activeVersionId: targetVersion.versionId,
      };
    });
  }, []);

  /**
   * Prevents accidental deletion of Approved versions.
   */
  const deleteVersion = useCallback((projectId, versionId) => {
    let blockedReason = null;
    setWorkspace((prev) => {
      const project = prev.projects.find((p) => p.id === projectId);
      if (!project) return prev;
      const target = project.versions.find((v) => v.versionId === versionId);
      if (!target) return prev;
      if (target.approval?.status === 'Approved') {
        blockedReason = 'Approved versions are locked and cannot be deleted.';
        return prev;
      }

      const remaining = project.versions.filter((v) => v.versionId !== versionId);
      if (remaining.length === 0) {
        const nextProjects = prev.projects.filter((p) => p.id !== projectId);
        const nextActiveProj = nextProjects[0] || null;
        return {
          ...prev,
          projects: nextProjects,
          activeProjectId: nextActiveProj?.id || null,
          activeVersionId:
            nextActiveProj?.versions[nextActiveProj.versions.length - 1]?.versionId ||
            null,
        };
      }

      const nextCurrentId =
        project.currentVersionId === versionId
          ? remaining[remaining.length - 1].versionId
          : project.currentVersionId;
      const nextProjects = prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              currentVersionId: nextCurrentId,
              updatedAt: new Date().toISOString(),
              versions: remaining,
            }
          : p
      );

      const nextActiveVer =
        prev.activeVersionId === versionId
          ? remaining[remaining.length - 1].versionId
          : prev.activeVersionId;

      return {
        ...prev,
        projects: nextProjects,
        activeVersionId: nextActiveVer,
      };
    });

    return { ok: !blockedReason, error: blockedReason };
  }, []);

  const updateQuestions = useCallback((nextQuestions) => {
    setWorkspace((prev) =>
      mutateActiveVersion(prev, (ver) => {
        const nextBrief = ver.projectBrief
          ? {
              ...ver.projectBrief,
              clientClarificationQuestions: nextQuestions.map((q) => ({
                id: q.id,
                question: q.question,
                priority: q.priority,
                answered: Boolean(q.answered),
              })),
            }
          : ver.projectBrief;
        return {
          ...ver,
          analysis: { ...ver.analysis, clarificationQuestions: nextQuestions },
          projectBrief: nextBrief,
          projectBriefMarkdown: nextBrief
            ? computeBriefMarkdown(nextBrief)
            : ver.projectBriefMarkdown,
        };
      })
    );
  }, []);

  const updateDeliverables = useCallback((nextDeliverables) => {
    setWorkspace((prev) =>
      mutateActiveVersion(prev, (ver) => {
        const safeNext = Array.isArray(nextDeliverables) ? nextDeliverables : [];
        const nextBrief = ver.projectBrief
          ? {
              ...ver.projectBrief,
              deliverablesChecklist: safeNext,
              expectedDeliverables: safeNext.map((d) => ({
                id: d.id,
                title: d.title,
                status: d.completed ? 'Completed' : 'To be confirmed with client.',
              })),
            }
          : ver.projectBrief;
        return {
          ...ver,
          analysis: { ...ver.analysis, deliverables: safeNext },
          projectBrief: nextBrief,
          projectBriefMarkdown: nextBrief
            ? computeBriefMarkdown(nextBrief)
            : ver.projectBriefMarkdown,
        };
      })
    );
  }, []);

  const updateBrief = useCallback((nextBrief, nextMarkdown = null) => {
    setWorkspace((prev) =>
      mutateActiveVersion(prev, (ver) => ({
        ...ver,
        projectBrief: nextBrief,
        projectBriefMarkdown: nextMarkdown ?? computeBriefMarkdown(nextBrief),
        analysis: {
          ...ver.analysis,
          deliverables: nextBrief.deliverablesChecklist || ver.analysis.deliverables,
        },
      }))
    );
  }, []);

  /**
   * Updates approval workflow status with timestamped audit history.
   */
  const updateApproval = useCallback(({ status, actor = 'Project Owner', note = '' }) => {
    setWorkspace((prev) =>
      mutateActiveVersion(prev, (ver) => {
        const now = new Date().toISOString();
        const currentApproval = ver.approval || createDefaultApproval('Draft');
        const historyEntry = {
          id: createUniqueId('apr'),
          status,
          actor: actor.trim() || 'Project Owner',
          note: note.trim() || `Status changed to ${status}.`,
          timestamp: now,
        };
        return {
          ...ver,
          approval: {
            status,
            approvedBy: status === 'Approved' ? actor.trim() || 'Client' : currentApproval.approvedBy,
            approvedAt: status === 'Approved' ? now : currentApproval.approvedAt,
            notes: note.trim(),
            history: [historyEntry, ...(currentApproval.history || [])],
          },
        };
      })
    );
  }, []);

  /**
   * Saves a Scope Change Detector run onto the active version.
   */
  const recordScopeChangeReport = useCallback((report) => {
    setWorkspace((prev) =>
      mutateActiveVersion(prev, (ver) => ({
        ...ver,
        scopeChangeReports: [report, ...(ver.scopeChangeReports || [])],
      }))
    );
  }, []);

  const updateScopeChangeDecision = useCallback((reportId, changeId, decision) => {
    setWorkspace((prev) =>
      mutateActiveVersion(prev, (ver) => ({
        ...ver,
        scopeChangeReports: (ver.scopeChangeReports || []).map((rep) => {
          if (rep.id !== reportId) return rep;
          return {
            ...rep,
            changes: (rep.changes || []).map((ch) =>
              ch.id === changeId ? { ...ch, decision } : ch
            ),
          };
        }),
      }))
    );
  }, []);

  /**
   * Applies accepted scope changes into a BRAND NEW Draft version
   * so the existing/approved version remains completely untouched.
   */
  const applyAcceptedScopeChanges = useCallback((reportId) => {
    let createdVersion = null;
    setWorkspace((prev) => {
      const project =
        prev.projects.find((p) => p.id === prev.activeProjectId) || prev.projects[0];
      if (!project) return prev;
      const sourceVersion =
        project.versions.find((v) => v.versionId === prev.activeVersionId) ||
        project.versions[project.versions.length - 1];
      if (!sourceVersion) return prev;

      const report = (sourceVersion.scopeChangeReports || []).find((r) => r.id === reportId);
      if (!report) return prev;
      const accepted = (report.changes || []).filter((c) => c.decision === 'Accepted');
      if (!accepted.length) return prev;

      const cloned = JSON.parse(JSON.stringify(sourceVersion));
      const nextConfirmed = [...(cloned.analysis?.confirmedRequirements || [])];
      const nextDeliverables = [...(cloned.analysis?.deliverables || [])];
      const nextPending = [...(cloned.projectBrief?.pendingDecisions || [])];

      accepted.forEach((ch) => {
        if (ch.changeType === 'Removed requirement') {
          const idx = nextConfirmed.findIndex((r) =>
            r.title.toLowerCase().includes(ch.requirementTitle.toLowerCase())
          );
          if (idx !== -1) nextConfirmed.splice(idx, 1);
          nextPending.push(`Confirm removal of "${ch.requirementTitle}" with client.`);
          return;
        }
        if (ch.changeType === 'Additional deliverable') {
          nextDeliverables.push({
            id: createUniqueId('del'),
            title: ch.requirementTitle,
            completed: false,
            status: 'To be confirmed',
          });
          return;
        }
        // New, Modified, Timeline, Budget, Technical, Contradiction
        nextConfirmed.push({
          id: createUniqueId('req-c'),
          title: ch.requirementTitle,
          description: ch.updatedRequirement || ch.impactDescription,
          evidence: ch.exactEvidence,
          evidenceVerified: Boolean(ch.evidenceVerified),
          category: ch.changeType,
          status: 'CONFIRMED',
        });
        nextPending.push(
          `Accepted scope change (${ch.changeType}): ${ch.requirementTitle} — pending final client sign-off.`
        );
      });

      const now = new Date().toISOString();
      const maxNum = project.versions.reduce(
        (m, v) => Math.max(m, v.versionNumber || 0),
        0
      );

      const nextBrief = {
        ...cloned.projectBrief,
        confirmedRequirements: nextConfirmed.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          evidence: c.evidence,
          category: c.category || 'Functional',
          status: 'CONFIRMED',
        })),
        deliverablesChecklist: nextDeliverables,
        expectedDeliverables: nextDeliverables.map((d) => ({
          id: d.id,
          title: d.title,
          status: d.completed ? 'Completed' : 'To be confirmed with client.',
        })),
        pendingDecisions: nextPending,
      };

      const nextSummary = {
        ...(cloned.analysis?.summary || {}),
        confirmedCount: nextConfirmed.length,
      };

      createdVersion = {
        ...cloned,
        versionId: createUniqueId('ver'),
        versionNumber: maxNum + 1,
        label: `Applied ${accepted.length} scope change(s)`,
        createdAt: now,
        updatedAt: now,
        originalRequest: `${sourceVersion.originalRequest}\n\n[Updated client message]\n${report.updatedClientMessage}`,
        approval: createDefaultApproval(
          'Draft',
          'Project Owner',
          `Created Draft v${maxNum + 1} with ${accepted.length} accepted scope change(s) from Scope Change Detector.`
        ),
        analysis: {
          ...cloned.analysis,
          confirmedRequirements: nextConfirmed,
          deliverables: nextDeliverables,
          summary: nextSummary,
        },
        projectBrief: nextBrief,
        projectBriefMarkdown: computeBriefMarkdown(nextBrief),
      };

      const nextProjects = prev.projects.map((p) =>
        p.id === project.id
          ? {
              ...p,
              updatedAt: now,
              currentVersionId: createdVersion.versionId,
              versions: [...p.versions, createdVersion],
            }
          : p
      );

      return {
        ...prev,
        activeVersionId: createdVersion.versionId,
        projects: nextProjects,
      };
    });

    return createdVersion;
  }, []);

  const resetSession = useCallback(() => {
    setWorkspace(buildEmptyWorkspace());
    clearWorkspace();
  }, []);

  return {
    workspace,
    activeProject,
    activeVersion,
    session,
    draftInput,
    setDraftInput,
    setAnalysisSession,
    saveNewVersion,
    selectProjectVersion,
    deleteVersion,
    updateQuestions,
    updateDeliverables,
    updateBrief,
    updateApproval,
    recordScopeChangeReport,
    updateScopeChangeDecision,
    applyAcceptedScopeChanges,
    resetSession,
  };
};
