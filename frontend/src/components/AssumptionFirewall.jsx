import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileSearch,
  Lightbulb,
  ShieldAlert,
} from 'lucide-react';

export default function AssumptionFirewall({ analysis }) {
  const {
    confirmedRequirements = [],
    unclearRequirements = [],
    missingRequirements = [],
    optionalSuggestions = [],
    assumptionFirewallReport: report = {},
  } = analysis || {};

  const filteredCount = report.downgradedItems?.length || 0;

  return (
    <section className="space-y-6">
      {/* Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 p-6 text-white shadow-card">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
              <ShieldCheck className="h-6 w-6 text-emerald-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight">Assumption Firewall</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    filteredCount > 0
                      ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/30'
                      : 'bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-300/30'
                  }`}
                >
                  {filteredCount > 0 ? `${filteredCount} Filtered` : 'Strict Verified'}
                </span>
              </div>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
                Strict separation between verified client statements, ambiguous wording,
                missing decisions, and AI suggestions. Fabricated quotes are blocked on the backend.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center sm:min-w-[200px]">
            <div className="rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
              <p className="text-xl font-bold text-white">
                {report.verifiedConfirmed ?? confirmedRequirements.length}
              </p>
              <p className="text-[11px] text-slate-300">Verified Quotes</p>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
              <p className="text-xl font-bold text-amber-300">{filteredCount}</p>
              <p className="text-[11px] text-slate-300">Blocked / Cleaned</p>
            </div>
          </div>
        </div>

        {report.auditNotes?.length > 0 && (
          <div className="mt-5 space-y-1.5 border-t border-white/10 pt-4">
            {report.auditNotes.map((note, idx) => (
              <p key={idx} className="text-xs text-slate-200">
                • {note}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* 4 Strict Buckets */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Confirmed
            </span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
              {confirmedRequirements.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Exact quote verified in request.</p>
          <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
            {confirmedRequirements.length === 0 ? (
              <li className="italic text-slate-400">None verified.</li>
            ) : (
              confirmedRequirements.map((item) => (
                <li key={item.id} className="rounded-md bg-emerald-50/70 px-2.5 py-1.5 font-medium">
                  {item.title}
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
              <AlertTriangle className="h-4 w-4" />
              Unclear
            </span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
              {unclearRequirements.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Mentioned, needs definition.</p>
          <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
            {unclearRequirements.length === 0 ? (
              <li className="italic text-slate-400">None flagged.</li>
            ) : (
              unclearRequirements.map((item) => (
                <li key={item.id} className="rounded-md bg-amber-50/70 px-2.5 py-1.5 font-medium">
                  {item.title}
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-xl border border-rose-200 bg-white p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-700">
              <FileSearch className="h-4 w-4" />
              Missing
            </span>
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
              {missingRequirements.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Not stated — to be confirmed.</p>
          <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
            {missingRequirements.length === 0 ? (
              <li className="italic text-slate-400">None missing.</li>
            ) : (
              missingRequirements.map((item) => (
                <li key={item.id} className="rounded-md bg-rose-50/70 px-2.5 py-1.5 font-medium">
                  {item.title}
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-xl border border-violet-200 bg-white p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-violet-700">
              <Lightbulb className="h-4 w-4" />
              AI Suggestions
            </span>
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800">
              {optionalSuggestions.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Isolated — NOT confirmed.</p>
          <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
            {optionalSuggestions.length === 0 ? (
              <li className="italic text-slate-400">No optional suggestions.</li>
            ) : (
              optionalSuggestions.map((item) => (
                <li key={item.id} className="rounded-md bg-violet-50/70 px-2.5 py-1.5 font-medium">
                  {item.title}
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      {/* Downgraded Audit Log (if any) */}
      {filteredCount > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            Firewall Enforcement Log ({filteredCount})
          </h3>
          <p className="mt-1 text-xs text-amber-800/80">
            These items were intercepted by backend evidence validation so unverified claims never appear as confirmed requirements.
          </p>
          <div className="mt-3 space-y-2.5">
            {report.downgradedItems.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-amber-200 bg-white p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{entry.originalTitle}</span>
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                    {entry.action === 'MOVED_TO_OPTIONAL_SUGGESTIONS'
                      ? 'Moved to Suggestions'
                      : 'Quote Stripped'}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{entry.reason}</p>
                {entry.attemptedEvidence && (
                  <p className="mt-1 italic text-slate-400">
                    Rejected quote: “{entry.attemptedEvidence}”
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strictly Isolated Optional Suggestions */}
      <div className="rounded-xl border border-dashed border-violet-300 bg-violet-50/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-violet-950">
              <Lightbulb className="h-4 w-4 text-violet-600" />
              Optional Suggestions – Not Confirmed by Client
            </h3>
            <p className="mt-0.5 text-xs text-violet-800/80">
              These are strictly optional ideas for discovery calls. Never commit to them without client approval.
            </p>
          </div>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-200">
            Not Confirmed
          </span>
        </div>

        {optionalSuggestions.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            No optional suggestions generated for this request.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {optionalSuggestions.map((sug) => (
              <div
                key={sug.id}
                className="rounded-lg border border-violet-200/80 bg-white p-4 shadow-soft"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{sug.title}</p>
                  <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">
                    {sug.source === 'firewall-downgraded' ? 'Firewall' : 'AI Idea'}
                  </span>
                </div>
                {sug.description && (
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {sug.description}
                  </p>
                )}
                {sug.note && (
                  <p className="mt-2 text-[11px] italic text-violet-700">{sug.note}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
