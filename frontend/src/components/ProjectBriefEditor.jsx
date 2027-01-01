import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  Plus,
  Save,
  Trash2,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { computeBriefMarkdown } from '../utils/formatters';
import { generateProjectBrief } from '../services/api';
import LoadingSpinner from './LoadingSpinner';
import BriefExport from './BriefExport';

export default function ProjectBriefEditor({
  session,
  onSaveBrief,
}) {
  const { copy, copiedId } = useCopyToClipboard();
  const [mode, setMode] = useState('preview'); // 'preview' | 'edit'
  const [draft, setDraft] = useState(() => session.projectBrief);
  const [newObjective, setNewObjective] = useState('');
  const [newDecision, setNewDecision] = useState('');
  const [newDeliverable, setNewDeliverable] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    setDraft(session.projectBrief);
  }, [session.projectBrief]);

  useEffect(
    () => () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    },
    []
  );

  if (!draft) return null;

  const updateField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice('');

    try {
      const result = await generateProjectBrief({
        projectName: draft.projectTitle,
        category: draft.category,
        clientRequest: session.originalRequest,
        analysis: session.analysis,
        updates: {
          projectTitle: draft.projectTitle,
          projectOverview: draft.projectOverview,
          projectObjectives: draft.projectObjectives,
          confirmedRequirements: draft.confirmedRequirements,
          deliverablesChecklist: draft.deliverablesChecklist,
          pendingDecisions: draft.pendingDecisions,
        },
      });
      onSaveBrief(result.projectBrief, result.projectBriefMarkdown);
      setSavedNotice('Project brief saved and verified by Assumption Firewall.');
      setMode('preview');
    } catch {
      const markdown = computeBriefMarkdown(draft);
      onSaveBrief(draft, markdown);
      setSavedNotice('Saved locally in your browser (backend sync unavailable).');
      setMode('preview');
    } finally {
      setSaving(false);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(() => setSavedNotice(''), 3500);
    }
  };

  const handleCopyBrief = () => {
    const markdown = computeBriefMarkdown(draft);
    copy(markdown, 'brief');
  };

  const updateObjective = (idx, value) => {
    const next = [...(draft.projectObjectives || [])];
    next[idx] = value;
    updateField('projectObjectives', next);
  };

  const removeObjective = (idx) => {
    updateField(
      'projectObjectives',
      (draft.projectObjectives || []).filter((_, i) => i !== idx)
    );
  };

  const addObjective = () => {
    const trimmed = newObjective.trim();
    if (!trimmed) return;
    updateField('projectObjectives', [...(draft.projectObjectives || []), trimmed]);
    setNewObjective('');
  };

  const updateConfirmedReq = (idx, field, value) => {
    const next = [...(draft.confirmedRequirements || [])];
    next[idx] = { ...next[idx], [field]: value };
    updateField('confirmedRequirements', next);
  };

  const updateDecision = (idx, value) => {
    const next = [...(draft.pendingDecisions || [])];
    next[idx] = value;
    updateField('pendingDecisions', next);
  };

  const removeDecision = (idx) => {
    updateField(
      'pendingDecisions',
      (draft.pendingDecisions || []).filter((_, i) => i !== idx)
    );
  };

  const addDecision = () => {
    const trimmed = newDecision.trim();
    if (!trimmed) return;
    updateField('pendingDecisions', [...(draft.pendingDecisions || []), trimmed]);
    setNewDecision('');
  };

  const toggleDeliverable = (id) => {
    const next = (draft.deliverablesChecklist || []).map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    const updatedDraft = {
      ...draft,
      deliverablesChecklist: next,
      expectedDeliverables: next.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.completed ? 'Completed' : 'To be confirmed with client.',
      })),
    };
    setDraft(updatedDraft);
    onSaveBrief(updatedDraft, computeBriefMarkdown(updatedDraft));
  };

  const addDeliverable = () => {
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;
    const existing = draft.deliverablesChecklist || [];
    const existingIds = new Set(existing.map((item) => item?.id));
    let id;
    do {
      const suffix =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).slice(2, 10);
      id = `del-${Date.now()}-${suffix}`;
    } while (existingIds.has(id));

    const next = [
      ...existing,
      {
        id,
        title: trimmed,
        completed: false,
        status: 'To be confirmed',
      },
    ];
    const updatedDraft = {
      ...draft,
      deliverablesChecklist: next,
      expectedDeliverables: next.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.completed ? 'Completed' : 'To be confirmed with client.',
      })),
    };
    setDraft(updatedDraft);
    onSaveBrief(updatedDraft, computeBriefMarkdown(updatedDraft));
    setNewDeliverable('');
  };

  const removeDeliverable = (id) => {
    const next = (draft.deliverablesChecklist || []).filter((item) => item.id !== id);
    const updatedDraft = {
      ...draft,
      deliverablesChecklist: next,
      expectedDeliverables: next.map((d) => ({
        id: d.id,
        title: d.title,
        status: d.completed ? 'Completed' : 'To be confirmed with client.',
      })),
    };
    setDraft(updatedDraft);
    onSaveBrief(updatedDraft, computeBriefMarkdown(updatedDraft));
  };

  return (
    <section className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Editable Project Brief
          </h2>
          <p className="text-sm text-slate-500">
            Only confirmed items appear as established scope. All unresolved items are marked “To be confirmed with client.”
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'preview'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'edit'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Brief
            </button>
          </div>

          {mode === 'edit' && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? (
                <LoadingSpinner size="sm" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Changes
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            {copiedId === 'brief' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied Brief
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Complete Brief
              </>
            )}
          </button>

          <BriefExport session={session} />
        </div>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {savedNotice}
        </div>
      )}

      {/* Document container */}
      <article className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-10">
        {/* Document header */}
        <div className="border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
              <FileText className="h-3.5 w-3.5" />
              {draft.category}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Assumption Firewall Active
            </span>
          </div>

          {mode === 'edit' ? (
            <div className="mt-4">
              <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                1. Project Title
              </label>
              <input
                type="text"
                value={draft.projectTitle || ''}
                onChange={(e) => updateField('projectTitle', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-xl font-bold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          ) : (
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {draft.projectTitle}
            </h1>
          )}
          <p className="mt-1.5 text-xs text-slate-500">
            Version v{session.versionNumber || 1} · Approval Status:{' '}
            <strong
              className={
                session.approval?.status === 'Approved'
                  ? 'text-emerald-700'
                  : 'text-amber-700'
              }
            >
              {session.approval?.status || 'Draft'}
            </strong>
            {session.approval?.status === 'Approved' && session.approval?.approvedBy
              ? ` (Approved by ${session.approval.approvedBy})`
              : ' — Pending Client Confirmation'}
          </p>
        </div>

        <div className="mt-8 space-y-8 text-sm">
          {/* 2. Overview */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              2. Project Overview
            </h3>
            {mode === 'edit' ? (
              <textarea
                rows={4}
                value={draft.projectOverview || ''}
                onChange={(e) => updateField('projectOverview', e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            ) : (
              <p className="mt-2 leading-relaxed text-slate-700">
                {draft.projectOverview || 'To be confirmed with client.'}
              </p>
            )}
          </div>

          {/* 3. Objectives */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              3. Project Objectives
            </h3>
            {mode === 'edit' ? (
              <div className="mt-2 space-y-2">
                {(draft.projectObjectives || []).map((obj, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={obj}
                      onChange={(e) => updateObjective(idx, e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-slate-800 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeObjective(idx)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newObjective}
                    onChange={(e) => setNewObjective(e.target.value)}
                    placeholder="Add objective..."
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addObjective}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            ) : (
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-700">
                {draft.projectObjectives?.length ? (
                  draft.projectObjectives.map((obj, idx) => <li key={idx}>{obj}</li>)
                ) : (
                  <li className="italic text-slate-500">To be confirmed with client.</li>
                )}
              </ul>
            )}
          </div>

          {/* 4. Confirmed Requirements */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              4. Confirmed Requirements
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Established requirements directly evidenced in the original client request.
            </p>
            <div className="mt-3 space-y-3">
              {draft.confirmedRequirements?.length ? (
                draft.confirmedRequirements.map((req, idx) => (
                  <div
                    key={req.id || idx}
                    className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3.5"
                  >
                    {mode === 'edit' ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={req.title}
                          onChange={(e) => updateConfirmedReq(idx, 'title', e.target.value)}
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900"
                        />
                        <textarea
                          rows={2}
                          value={req.description}
                          onChange={(e) => updateConfirmedReq(idx, 'description', e.target.value)}
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{req.title}</span>
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                            Confirmed
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-700">{req.description}</p>
                        {req.evidence && (
                          <p className="mt-1.5 text-xs italic text-emerald-900/80">
                            Evidence: “{req.evidence}”
                          </p>
                        )}
                      </>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs italic text-slate-500">
                  No confirmed requirements verified directly from client request.
                </p>
              )}
            </div>
          </div>

          {/* 5. Unclear Requirements */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700">
              5. Unclear Requirements
            </h3>
            <div className="mt-3 space-y-2">
              {draft.unclearRequirements?.length ? (
                draft.unclearRequirements.map((u, idx) => (
                  <div
                    key={u.id || idx}
                    className="flex flex-col justify-between gap-1 rounded-lg border border-amber-200/80 bg-amber-50/40 px-3.5 py-2.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{u.title}</p>
                      <p className="text-xs text-slate-600">{u.whyUnclear}</p>
                    </div>
                    <span className="self-start whitespace-nowrap rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 sm:self-center">
                      To be confirmed with client.
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">None identified.</p>
              )}
            </div>
          </div>

          {/* 6. Missing Information */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700">
              6. Missing Information
            </h3>
            <div className="mt-3 space-y-2">
              {draft.missingInformation?.length ? (
                draft.missingInformation.map((m, idx) => (
                  <div
                    key={m.id || idx}
                    className="flex flex-col justify-between gap-1 rounded-lg border border-rose-200/80 bg-rose-50/40 px-3.5 py-2.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{m.title}</p>
                      <p className="text-xs text-slate-600">{m.whyItMatters}</p>
                    </div>
                    <span className="self-start whitespace-nowrap rounded bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800 sm:self-center">
                      To be confirmed with client.
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">None identified.</p>
              )}
            </div>
          </div>

          {/* 7. Scope Risks */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              7. Scope Risks
            </h3>
            <ul className="mt-2.5 space-y-2">
              {draft.scopeRisks?.length ? (
                draft.scopeRisks.map((r, idx) => (
                  <li
                    key={r.id || idx}
                    className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <div>
                      <span className="font-bold text-slate-900">
                        [{String(r.priority || 'Medium').toUpperCase()}] {r.title}:
                      </span>{' '}
                      <span className="text-slate-600">{r.impact}</span>
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-xs text-slate-500">None identified.</li>
              )}
            </ul>
          </div>

          {/* 8 & 9. Expected Deliverables & Interactive Checklist */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              8. Expected Deliverables & 9. Deliverables Checklist
            </h3>
            <div className="mt-3 space-y-2">
              {(draft.deliverablesChecklist || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2"
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={Boolean(item.completed)}
                      onChange={() => toggleDeliverable(item.id)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span
                      className={`text-sm ${
                        item.completed ? 'text-slate-400 line-through' : 'text-slate-800'
                      }`}
                    >
                      {item.title}
                    </span>
                  </label>
                  {mode === 'edit' && (
                    <button
                      type="button"
                      onClick={() => removeDeliverable(item.id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {mode === 'edit' && (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newDeliverable}
                    onChange={(e) => setNewDeliverable(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addDeliverable();
                      }
                    }}
                    placeholder="Add deliverable item..."
                    aria-label="New brief deliverable"
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addDeliverable}
                    disabled={!newDeliverable.trim()}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 10. Client Clarification Questions */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              10. Client Clarification Questions
            </h3>
            <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs text-slate-700">
              {draft.clientClarificationQuestions?.length ? (
                draft.clientClarificationQuestions.map((q, idx) => (
                  <li key={q.id || idx}>
                    <span className="font-semibold text-slate-900">[{q.priority}]</span>{' '}
                    {q.question}
                    {q.answered && (
                      <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Answered
                      </span>
                    )}
                  </li>
                ))
              ) : (
                <li className="text-slate-500">No pending questions.</li>
              )}
            </ol>
          </div>

          {/* 11. Pending Decisions */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              11. Pending Decisions
            </h3>
            {mode === 'edit' ? (
              <div className="mt-2 space-y-2">
                {(draft.pendingDecisions || []).map((dec, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={dec}
                      onChange={(e) => updateDecision(idx, e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeDecision(idx)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newDecision}
                    onChange={(e) => setNewDecision(e.target.value)}
                    placeholder="Add pending decision..."
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addDecision}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            ) : (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
                {draft.pendingDecisions?.length ? (
                  draft.pendingDecisions.map((d, idx) => <li key={idx}>{d}</li>)
                ) : (
                  <li className="italic text-slate-500">No pending decisions listed.</li>
                )}
              </ul>
            )}
          </div>
        </div>
      </article>
    </section>
  );
}
