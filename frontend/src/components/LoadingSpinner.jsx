import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ size = 'md', label = '' }) {
  const sizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';

  return (
    <span className="inline-flex items-center gap-2 text-slate-600">
      <Loader2 className={`${sizeClass} animate-spin text-indigo-600`} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </span>
  );
}
