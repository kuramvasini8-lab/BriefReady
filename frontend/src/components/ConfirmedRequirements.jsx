import React from 'react';
import { CheckCircle2, Quote, ShieldCheck, ArrowRight } from 'lucide-react';

export default function ConfirmedRequirements({
  items = [],
  selectedEvidenceId,
  onViewEvidence,
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Confirmed Requirements
          </h2>
          <p className="text-sm text-slate-500">
            Explicitly supported by verbatim quotations in the original client request.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" />
          {items.length} Verified
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No confirmed requirements could be verified directly from the client request.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Under the Assumption Firewall, items without verbatim supporting text are excluded from Confirmed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.map((item) => {
            const isSelected = selectedEvidenceId === item.id;
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 shadow-soft transition ${
                  isSelected
                    ? 'border-emerald-400 ring-2 ring-emerald-100'
                    : 'border-slate-200 hover:border-emerald-200'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      Confirmed
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {item.category || 'Functional'}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>

                  <div className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                      <Quote className="h-3 w-3" />
                      Original Evidence
                    </p>
                    <p className="mt-1 text-sm italic text-slate-800">
                      “{item.evidence}”
                    </p>
                  </div>
                </div>

                {onViewEvidence && (
                  <button
                    type="button"
                    onClick={() => onViewEvidence(item.id)}
                    className="mt-4 inline-flex items-center gap-1 self-start text-xs font-semibold text-emerald-700 transition hover:text-emerald-800"
                  >
                    Highlight in original request
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
