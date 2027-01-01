import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eraser,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AnalysisLoader from '../components/AnalysisLoader';
import ErrorMessage from '../components/ErrorMessage';
import {
  INPUT_LIMITS,
  PROJECT_CATEGORIES,
  SAMPLE_REQUEST,
} from '../utils/constants';
import { analyzeProjectRequest, checkBackendHealth } from '../services/api';

export default function ProjectInput({
  draftInput,
  setDraftInput,
  onAnalysisComplete,
}) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [validationError, setValidationError] = useState('');
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let active = true;
    checkBackendHealth().then((status) => {
      if (active) setHealth(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const charCount = draftInput.clientRequest.length;
  const nearLimit = charCount > INPUT_LIMITS.maxChars * 0.9;

  const handleLoadSample = () => {
    setDraftInput({
      projectName: SAMPLE_REQUEST.projectName,
      category: SAMPLE_REQUEST.category,
      clientRequest: SAMPLE_REQUEST.clientRequest,
    });
    setValidationError('');
    setError(null);
  };

  const handleClear = () => {
    setDraftInput({
      projectName: '',
      category: 'Website',
      clientRequest: '',
    });
    setValidationError('');
    setError(null);
  };

  const runAnalysis = async () => {
    const trimmed = draftInput.clientRequest.trim();
    if (!trimmed) {
      setValidationError('Please paste the original client project request before analysing.');
      return;
    }
    if (trimmed.length < INPUT_LIMITS.minChars) {
      setValidationError(
        `Please enter at least ${INPUT_LIMITS.minChars} characters for a meaningful analysis.`
      );
      return;
    }
    if (trimmed.length > INPUT_LIMITS.maxChars) {
      setValidationError(
        `Request exceeds the maximum limit of ${INPUT_LIMITS.maxChars.toLocaleString()} characters.`
      );
      return;
    }

    setValidationError('');
    setError(null);
    setLoading(true);

    try {
      const data = await analyzeProjectRequest({
        projectName: draftInput.projectName.trim(),
        category: draftInput.category,
        clientRequest: trimmed,
      });
      onAnalysisComplete(data);
      navigate('/dashboard');
    } catch (err) {
      setError({
        title:
          err.code === 'MISSING_API_KEY'
            ? 'Gemini API Key Required'
            : err.code === 'NETWORK_ERROR'
            ? 'Backend Server Unreachable'
            : 'Analysis Failed',
        message: err.message || 'Unable to analyse the project request right now.',
        code: err.code,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runAnalysis();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="py-8">
            <AnalysisLoader />
          </div>
        ) : (
          <>
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Assumption Firewall Enabled
              </div>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Let’s Understand Your Project.
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Paste the project request received from your client. BriefReady will
                identify what is clear and what needs clarification.
              </p>

              {/* Live Backend & AI status pill */}
              {health && (
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 shadow-soft">
                  {health.online && health.aiConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      <span>
                        API online · Gemini ready ({health.model})
                      </span>
                    </>
                  ) : health.online && !health.aiConfigured ? (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                      <span>
                        API online · Add GEMINI_API_KEY in backend/.env to enable AI
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
                      <span>Backend offline · Start backend server on port 5000</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {error && (
              <div className="mt-8">
                <ErrorMessage
                  title={error.title}
                  message={error.message}
                  code={error.code}
                  onRetry={runAnalysis}
                  onDismiss={() => setError(null)}
                />
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="projectName"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Project Name <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="projectName"
                    type="text"
                    maxLength={INPUT_LIMITS.maxProjectName}
                    value={draftInput.projectName}
                    onChange={(e) =>
                      setDraftInput((prev) => ({ ...prev, projectName: e.target.value }))
                    }
                    placeholder="e.g., Horizon E-Commerce Store"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="category"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Project Category
                  </label>
                  <select
                    id="category"
                    value={draftInput.category}
                    onChange={(e) =>
                      setDraftInput((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="clientRequest"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Original Client Request
                  </label>
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Try Sample Request
                  </button>
                </div>

                <textarea
                  id="clientRequest"
                  rows={8}
                  value={draftInput.clientRequest}
                  onChange={(e) => {
                    setDraftInput((prev) => ({
                      ...prev,
                      clientRequest: e.target.value,
                    }));
                    if (validationError) setValidationError('');
                  }}
                  placeholder="Example: I need a modern e-commerce website where customers can browse products, add them to cart and purchase products..."
                  className={`mt-2 w-full resize-y rounded-xl border bg-slate-50/70 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${
                    validationError
                      ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                      : 'border-slate-200 focus:border-indigo-400 focus:ring-indigo-100'
                  }`}
                />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  {validationError ? (
                    <p className="font-medium text-rose-600">{validationError}</p>
                  ) : (
                    <p className="text-slate-500">
                      Paste verbatim text from WhatsApp, email, or chat for accurate evidence verification.
                    </p>
                  )}
                  <span
                    className={`font-mono font-medium ${
                      charCount > INPUT_LIMITS.maxChars
                        ? 'text-rose-600'
                        : nearLimit
                        ? 'text-amber-600'
                        : 'text-slate-400'
                    }`}
                  >
                    {charCount.toLocaleString()} / {INPUT_LIMITS.maxChars.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="mt-7 flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <Eraser className="h-4 w-4" />
                  Clear
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-violet-700"
                >
                  Analyse Project
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Quick reminder strip */}
            <div className="mt-6 grid grid-cols-1 gap-3 text-xs text-slate-600 sm:grid-cols-3">
              {[
                {
                  title: 'Verbatim Evidence',
                  text: 'Only sentences present in your original message become Confirmed.',
                },
                {
                  title: 'Risk Prioritisation',
                  text: 'High, Medium, and Low risks generated from real project gaps.',
                },
                {
                  title: 'No Keys in Browser',
                  text: 'All Gemini API calls execute securely on the Express backend.',
                },
              ].map((tip) => (
                <div
                  key={tip.title}
                  className="rounded-xl border border-slate-200/80 bg-white/80 p-3.5"
                >
                  <p className="font-semibold text-slate-800">{tip.title}</p>
                  <p className="mt-0.5 leading-relaxed text-slate-500">{tip.text}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
