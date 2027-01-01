import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitPullRequest,
  Loader2,
  Quote,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
  Clock,
  GitBranch,
} from 'lucide-react';
import {
  INPUT_LIMITS,
  SAMPLE_SCOPE_CHANGE_MESSAGE,
  SCOPE_CHANGE_CATEGORIES,
} from '../utils/constants';
import { detectScopeChangesRequest } from '../services/api';
import { formatDateTime } from '../utils/formatters';
import ErrorMessage from './ErrorMessage';

const RISK_BADGE = {
  High: 'bg-rose-50 text-rose-700 ring-rose-200',
  Medium: 'bg-amber-50 text-amber-800 ring-amber-200',
  Low: 'bg-sky-50 text-sky-700 ring-sky-200',
};

const DECISION_STYLE = {
  Accepted: 'border-emerald-300 bg-emerald-50/40',
  Rejected: 'border-slate-200 bg-slate-50/70 opacity-75',
  Pending: 'border-slate-200 bg-white',
};

export default function ScopeChangeDetector({
  session,
  onRecordReport,
  onUpdateDecision,
  onApplyAccepted,
}) {
  const [updatedMessage, setUpdatedMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [successNotice, setSuccessNotice] = useState('');

  const reports = session?.scopeChangeReports || [];
  const latestReport = reports[0] || null;
  const baselineStatus = session?.approval?.status || 'Draft';

  const filteredChanges = useMemo(() => {
    if (!latestReport?.changes) return [];
    if (categoryFilter === 'All') return latestReport.changes;
    return latestReport.changes.filter((c) => c.changeType === categoryFilter);
  }, [latestReport, categoryFilter]);

  const acceptedCount = useMemo(
    () => (latestReport?.changes || []).filter((c) => c.decision === 'Accepted').length,
    [latestReport]
  );

  const handleDetect = async (e) => {
    e?.preventDefault();
    const trimmed = updatedMessage.trim();
    if (trimmed.length < INPUT_LIMITS.minChars) {
      setError({
        title: 'Message too short',
        message: `Please enter at least ${INPUT_LIMITS.minChars} characters to detect scope changes.`,
      });
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessNotice('');

    try {
      const report = await detectScopeChangesRequest({
        projectName: session.projectName,
        category: session.category,
        baselineStatus,
        currentScope: {
          projectOverview:
            session.projectBrief?.projectOverview || session.analysis?.projectOverview || '',
          originalRequest: session.originalRequest || '',
          confirmedRequirements:
            session.projectBrief?.confirmedRequirements ||
            session.analysis?.confirmedRequirements ||
            [],
          deliverables:
            session.projectBrief?.deliverablesChecklist ||
            session.analysis?.deliverables ||
            [],
        },
        updatedClientMessage: trimmed,
      });

      onRecordReport?.(report);
      setCategoryFilter('All');
    } catch (err) {
      setError({
        title: 'Scope Change Detection Failed',
        message: err.message || 'Unable to detect scope changes right now.',
        code: err.code,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApplyAccepted = () => {
    if (!latestReport || acceptedCount === 0) return;
    const created = onApplyAccepted?.(latestReport.id);
    if (created) {
      setSuccessNotice(
        `Created Draft Version v${created.versionNumber} with ${acceptedCount} accepted change(s). Previous version remains preserved.`
      );
      setTimeout(() => setSuccessNotice(''), 5000);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
            <GitPullRequest className="h-5 w-5 text-indigo-600" />
            AI Scope Change Detector
          </h2>
          <p className="text-sm text-slate-500">
            Compare a new client message against v{session?.versionNumber || 1} ({baselineStatus}) with verbatim evidence verification.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
            baselineStatus === 'Approved'
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
              : 'bg-slate-100 text-slate-700 ring-slate-200'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Baseline: v{session?.versionNumber || 1} · {baselineStatus}
        </span>
      </div>

      {successNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {successNotice}
        </div>
      )}

      {/* Input Panel */}
      <form
        onSubmit={handleDetect}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="scope-change-input"
            className="text-xs font-bold uppercase tracking-wide text-slate-600"
          >
            New / Updated Client Message
          </label>
          <button
            type="button"
            onClick={() => {
              setUpdatedMessage(SAMPLE_SCOPE_CHANGE_MESSAGE);
              setError(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <Sparkles className="h-3 w-3" />
            Try Sample Change
          </button>
        </div>

        <textarea
          id="scope-change-input"
          rows={5}
          value={updatedMessage}
          onChange={(e) => {
            setUpdatedMessage(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Paste the client's follow-up WhatsApp message, email, or meeting note..."
          className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />

        {error && (
          <div className="mt-3">
            <ErrorMessage
              title={error.title}
              message={error.message}
              code={error.code}
              onRetry={handleDetect}
            />
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Assumption Firewall: Detected changes never modify approved scope automatically.
          </p>
          <button
            type="submit"
            disabled={loading || !updatedMessage.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Detecting Changes...
              </>
            ) : (
              <>
                <GitPullRequest className="h-4 w-4" />
                Detect Scope Changes
              </>
            )}
          </button>
        </div>
      </form>

      {/* Latest Report */}
      {latestReport && (
        <div className="space-y-5">
          {/* Summary Banner */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-sm font-bold text-indigo-950">
                  Latest Detection Report · {formatDateTime(latestReport.detectedAt)}
                </h3>
                <p className="mt-1 text-xs text-indigo-900/80">{latestReport.summary}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-full bg-white px-2.5 py-1 text-slate-800 ring-1 ring-slate-200">
                  {latestReport.counts?.total || 0} changes
                </span>
                <span className="rounded-full bg-rose-100 px-2.5 py-1 text-rose-700">
                  {latestReport.counts?.highRisk || 0} high risk
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-700">
                  {latestReport.firewallAudit?.verifiedCount || 0} verified quotes
                </span>
              </div>
            </div>

            {latestReport.firewallAudit?.blockedCount > 0 && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <ShieldAlert className="mr-1.5 inline h-3.5 w-3.5" />
                Assumption Firewall blocked {latestReport.firewallAudit.blockedCount} unverified change(s) lacking exact verbatim quotes.
              </div>
            )}

            {acceptedCount > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-indigo-200/70 pt-3">
                <p className="text-xs font-medium text-indigo-900">
                  {acceptedCount} change(s) marked Accepted. Apply them safely into a brand new Draft version (original v{session?.versionNumber || 1} stays locked).
                </p>
                <button
                  type="button"
                  onClick={handleApplyAccepted}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Create Draft Version with {acceptedCount} Accepted Change(s)
                </button>
              </div>
            )}
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-2">
            {['All', ...SCOPE_CHANGE_CATEGORIES].map((cat) => {
              const count =
                cat === 'All'
                  ? latestReport.changes?.length || 0
                  : latestReport.counts?.byType?.[cat] || 0;
              if (cat !== 'All' && count === 0) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* Change Cards */}
          {filteredChanges.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No scope changes match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredChanges.map((ch) => (
                <article
                  key={ch.id}
                  className={`rounded-xl border p-5 shadow-soft transition ${
                    DECISION_STYLE[ch.decision] || DECISION_STYLE.Pending
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                        {ch.changeType}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ring-inset ${
                          RISK_BADGE[ch.riskLevel] || RISK_BADGE.Medium
                        }`}
                      >
                        {ch.riskLevel} Risk
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        Confidence: {ch.confidence}
                      </span>
                      {ch.requiresApproval && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                          Requires Approval
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Decision: {ch.decision}
                    </span>
                  </div>

                  <h4 className="mt-3 text-base font-bold text-slate-900">
                    {ch.requirementTitle}
                  </h4>

                  <div className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="font-semibold uppercase tracking-wide text-slate-500">
                        Previous Scope
                      </p>
                      <p className="mt-1 text-slate-700">{ch.previousRequirement}</p>
                    </div>
                    <div className="rounded-lg bg-indigo-50/60 p-3">
                      <p className="font-semibold uppercase tracking-wide text-indigo-700">
                        Requested Change
                      </p>
                      <p className="mt-1 text-slate-800">{ch.updatedRequirement}</p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3 text-xs">
                    <p className="flex items-center gap-1 font-semibold uppercase tracking-wide text-emerald-800">
                      <Quote className="h-3 w-3" />
                      Verified Exact Evidence
                    </p>
                    <p className="mt-1 italic text-slate-800">“{ch.exactEvidence}”</p>
                  </div>

                  <div className="mt-3 text-xs text-slate-600">
                    <strong className="text-slate-800">Impact &amp; additional work:</strong>{' '}
                    {ch.impactDescription}
                  </div>

                  {ch.affectedDeliverables?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-semibold text-slate-500">Affected deliverables:</span>
                      {ch.affectedDeliverables.map((d, i) => (
                        <span
                          key={i}
                          className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  )}

                  {ch.confidence === 'Low' && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Uncertain wording — clarify directly with the client before committing.
                    </div>
                  )}

                  {/* Explicit decision buttons */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onUpdateDecision?.(latestReport.id, ch.id, 'Accepted')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        ch.decision === 'Accepted'
                          ? 'bg-emerald-600 text-white'
                          : 'border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept Change
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateDecision?.(latestReport.id, ch.id, 'Rejected')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        ch.decision === 'Rejected'
                          ? 'bg-slate-800 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateDecision?.(latestReport.id, ch.id, 'Pending')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        ch.decision === 'Pending'
                          ? 'bg-amber-100 text-amber-900'
                          : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Keep Pending
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
