import React, { useMemo } from 'react';
import { CheckCircle2, AlertTriangle, Sparkles, Quote } from 'lucide-react';
import { buildHighlightSegments } from '../utils/formatters';

export default function EvidenceViewer({
  originalRequest = '',
  confirmedRequirements = [],
  unclearRequirements = [],
  vagueTerms = [],
  selectedEvidenceId,
  onSelectEvidence,
}) {
  const spans = useMemo(() => {
    const collected = [];

    confirmedRequirements.forEach((item) => {
      if (item.evidenceSpan && item.evidenceVerified) {
        collected.push({
          id: item.id,
          type: 'confirmed',
          label: item.title,
          detail: item.description,
          evidence: item.evidence,
          start: item.evidenceSpan.start,
          end: item.evidenceSpan.end,
          priority: 3,
        });
      }
    });

    unclearRequirements.forEach((item) => {
      if (item.evidenceSpan && item.evidenceVerified) {
        collected.push({
          id: item.id,
          type: 'unclear',
          label: item.title,
          detail: item.whyUnclear,
          evidence: item.evidence,
          start: item.evidenceSpan.start,
          end: item.evidenceSpan.end,
          priority: 2,
        });
      }
    });

    vagueTerms.forEach((item) => {
      if (item.evidenceSpan && item.evidenceVerified) {
        collected.push({
          id: item.id,
          type: 'vague',
          label: `Vague term: "${item.term}"`,
          detail: item.reason,
          evidence: item.originalContext || item.term,
          start: item.evidenceSpan.start,
          end: item.evidenceSpan.end,
          priority: 1,
        });
      }
    });

    return collected;
  }, [confirmedRequirements, unclearRequirements, vagueTerms]);

  const segments = useMemo(
    () => buildHighlightSegments(originalRequest, spans),
    [originalRequest, spans]
  );

  const selectedItem = useMemo(() => {
    if (!selectedEvidenceId) return null;
    return spans.find((s) => s.id === selectedEvidenceId) || null;
  }, [spans, selectedEvidenceId]);

  const segmentStyle = (matches) => {
    if (!matches.length) return '';
    const isSelected = matches.some((m) => m.id === selectedEvidenceId);
    const hasConfirmed = matches.some((m) => m.type === 'confirmed');
    const hasUnclear = matches.some((m) => m.type === 'unclear');
    const hasVague = matches.some((m) => m.type === 'vague');

    if (isSelected) {
      return 'rounded px-0.5 bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-300 cursor-pointer transition';
    }
    if (hasConfirmed && hasUnclear) {
      return 'rounded px-0.5 bg-emerald-100/90 text-slate-900 border-b-2 border-amber-500 cursor-pointer hover:bg-emerald-200 transition';
    }
    if (hasConfirmed) {
      return 'rounded px-0.5 bg-emerald-100/90 text-emerald-950 border-b-2 border-emerald-400 cursor-pointer hover:bg-emerald-200 transition';
    }
    if (hasUnclear) {
      return 'rounded px-0.5 bg-amber-100/90 text-amber-950 border-b-2 border-amber-400 cursor-pointer hover:bg-amber-200 transition';
    }
    if (hasVague) {
      return 'rounded px-0.5 bg-violet-100/90 text-violet-950 border-b-2 border-dotted border-violet-500 cursor-pointer hover:bg-violet-200 transition';
    }
    return '';
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Original Request Evidence
          </h2>
          <p className="text-sm text-slate-500">
            Click any highlighted phrase or requirement card below to inspect exact supporting wording.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border-b-2 border-emerald-500 bg-emerald-100" />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border-b-2 border-amber-500 bg-amber-100" />
            Unclear
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border-b-2 border-dotted border-violet-500 bg-violet-100" />
            Vague Term
          </span>
        </div>
      </div>

      {/* Original client message panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-soft">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Quote className="h-3.5 w-3.5 text-indigo-600" />
          Verbatim Client Message
        </div>
        <p className="whitespace-pre-wrap text-[15px] leading-8 text-slate-800">
          {segments.map((seg, idx) => {
            if (!seg.matches.length) {
              return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
            }
            const targetId =
              seg.matches.find((m) => m.id === selectedEvidenceId)?.id ||
              seg.matches[0].id;
            return (
              <mark
                key={idx}
                role="button"
                tabIndex={0}
                onClick={() => onSelectEvidence?.(targetId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectEvidence?.(targetId);
                  }
                }}
                title={seg.matches.map((m) => m.label).join(' • ')}
                className={segmentStyle(seg.matches)}
              >
                {seg.text}
              </mark>
            );
          })}
        </p>

        {selectedItem && (
          <div className="mt-5 flex flex-col justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-start">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                  {selectedItem.type}
                </span>
                <span className="text-sm font-semibold text-indigo-950">
                  {selectedItem.label}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-indigo-900/80">
                {selectedItem.detail}
              </p>
              <p className="mt-1.5 text-xs italic text-slate-700">
                Matched quote: “{selectedItem.evidence}”
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectEvidence?.(null)}
              className="self-start rounded-md px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Interactive index list */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-soft">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Confirmed Quotes ({confirmedRequirements.length})
          </h3>
          <div className="mt-3 space-y-2">
            {confirmedRequirements.length === 0 ? (
              <p className="text-xs text-slate-400">No verified confirmed quotes.</p>
            ) : (
              confirmedRequirements.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectEvidence?.(item.id)}
                  className={`w-full rounded-lg border p-2.5 text-left transition ${
                    selectedEvidenceId === item.id
                      ? 'border-emerald-400 bg-emerald-50 ring-1 ring-emerald-200'
                      : 'border-slate-100 bg-slate-50/70 hover:border-emerald-200'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-0.5 text-[11px] italic text-slate-600 line-clamp-2">
                    “{item.evidence}”
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-soft">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            Unclear Quotes ({unclearRequirements.filter((u) => u.evidenceVerified).length})
          </h3>
          <div className="mt-3 space-y-2">
            {unclearRequirements.filter((u) => u.evidenceVerified).length === 0 ? (
              <p className="text-xs text-slate-400">No verified unclear phrases.</p>
            ) : (
              unclearRequirements
                .filter((u) => u.evidenceVerified)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectEvidence?.(item.id)}
                    className={`w-full rounded-lg border p-2.5 text-left transition ${
                      selectedEvidenceId === item.id
                        ? 'border-amber-400 bg-amber-50 ring-1 ring-amber-200'
                        : 'border-slate-100 bg-slate-50/70 hover:border-amber-200'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-[11px] italic text-slate-600 line-clamp-2">
                      “{item.evidence}”
                    </p>
                  </button>
                ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-soft">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-violet-700">
            <Sparkles className="h-3.5 w-3.5" />
            Vague Terms ({vagueTerms.length})
          </h3>
          <div className="mt-3 space-y-2">
            {vagueTerms.length === 0 ? (
              <p className="text-xs text-slate-400">No vague terms detected.</p>
            ) : (
              vagueTerms.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectEvidence?.(item.id)}
                  className={`w-full rounded-lg border p-2.5 text-left transition ${
                    selectedEvidenceId === item.id
                      ? 'border-violet-400 bg-violet-50 ring-1 ring-violet-200'
                      : 'border-slate-100 bg-slate-50/70 hover:border-violet-200'
                  }`}
                >
                  <p className="text-xs font-semibold text-violet-800">“{item.term}”</p>
                  <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                    {item.reason}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
