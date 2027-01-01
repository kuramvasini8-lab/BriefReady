import React from 'react';
import { AlertCircle, RefreshCw, KeyRound, WifiOff } from 'lucide-react';

export default function ErrorMessage({
  title = 'Something went wrong',
  message,
  code,
  onRetry,
  onDismiss,
}) {
  const isApiKeyIssue = code === 'MISSING_API_KEY' || code === 'INVALID_API_KEY';
  const isNetworkIssue = code === 'NETWORK_ERROR';

  const Icon = isApiKeyIssue ? KeyRound : isNetworkIssue ? WifiOff : AlertCircle;

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50/80 p-5 text-slate-800 shadow-sm"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-rose-900">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-rose-800/90">{message}</p>

          {isApiKeyIssue && (
            <div className="mt-3 rounded-lg border border-rose-200/80 bg-white/80 p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Quick setup tip:</p>
              <p className="mt-1">
                Copy <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">backend/.env.example</code> to{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">backend/.env</code>, set{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">GEMINI_API_KEY</code>, and restart the backend server.
              </p>
            </div>
          )}

          {(onRetry || onDismiss) && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Analysis
                </button>
              )}
              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
