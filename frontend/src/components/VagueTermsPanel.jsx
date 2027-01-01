import React from 'react';
import { Sparkles } from 'lucide-react';

export default function VagueTermsPanel({ items = [], onHighlight }) {
  if (!items.length) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Vague Expressions Detected
          </h3>
        </div>
        <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-200">
          {items.length} flagged
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onHighlight?.(item.id)}
            className="rounded-lg border border-violet-100 bg-violet-50/40 p-3.5 text-left transition hover:border-violet-300 hover:bg-violet-50/70"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">
                “{item.term}”
              </span>
              {item.originalContext && item.originalContext !== item.term && (
                <span className="truncate text-[11px] text-slate-500">
                  in “{item.originalContext}”
                </span>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {item.reason}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
