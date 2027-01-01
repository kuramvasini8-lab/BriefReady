import React from 'react';

export default function Logo({ compact = false, light = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 shadow-sm ring-1 ring-indigo-500/20">
        <svg viewBox="0 0 36 36" fill="none" className="h-5 w-5" aria-hidden="true">
          <path
            d="M11 11.5h10a3 3 0 0 1 0 6h-10v-6Z"
            stroke="#fff"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M11 17.5h11a3.2 3.2 0 0 1 0 6.4H11v-6.4Z"
            stroke="#fff"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="m20.5 14.5 1.8 1.8 3.2-3.4"
            stroke="#A5F3FC"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={`text-[15px] font-bold tracking-tight ${
              light ? 'text-white' : 'text-slate-900'
            }`}
          >
            BriefReady
          </span>
          <span
            className={`text-[10px] font-medium tracking-wide ${
              light ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Project Brief Review
          </span>
        </span>
      )}
    </span>
  );
}
