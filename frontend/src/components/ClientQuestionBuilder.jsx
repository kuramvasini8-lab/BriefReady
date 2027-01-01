import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Save,
  X,
  CheckSquare,
  Square,
  MessageSquareText,
} from 'lucide-react';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { formatQuestionsForClipboard } from '../utils/formatters';

const PRIORITY_META = {
  Critical: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    heading: 'Critical Questions',
    desc: 'Resolve these first before estimating cost or starting architecture.',
  },
  Important: {
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    heading: 'Important Questions',
    desc: 'Key workflow and content questions that prevent mid-project rework.',
  },
  Additional: {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    heading: 'Additional Questions',
    desc: 'Helpful clarifications to round out the final brief.',
  },
};

export default function ClientQuestionBuilder({
  questions = [],
  projectName = '',
  onChangeQuestions,
}) {
  const { copiedId, copy } = useCopyToClipboard();
  const [editingId, setEditingId] = useState(null);
  const [draftText, setDraftText] = useState('');
  const [showOnlyUnanswered, setShowOnlyUnanswered] = useState(false);

  const answeredCount = useMemo(
    () => questions.filter((q) => q.answered).length,
    [questions]
  );

  const handleToggleAnswered = (id) => {
    const next = questions.map((q) =>
      q.id === id ? { ...q, answered: !q.answered } : q
    );
    onChangeQuestions(next);
  };

  const handleStartEdit = (q) => {
    setEditingId(q.id);
    setDraftText(q.question);
  };

  const handleSaveEdit = (id) => {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    const next = questions.map((q) =>
      q.id === id ? { ...q, question: trimmed } : q
    );
    onChangeQuestions(next);
    setEditingId(null);
    setDraftText('');
  };

  const handleCopyAll = () => {
    const targetList = showOnlyUnanswered
      ? questions.filter((q) => !q.answered)
      : questions;
    copy(formatQuestionsForClipboard(targetList, projectName), 'all');
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Smart Client Question Builder
          </h2>
          <p className="text-sm text-slate-500">
            Tailored questions generated directly from unclear and missing requirements. Ready for WhatsApp or email.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowOnlyUnanswered((prev) => !prev)}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              showOnlyUnanswered
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {showOnlyUnanswered ? 'Showing Unanswered' : 'Filter Unanswered'}
          </button>

          <button
            type="button"
            onClick={handleCopyAll}
            disabled={questions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copiedId === 'all' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied All Questions
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy All Questions
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress strip */}
      <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-soft">
        <div className="flex items-center gap-2 font-medium text-slate-700">
          <MessageSquareText className="h-4 w-4 text-indigo-600" />
          <span>
            {answeredCount} of {questions.length} question{questions.length === 1 ? '' : 's'} marked answered
          </span>
        </div>
        <div className="hidden h-2 w-40 overflow-hidden rounded-full bg-slate-100 sm:block">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
            style={{
              width: `${questions.length ? Math.round((answeredCount / questions.length) * 100) : 0}%`,
            }}
          />
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">No clarification questions generated.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {['Critical', 'Important', 'Additional'].map((priority) => {
            const meta = PRIORITY_META[priority];
            const group = questions
              .filter((q) => q.priority === priority)
              .filter((q) => (showOnlyUnanswered ? !q.answered : true));

            if (group.length === 0) return null;

            return (
              <div key={priority} className="space-y-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${meta.badge}`}
                    >
                      {priority}
                    </span>
                    {meta.heading} ({group.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">{meta.desc}</p>
                </div>

                <div className="space-y-2.5">
                  {group.map((q) => {
                    const isEditing = editingId === q.id;
                    return (
                      <div
                        key={q.id}
                        className={`rounded-xl border bg-white p-4 shadow-soft transition ${
                          q.answered
                            ? 'border-emerald-200 bg-emerald-50/30'
                            : 'border-slate-200 hover:border-indigo-200'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleAnswered(q.id)}
                            className="mt-0.5 shrink-0 text-slate-400 transition hover:text-indigo-600"
                            aria-label={q.answered ? 'Mark as unanswered' : 'Mark as answered'}
                          >
                            {q.answered ? (
                              <CheckSquare className="h-5 w-5 text-emerald-600" />
                            ) : (
                              <Square className="h-5 w-5" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <div className="space-y-2">
                                <textarea
                                  rows={2}
                                  value={draftText}
                                  onChange={(e) => setDraftText(e.target.value)}
                                  className="w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                                />
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveEdit(q.id)}
                                    className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                                  >
                                    <Save className="h-3 w-3" />
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingId(null)}
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                  >
                                    <X className="h-3 w-3" />
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p
                                className={`text-sm font-medium leading-relaxed ${
                                  q.answered
                                    ? 'text-slate-500 line-through'
                                    : 'text-slate-900'
                                }`}
                              >
                                {q.question}
                              </p>
                            )}

                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                              <span>
                                <strong className="text-slate-600">Why ask:</strong> {q.reason}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                {q.relatedRequirement}
                              </span>
                            </div>
                          </div>

                          {!isEditing && (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(q)}
                                title="Edit question"
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => copy(q.question, q.id)}
                                title="Copy question"
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                              >
                                {copiedId === q.id ? (
                                  <Check className="h-4 w-4 text-emerald-600" />
                                ) : (
                                  <Copy className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
