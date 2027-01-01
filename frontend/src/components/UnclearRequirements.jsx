import React from 'react';
import { AlertTriangle, Quote, ArrowRight, Info } from 'lucide-react';

export default function UnclearRequirements({
  items = [],
  selectedEvidenceId,
  onViewEvidence,
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Unclear Requirements
          </h2>
          <p className="text-sm text-slate-500">
            Details mentioned by the client that lack clear criteria, metrics, or references.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
          <AlertTriangle className="h-3.5 w-3.5" />
          {items.length} To Clarify
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No unclear requirements flagged.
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
                    ? 'border-amber-400 ring-2 ring-amber-100'
                    : 'border-slate-200 hover:border-amber-200'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800 ring-1 ring-inset ring-amber-200">
                      <AlertTriangle className="h-3 w-3" />
                      Unclear
                    </span>
                    <span className="text-[11px] font-medium text-amber-700">
                      To be confirmed
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>

                  {item.evidence ? (
                    <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50/50 p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                        <Quote className="h-3 w-3" />
                        Original Evidence
                      </p>
                      <p className="mt-1 text-sm italic text-slate-800">
                        “{item.evidence}”
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                      <Info className="h-3.5 w-3.5 shrink-0" />
                      No verbatim phrase matched in the original request.
                    </div>
                  )}

                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Why unclear
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {item.whyUnclear}
                    </p>
                  </div>
                </div>

                {item.evidence && onViewEvidence && (
                  <button
                    type="button"
                    onClick={() => onViewEvidence(item.id)}
                    className="mt-4 inline-flex items-center gap-1 self-start text-xs font-semibold text-amber-700 transition hover:text-amber-800"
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
