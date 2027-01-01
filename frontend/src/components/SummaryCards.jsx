import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  ShieldAlert,
  ArrowUpRight,
} from 'lucide-react';

export default function SummaryCards({ summary, onNavigate }) {
  const cards = [
    {
      id: 'confirmed',
      label: 'Confirmed Requirements',
      value: summary.confirmedCount ?? 0,
      helper: 'Verified with exact quote',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
      accent: 'hover:border-emerald-300',
    },
    {
      id: 'unclear',
      label: 'Unclear Requirements',
      value: summary.unclearCount ?? 0,
      helper: 'Need measurable criteria',
      icon: AlertTriangle,
      iconBg: 'bg-amber-50 text-amber-600 ring-amber-200/70',
      accent: 'hover:border-amber-300',
    },
    {
      id: 'missing',
      label: 'Missing Requirements',
      value: summary.missingCount ?? 0,
      helper: 'Not mentioned by client',
      icon: FileSearch,
      iconBg: 'bg-indigo-50 text-indigo-600 ring-indigo-200/70',
      accent: 'hover:border-indigo-300',
    },
    {
      id: 'risks',
      label: 'High-Priority Risks',
      value: summary.highRiskCount ?? 0,
      helper: `${summary.totalRisks ?? 0} total risk(s) identified`,
      icon: ShieldAlert,
      iconBg: 'bg-rose-50 text-rose-600 ring-rose-200/70',
      accent: 'hover:border-rose-300',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onNavigate?.(card.id)}
            className={`group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left shadow-soft transition ${card.accent} hover:shadow-card`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-inset ${card.iconBg}`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-600" />
            </div>
            <div className="mt-4">
              <p className="text-3xl font-bold tracking-tight text-slate-900">
                {card.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                {card.label}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{card.helper}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
