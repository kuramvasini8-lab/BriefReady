import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { LOADING_STEPS } from '../utils/constants';

export default function AnalysisLoader({ isReanalysis = false }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 1700);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-card sm:p-10">
      <div className="flex flex-col items-center text-center">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
          <ShieldCheck className="h-7 w-7" />
          <span className="absolute -inset-1.5 animate-ping rounded-2xl border border-indigo-400/40" style={{ animationDuration: '2.2s' }} />
        </div>
        <h2 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
          {isReanalysis ? 'Reanalysing updated request' : 'Reviewing your project request'}
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Gemini is extracting evidence-backed requirements and running the Assumption Firewall.
        </p>
      </div>

      <div className="mt-8 space-y-2.5">
        {LOADING_STEPS.map((step, idx) => {
          const done = idx < activeIndex;
          const active = idx === activeIndex;
          return (
            <div
              key={step}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-all duration-300 ${
                active
                  ? 'border-indigo-200 bg-indigo-50/70 font-medium text-indigo-900'
                  : done
                  ? 'border-emerald-100 bg-emerald-50/50 text-emerald-800'
                  : 'border-slate-100 bg-slate-50/50 text-slate-400'
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : active ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600" />
              ) : (
                <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300 mx-1" />
              )}
              <span>{step}</span>
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-center text-xs text-slate-400">
        Every confirmed item is verified verbatim against the original client text.
      </p>
    </div>
  );
}
