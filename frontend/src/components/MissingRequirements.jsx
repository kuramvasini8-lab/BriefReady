import React from 'react';
import { FileSearch, AlertCircle } from 'lucide-react';

export default function MissingRequirements({ items = [] }) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Missing Requirements
          </h2>
          <p className="text-sm text-slate-500">
            Important decisions absent from the client request that should be confirmed before development.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
          <FileSearch className="h-3.5 w-3.5" />
          {items.length} Missing
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No critical missing requirements identified.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft transition hover:border-indigo-200"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-700 ring-1 ring-inset ring-rose-200">
                  <AlertCircle className="h-3 w-3" />
                  Missing
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  To be confirmed with client
                </span>
              </div>

              <h3 className="mt-3 text-base font-semibold text-slate-900">
                {item.title}
              </h3>
              {item.description && (
                <p className="mt-1 text-sm text-slate-600">{item.description}</p>
              )}

              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Why it matters
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-700">
                    {item.whyItMatters}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-600">
                    Potential impact
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-700">
                    {item.potentialImpact}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
