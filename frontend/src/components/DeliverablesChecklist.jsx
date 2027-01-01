import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  ClipboardCheck,
  Info,
} from 'lucide-react';

const generateUniqueDeliverableId = (existingItems) => {
  const existingIds = new Set(existingItems.map((item) => item?.id));
  let candidate;
  do {
    const suffix =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().slice(0, 8)
        : Math.random().toString(36).slice(2, 10);
    candidate = `del-${Date.now()}-${suffix}`;
  } while (existingIds.has(candidate));
  return candidate;
};

export default function DeliverablesChecklist({
  items = [],
  onChangeItems,
  compact = false,
}) {
  const safeItems = useMemo(() => (Array.isArray(items) ? items : []), [items]);
  const [newTask, setNewTask] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  const stats = useMemo(() => {
    const total = safeItems.length;
    const completed = safeItems.filter((item) => item.completed).length;
    const remaining = total - completed;
    const percentage = total ? Math.round((completed / total) * 100) : 0;
    return { total, completed, remaining, percentage };
  }, [safeItems]);

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newTask.trim();
    if (!trimmed) return;
    const next = [
      ...safeItems,
      {
        id: generateUniqueDeliverableId(safeItems),
        title: trimmed,
        completed: false,
        status: 'To be confirmed',
      },
    ];
    onChangeItems?.(next);
    setNewTask('');
  };

  const handleToggle = (id) => {
    onChangeItems?.(
      safeItems.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleDelete = (id) => {
    onChangeItems?.(safeItems.filter((item) => item.id !== id));
  };

  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setEditText(item.title);
  };

  const handleSaveEdit = (id) => {
    const trimmed = editText.trim();
    if (!trimmed) return;
    onChangeItems?.(
      safeItems.map((item) => (item.id === id ? { ...item, title: trimmed } : item))
    );
    setEditingId(null);
    setEditText('');
  };

  return (
    <section className="space-y-4">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Deliverables Checklist
            </h2>
            <p className="text-sm text-slate-500">
              Track scope sign-off and planning steps interactively before development begins.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
            <ClipboardCheck className="h-3.5 w-3.5" />
            {stats.percentage}% Complete
          </span>
        </div>
      )}

      {/* Progress card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-4">
            <span className="font-bold text-slate-900">
              {stats.percentage}% complete
            </span>
            <span className="text-xs text-slate-500">
              {stats.completed} completed • {stats.remaining} remaining
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
            <Info className="h-3.5 w-3.5" />
            Unconfirmed items are not client commitments
          </span>
        </div>

        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-300"
            style={{ width: `${stats.percentage}%` }}
          />
        </div>

        {/* Add new item */}
        <form onSubmit={handleAdd} className="mt-4 flex gap-2">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleAdd(e);
              }
            }}
            placeholder="Add a deliverable or sign-off task..."
            aria-label="New deliverable"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="submit"
            disabled={!newTask.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        {/* Checklist rows */}
        <div className="mt-4 divide-y divide-slate-100">
          {safeItems.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No tasks yet. Add your first deliverable above.
            </p>
          ) : (
            safeItems.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 py-3 transition hover:bg-slate-50/50 rounded-lg px-2 -mx-2"
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(item.id)}
                    className="shrink-0 text-slate-400 transition hover:text-indigo-600"
                    aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {item.completed ? (
                      <CheckSquare className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Square className="h-5 w-5" />
                    )}
                  </button>

                  {isEditing ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveEdit(item.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        className="flex-1 rounded-md border border-indigo-300 bg-white px-2.5 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(item.id)}
                        className="rounded-md bg-indigo-600 p-1.5 text-white hover:bg-indigo-700"
                        title="Save task"
                      >
                        <Save className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
                        title="Cancel"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span
                        className={`flex-1 text-sm ${
                          item.completed
                            ? 'text-slate-400 line-through'
                            : 'font-medium text-slate-800'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`hidden rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline-flex ${
                          item.completed
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.completed ? 'Done' : item.status || 'To be confirmed'}
                      </span>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                          title="Edit task"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Delete task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
