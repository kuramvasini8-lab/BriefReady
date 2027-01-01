import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  GitBranch,
  Lock,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

const STATUS_META = {
  Draft: {
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    banner: 'border-slate-200 bg-slate-50 text-slate-700',
    desc: 'Internal working draft. Requirements and unresolved items have not been sent for client approval.',
  },
  'Pending Review': {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    banner: 'border-indigo-200 bg-indigo-50/70 text-indigo-900',
    desc: 'Shared with client or stakeholder for formal review. Awaiting explicit approval.',
  },
  'Changes Requested': {
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    banner: 'border-amber-200 bg-amber-50/70 text-amber-900',
    desc: 'Client requested revisions before signing off on this scope.',
  },
  Approved: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    banner: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
    desc: 'Explicitly approved scope snapshot. Protected from deletion in Project History.',
  },
};

export default function ApprovalWorkflow({
  session,
  onUpdateApproval,
  onSaveNewVersion,
}) {
  const approval = session?.approval || { status: 'Draft', history: [] };
  const status = approval.status || 'Draft';
  const meta = STATUS_META[status] || STATUS_META.Draft;
  const isApproved = status === 'Approved';

  const [actor, setActor] = useState('');
  const [note, setNote] = useState('');
  const [confirmedCheckbox, setConfirmedCheckbox] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const unresolvedCount =
    (session?.analysis?.unclearRequirements?.length ?? 0) +
    (session?.analysis?.missingRequirements?.length ?? 0);

  const handleTransition = (nextStatus) => {
    if (nextStatus === 'Approved') {
      if (!actor.trim()) {
        setFeedback({ type: 'error', text: 'Enter the approver name (client or authorized reviewer) before recording approval.' });
        return;
      }
      if (!confirmedCheckbox) {
        setFeedback({ type: 'error', text: 'Check the confirmation box acknowledging explicit client approval.' });
        return;
      }
    }

    onUpdateApproval?.({
      status: nextStatus,
      actor: actor.trim() || 'Project Owner',
      note: note.trim(),
    });
    setNote('');
    setConfirmedCheckbox(false);
    setFeedback({ type: 'success', text: `Version v${session?.versionNumber || 1} marked as ${nextStatus}.` });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleBranchDraft = () => {
    onSaveNewVersion?.(`Revision after v${session?.versionNumber || 1} approval`, 'Draft');
    setFeedback({ type: 'success', text: 'Created a new Draft version so the approved snapshot stays locked.' });
    setTimeout(() => setFeedback(null), 4000);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
            <UserCheck className="h-5 w-5 text-indigo-600" />
            Client Approval Workflow
          </h2>
          <p className="text-sm text-slate-500">
            Never mark unapproved items as client commitments. Record explicit sign-off status with a full audit trail.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${meta.badge}`}
        >
          {isApproved && <Lock className="h-3.5 w-3.5" />}
          v{session?.versionNumber || 1} · {status}
        </span>
      </div>

      {/* Current Status Banner */}
      <div className={`rounded-xl border p-5 ${meta.banner}`}>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-bold">
              Current Status: {status}
            </h3>
            <p className="mt-1 text-xs opacity-90">{meta.desc}</p>
            {isApproved && approval.approvedBy && (
              <p className="mt-2 text-xs font-semibold">
                Approved by {approval.approvedBy} · {formatDateTime(approval.approvedAt)}
              </p>
            )}
          </div>
          {isApproved && (
            <button
              type="button"
              onClick={handleBranchDraft}
              className="inline-flex items-center gap-1.5 self-start rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Create New Draft Version
            </button>
          )}
        </div>
      </div>

      {unresolvedCount > 0 && !isApproved && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">
              {unresolvedCount} unresolved requirement(s) remain in this version.
            </p>
            <p className="mt-0.5">
              They will remain labeled “To be confirmed with client.” in the brief and PDF/DOCX exports until clarified.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs font-semibold ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Action Controls */}
      {!isApproved && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
          <h3 className="text-sm font-bold text-slate-900">Record Review Action</h3>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Reviewer / Client Name
              </label>
              <input
                type="text"
                value={actor}
                onChange={(e) => setActor(e.target.value)}
                placeholder="e.g., Jane Doe (Client)"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Approval / Revision Notes
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note or requested adjustments..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={confirmedCheckbox}
              onChange={(e) => setConfirmedCheckbox(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>
              I confirm that this scope approval reflects <strong>explicit client agreement</strong>, not an assumed commitment. Unconfirmed items remain marked “To be confirmed”.
            </span>
          </label>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => handleTransition('Pending Review')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Send className="h-3.5 w-3.5" />
              Mark Pending Review
            </button>
            <button
              type="button"
              onClick={() => handleTransition('Changes Requested')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Request Changes
            </button>
            <button
              type="button"
              onClick={() => handleTransition('Approved')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Record Client Approval
            </button>
          </div>
        </div>
      )}

      {/* Audit Trail */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-indigo-600" />
          Approval Audit Trail
        </h3>
        <div className="mt-4 space-y-2.5">
          {(approval.history || []).length === 0 ? (
            <p className="text-xs text-slate-400">No approval history recorded yet.</p>
          ) : (
            approval.history.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-1 rounded-lg border border-slate-100 bg-slate-50/60 px-4 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div>
                  <span className="font-bold text-slate-900">{entry.status}</span>
                  <span className="mx-1.5 text-slate-400">·</span>
                  <span className="font-medium text-slate-700">{entry.actor}</span>
                  {entry.note && <p className="mt-0.5 text-slate-500">{entry.note}</p>}
                </div>
                <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  {formatDateTime(entry.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
