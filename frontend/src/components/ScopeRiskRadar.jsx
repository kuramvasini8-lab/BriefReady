import React, { useMemo, useState } from 'react';
import { ShieldAlert, AlertTriangle, Info, Compass } from 'lucide-react';

const PRIORITY_STYLES = {
  High: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    border: 'border-rose-200/80 hover:border-rose-300',
    bar: 'bg-rose-500',
    stroke: '#F43F5E',
    icon: ShieldAlert,
    label: 'High Priority',
  },
  Medium: {
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    border: 'border-amber-200/80 hover:border-amber-300',
    bar: 'bg-amber-500',
    stroke: '#F59E0B',
    icon: AlertTriangle,
    label: 'Medium Priority',
  },
  Low: {
    badge: 'bg-sky-50 text-sky-700 ring-sky-200',
    border: 'border-sky-200/80 hover:border-sky-300',
    bar: 'bg-sky-500',
    stroke: '#0EA5E9',
    icon: Info,
    label: 'Low Priority',
  },
};

export default function ScopeRiskRadar({ risks = [], compact = false }) {
  const [filter, setFilter] = useState('All');

  const counts = useMemo(() => {
    const high = risks.filter((r) => r.priority === 'High').length;
    const medium = risks.filter((r) => r.priority === 'Medium').length;
    const low = risks.filter((r) => r.priority === 'Low').length;
    return { high, medium, low, total: risks.length };
  }, [risks]);

  const filteredRisks = useMemo(() => {
    if (filter === 'All') return risks;
    return risks.filter((r) => r.priority === filter);
  }, [risks, filter]);

  // SVG Donut ring geometry
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const highArc = counts.total ? (counts.high / counts.total) * circumference : 0;
  const medArc = counts.total ? (counts.medium / counts.total) * circumference : 0;
  const lowArc = counts.total ? (counts.low / counts.total) * circumference : 0;

  return (
    <section className="space-y-5">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Scope Risk Radar
            </h2>
            <p className="text-sm text-slate-500">
              Potential risks from missing or ambiguous details — framed as risks, never fabricated guarantees.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            <Compass className="h-3.5 w-3.5 text-indigo-600" />
            {counts.total} Risk{counts.total === 1 ? '' : 's'} Tracked
          </span>
        </div>
      )}

      {/* Visual Risk Summary */}
      <div className="grid grid-cols-1 gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-soft lg:grid-cols-[200px_1fr]">
        <div className="flex items-center justify-center">
          <div className="relative flex h-28 w-28 items-center justify-center">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth="11"
              />
              {counts.high > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth="11"
                  strokeDasharray={`${highArc} ${circumference}`}
                  strokeDashoffset={0}
                />
              )}
              {counts.medium > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="11"
                  strokeDasharray={`${medArc} ${circumference}`}
                  strokeDashoffset={-highArc}
                />
              )}
              {counts.low > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="11"
                  strokeDasharray={`${lowArc} ${circumference}`}
                  strokeDashoffset={-(highArc + medArc)}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-slate-900">{counts.total}</span>
              <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                Risks
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center space-y-3.5">
          {[
            { key: 'High', count: counts.high, desc: 'May significantly affect functionality, budget, or delivery.' },
            { key: 'Medium', count: counts.medium, desc: 'May cause rework or affect planning.' },
            { key: 'Low', count: counts.low, desc: 'Useful details, lower initial planning risk.' },
          ].map((row) => {
            const pct = counts.total ? Math.round((row.count / counts.total) * 100) : 0;
            const style = PRIORITY_STYLES[row.key];
            return (
              <div key={row.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {style.label}
                    {!compact && (
                      <span className="ml-2 font-normal text-slate-500">{row.desc}</span>
                    )}
                  </span>
                  <span className="font-bold text-slate-900">
                    {row.count} ({pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!compact && (
        <>
          {/* Filter pills */}
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'High', 'Medium', 'Low'].map((level) => {
              const active = filter === level;
              const levelCount =
                level === 'All'
                  ? counts.total
                  : level === 'High'
                  ? counts.high
                  : level === 'Medium'
                  ? counts.medium
                  : counts.low;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setFilter(level)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {level} ({levelCount})
                </button>
              );
            })}
          </div>

          {filteredRisks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                No risks match the selected priority filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredRisks.map((risk) => {
                const style = PRIORITY_STYLES[risk.priority] || PRIORITY_STYLES.Medium;
                const Icon = style.icon;
                return (
                  <article
                    key={risk.id}
                    className={`rounded-xl border bg-white p-5 shadow-soft transition ${style.border}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${style.badge}`}
                      >
                        <Icon className="h-3 w-3" />
                        {risk.priority} Priority
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {risk.relatedRequirement || 'General scope'}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-semibold text-slate-900">
                      {risk.title}
                    </h3>
                    {risk.description && (
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {risk.description}
                      </p>
                    )}

                    <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5 text-xs">
                      <div>
                        <span className="font-semibold uppercase tracking-wide text-slate-500">
                          Why it matters / Potential impact
                        </span>
                        <p className="mt-0.5 text-sm text-slate-700">{risk.impact}</p>
                      </div>
                      <div className="rounded-lg bg-slate-50 p-3">
                        <span className="font-semibold uppercase tracking-wide text-indigo-600">
                          Recommended clarification
                        </span>
                        <p className="mt-0.5 text-sm text-slate-700">
                          {risk.recommendedClarification}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
