import React, { useState } from 'react';
import { FileDown, FileText, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export default function BriefExport({ session }) {
  const [exporting, setExporting] = useState(null); // 'pdf' | 'docx' | null
  const [feedback, setFeedback] = useState(null); // { type, message }

  const disabled = !session || (!session.projectBrief && !session.analysis);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleExportPDF = async () => {
    if (disabled) return;
    setExporting('pdf');
    setFeedback(null);
    try {
      const { exportBriefToPDF } = await import('../utils/pdfExport');
      const { filename } = exportBriefToPDF(session);
      showFeedback('success', `Downloaded ${filename}`);
    } catch (err) {
      showFeedback('error', err?.message || 'Unable to export PDF. Please try again.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportDOCX = async () => {
    if (disabled) return;
    setExporting('docx');
    setFeedback(null);
    try {
      const { exportBriefToDOCX } = await import('../utils/docxExport');
      const { filename } = await exportBriefToDOCX(session);
      showFeedback('success', `Downloaded ${filename}`);
    } catch (err) {
      showFeedback('error', err?.message || 'Unable to export DOCX. Please try again.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleExportPDF}
        disabled={disabled || exporting !== null}
        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {exporting === 'pdf' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <FileDown className="h-3.5 w-3.5" />
        )}
        Download PDF
      </button>

      <button
        type="button"
        onClick={handleExportDOCX}
        disabled={disabled || exporting !== null}
        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {exporting === 'docx' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <FileText className="h-3.5 w-3.5" />
        )}
        Download DOCX
      </button>

      {feedback && (
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <AlertCircle className="h-3 w-3" />
          )}
          {feedback.message}
        </span>
      )}
    </div>
  );
}
