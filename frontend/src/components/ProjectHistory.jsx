import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  GitCompare,
  History,
  Lock,
  Plus,
  Trash2,
  FolderOpen,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { compareVersions } from '../utils/versionDiff';
import { formatDateTime } from '../utils/formatters';

const STATUS_BADGE = {
  Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Pending Review': 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  'Changes Requested': 'bg-amber-50 text-amber-800 ring-amber-200',
  Draft: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export default function ProjectHistory({
  workspace,
  activeProject,
  activeVersion,
  onSelectVersion,
  onSaveNewVersion,
  onDeleteVersion,
}) {
  const [newLabel, setNewLabel] = useState('');
  const [notice, setNotice] = useState(null);
  const [olderId, setOlderId] = useState('');
  const [newerId, setNewerId] = useState('');

  const projectVersions = useMemo(
    () => (activeProject?.versions ? [...activeProject.versions] : []),
    [activeProject]
  );

  // Default compare selectors to previous vs latest
  useEffect(() => {
    if (projectVersions.length >= 2) {
      setOlderId(projectVersions[projectVersions.length - 2].versionId);
      setNewerId(projectVersions[projectVersions.length - 1].versionId);
    } else if (projectVersions.length === 1) {
      setOlderId(projectVersions[0].versionId);
      setNewerId(projectVersions[0].versionId);
    }
  }, [activeProject?.id, projectVersions.length]);

  const diff = useMemo(() => {
    const oldV = projectVersions.find((v) => v.versionId === olderId);
    const newV = projectVersions.find((v) => v.versionId === newerId);
    if (!oldV || !newV || oldV.versionId === newV.versionId) return null;
    return compareVersions(oldV, newV);
  }, [projectVersions, olderId, newerId]);

  const handleSaveSnapshot = (e) => {
    e.preventDefault();
    const label = newLabel.trim() || 'Revised project brief';
    onSaveNewVersion?.(label, 'Draft');
    setNewLabel('');
    setNotice({ type: 'success', text: `Saved new version: "${label}". Previous versions remain intact.` });
    setTimeout(() => setNotice(null), 3500);
  };

  const handleDelete = (projectId, version) => {
    if (version.approval?.status === 'Approved') {
      setNotice({ type: 'error', text: 'Approved versions are locked and cannot be deleted.' });
      setTimeout(() => setNotice(null), 3500);
      return;
    }
    const result = onDeleteVersion?.(projectId, version.versionId);
    if (result && !result.ok) {
      setNotice({ type: 'error', text: result.error });
    } else {
      setNotice({ type: 'success', text: `Deleted Version ${version.versionNumber}.` });
    }
    setTimeout(() => setNotice(null), 3500);
  };

  const allProjects = workspace?.projects || [];

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
            <History className="h-5 w-5 text-indigo-600" />
            Project History &amp; Version Comparison
          </h2>
          <p className="text-sm text-slate-500">
            Every saved snapshot preserves original requirements, risks, questions, brief, deliverables, and approval status.
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold ${
            notice.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {notice.type === 'error' ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          {notice.text}
        </div>
      )}

      {/* Save New Version Bar */}
      {activeProject && (
        <form
          onSubmit={handleSaveSnapshot}
          className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Version label (e.g., Revised project brief, Client feedback round 1)"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:from-indigo-700 hover:to-violet-700"
          >
            <Plus className="h-4 w-4" />
            Save New Version
          </button>
        </form>
      )}

      {/* Version Timeline for Active Project */}
      {activeProject && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {activeProject.projectName}
              </h3>
              <p className="text-xs text-slate-500">
                {activeProject.category} · {projectVersions.length} version{projectVersions.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {[...projectVersions].reverse().map((ver) => {
              const isSelected = ver.versionId === activeVersion?.versionId;
              const isLatest = ver.versionId === activeProject.currentVersionId;
              const status = ver.approval?.status || 'Draft';
              const isApproved = status === 'Approved';
              const confirmedCount = ver.analysis?.confirmedRequirements?.length ?? 0;
              const unresolvedCount =
                (ver.analysis?.unclearRequirements?.length ?? 0) +
                (ver.analysis?.missingRequirements?.length ?? 0);

              return (
                <div
                  key={ver.versionId}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center ${
                    isSelected
                      ? 'border-indigo-300 bg-indigo-50/40 ring-1 ring-indigo-100'
                      : 'border-slate-200 hover:border-indigo-200'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                        v{ver.versionNumber}
                      </span>
                      <span className="truncate text-sm font-bold text-slate-900">
                        {ver.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                          STATUS_BADGE[status] || STATUS_BADGE.Draft
                        }`}
                      >
                        {isApproved && <Lock className="h-2.5 w-2.5" />}
                        {status}
                      </span>
                      {isLatest && (
                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          Latest
                        </span>
                      )}
                      {isSelected && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Created {formatDateTime(ver.createdAt)}
                      </span>
                      <span>Updated {formatDateTime(ver.updatedAt)}</span>
                      <span className="font-medium text-emerald-700">
                        {confirmedCount} confirmed
                      </span>
                      <span className="font-medium text-amber-700">
                        {unresolvedCount} unresolved
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!isSelected && (
                      <button
                        type="button"
                        onClick={() => onSelectVersion?.(activeProject.id, ver.versionId)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        Open
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(activeProject.id, ver)}
                      disabled={isApproved}
                      title={
                        isApproved
                          ? 'Approved versions cannot be deleted'
                          : 'Delete version'
                      }
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isApproved ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Version Comparison Tool */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Compare Two Versions</h3>
        </div>

        {projectVersions.length < 2 ? (
          <p className="mt-3 text-xs text-slate-500">
            Save a second version (or run Reanalyse / apply Scope Changes) to compare changes side by side.
          </p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              <select
                value={olderId}
                onChange={(e) => setOlderId(e.target.value)}
                aria-label="Older version"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              >
                {projectVersions.map((v) => (
                  <option key={v.versionId} value={v.versionId}>
                    v{v.versionNumber} — {v.label} ({v.approval?.status || 'Draft'})
                  </option>
                ))}
              </select>

              <ArrowRight className="mx-auto hidden h-4 w-4 text-slate-400 sm:block" />

              <select
                value={newerId}
                onChange={(e) => setNewerId(e.target.value)}
                aria-label="Newer version"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              >
                {projectVersions.map((v) => (
                  <option key={v.versionId} value={v.versionId}>
                    v{v.versionNumber} — {v.label} ({v.approval?.status || 'Draft'})
                  </option>
                ))}
              </select>
            </div>

            {!diff ? (
              <p className="mt-4 text-xs text-amber-700">
                Select two different versions to inspect their differences.
              </p>
            ) : diff.totalChanges === 0 ? (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                No differences detected between v{diff.olderMeta.versionNumber} and v{diff.newerMeta.versionNumber}.
              </div>
            ) : (
              <div className="mt-5 space-y-5 text-xs">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
                    {diff.totalChanges} total change(s)
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                    +{diff.confirmed.added.length} added reqs
                  </span>
                  <span className="rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
                    -{diff.confirmed.removed.length} removed reqs
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                    ~{diff.confirmed.modified.length} modified reqs
                  </span>
                </div>

                {/* Confirmed Requirements Diff */}
                {(diff.confirmed.added.length > 0 ||
                  diff.confirmed.removed.length > 0 ||
                  diff.confirmed.modified.length > 0) && (
                  <div className="space-y-2">
                    <h4 className="font-bold uppercase tracking-wide text-slate-600">
                      Confirmed Requirements Changes
                    </h4>
                    {diff.confirmed.added.map((r, i) => (
                      <div key={`add-${i}`} className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                        <span className="font-bold text-emerald-800">+ Added: {r.title}</span>
                        <p className="mt-0.5 text-slate-700">{r.description}</p>
                      </div>
                    ))}
                    {diff.confirmed.removed.map((r, i) => (
                      <div key={`rem-${i}`} className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                        <span className="font-bold text-rose-800">− Removed: {r.title}</span>
                        <p className="mt-0.5 text-slate-700">{r.description}</p>
                      </div>
                    ))}
                    {diff.confirmed.modified.map((m, i) => (
                      <div key={`mod-${i}`} className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                        <span className="font-bold text-amber-900">
                          ~ Modified: {m.after.title} ({m.changes.join(', ')})
                        </span>
                        <p className="mt-1 text-slate-500 line-through">{m.before.description}</p>
                        <p className="mt-0.5 text-slate-800">{m.after.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Risk Changes */}
                {(diff.risks.added.length > 0 ||
                  diff.risks.resolved.length > 0 ||
                  diff.risks.increasedPriority.length > 0 ||
                  diff.risks.reducedPriority.length > 0) && (
                  <div className="space-y-2">
                    <h4 className="font-bold uppercase tracking-wide text-slate-600">
                      Risk Changes
                    </h4>
                    {diff.risks.added.map((r, i) => (
                      <div key={`ra-${i}`} className="rounded-lg border border-rose-200 bg-rose-50/40 px-3 py-2">
                        <span className="font-semibold text-rose-800">+ New Risk [{r.priority}]:</span> {r.title}
                      </div>
                    ))}
                    {diff.risks.resolved.map((r, i) => (
                      <div key={`rr-${i}`} className="rounded-lg border border-emerald-200 bg-emerald-50/40 px-3 py-2">
                        <span className="font-semibold text-emerald-800">✓ Resolved Risk:</span> {r.title}
                      </div>
                    ))}
                    {diff.risks.increasedPriority.map((m, i) => (
                      <div key={`ri-${i}`} className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/40 px-3 py-2">
                        <TrendingUp className="h-3.5 w-3.5 text-rose-600" />
                        <span>
                          <strong>{m.after.title}:</strong> {m.before.priority} → {m.after.priority}
                        </span>
                      </div>
                    ))}
                    {diff.risks.reducedPriority.map((m, i) => (
                      <div key={`rd-${i}`} className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/40 px-3 py-2">
                        <TrendingDown className="h-3.5 w-3.5 text-emerald-600" />
                        <span>
                          <strong>{m.after.title}:</strong> {m.before.priority} → {m.after.priority}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Clarification Question Changes */}
                {(diff.questions.added.length > 0 ||
                  diff.questions.removed.length > 0 ||
                  diff.questions.modified.length > 0) && (
                  <div className="space-y-2">
                    <h4 className="font-bold uppercase tracking-wide text-slate-600">
                      Clarification Questions Changes
                    </h4>
                    {diff.questions.added.map((q, i) => (
                      <div key={`qa-${i}`} className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900">
                        + New question: {q.question}
                      </div>
                    ))}
                    {diff.questions.removed.map((q, i) => (
                      <div key={`qr-${i}`} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-900">
                        − Removed question: {q.question}
                      </div>
                    ))}
                    {diff.questions.modified.map((m, i) => (
                      <div key={`qm-${i}`} className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
                        ~ Updated ({m.changes.join(', ')}): {m.after.question}
                      </div>
                    ))}
                  </div>
                )}

                {/* Brief Changes */}
                {(diff.brief.overviewChanged ||
                  diff.brief.approvalChanged ||
                  diff.brief.objectives.added.length > 0 ||
                  diff.brief.objectives.removed.length > 0 ||
                  diff.brief.deliverables.added.length > 0 ||
                  diff.brief.deliverables.removed.length > 0 ||
                  diff.brief.pendingDecisions.added.length > 0 ||
                  diff.brief.pendingDecisions.removed.length > 0) && (
                  <div className="space-y-2">
                    <h4 className="font-bold uppercase tracking-wide text-slate-600">
                      Brief &amp; Deliverables Changes
                    </h4>
                    {diff.brief.approvalChanged && (
                      <div className="rounded-lg bg-indigo-50 px-3 py-2 text-indigo-900">
                        Approval status: <strong>{diff.brief.oldApprovalStatus}</strong> → <strong>{diff.brief.newApprovalStatus}</strong>
                      </div>
                    )}
                    {diff.brief.overviewChanged && (
                      <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
                        Project overview text was updated.
                      </div>
                    )}
                    {diff.brief.deliverables.added.map((d, i) => (
                      <div key={`da-${i}`} className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900">
                        + Deliverable added: {typeof d === 'string' ? d : d.title}
                      </div>
                    ))}
                    {diff.brief.deliverables.removed.map((d, i) => (
                      <div key={`dr-${i}`} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-900">
                        − Deliverable removed: {typeof d === 'string' ? d : d.title}
                      </div>
                    ))}
                    {diff.brief.objectives.added.map((o, i) => (
                      <div key={`oa-${i}`} className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900">
                        + Objective: {o}
                      </div>
                    ))}
                    {diff.brief.pendingDecisions.added.map((p, i) => (
                      <div key={`pa-${i}`} className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
                        + Pending decision: {p}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* All Saved Projects Switcher */}
      {allProjects.length > 1 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FolderOpen className="h-4 w-4 text-indigo-600" />
            All Saved Projects ({allProjects.length})
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {allProjects.map((proj) => {
              const latest = proj.versions[proj.versions.length - 1];
              const isActive = proj.id === activeProject?.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onSelectVersion?.(proj.id, latest?.versionId)}
                  className={`rounded-xl border p-4 text-left transition ${
                    isActive
                      ? 'border-indigo-300 bg-indigo-50/40'
                      : 'border-slate-200 hover:border-indigo-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-slate-900">
                      {proj.projectName}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {proj.versions.length} ver
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {proj.category} · Updated {formatDateTime(proj.updatedAt)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
