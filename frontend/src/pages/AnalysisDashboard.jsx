import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Menu,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  X,
  FileText,
  Sparkles,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import SummaryCards from '../components/SummaryCards';
import ConfirmedRequirements from '../components/ConfirmedRequirements';
import UnclearRequirements from '../components/UnclearRequirements';
import MissingRequirements from '../components/MissingRequirements';
import VagueTermsPanel from '../components/VagueTermsPanel';
import EvidenceViewer from '../components/EvidenceViewer';
import AssumptionFirewall from '../components/AssumptionFirewall';
import ScopeRiskRadar from '../components/ScopeRiskRadar';
import ClientQuestionBuilder from '../components/ClientQuestionBuilder';
import ProjectBriefEditor from '../components/ProjectBriefEditor';
import DeliverablesChecklist from '../components/DeliverablesChecklist';
import ProjectHistory from '../components/ProjectHistory';
import ScopeChangeDetector from '../components/ScopeChangeDetector';
import ApprovalWorkflow from '../components/ApprovalWorkflow';
import AnalysisLoader from '../components/AnalysisLoader';
import ErrorMessage from '../components/ErrorMessage';
import { DASHBOARD_TABS, INPUT_LIMITS } from '../utils/constants';
import { computeBriefMarkdown, formatDateTime } from '../utils/formatters';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { reanalyzeProjectRequest } from '../services/api';

export default function AnalysisDashboard({
  workspace,
  activeProject,
  activeVersion,
  session,
  onAnalysisComplete,
  onSaveNewVersion,
  onSelectProjectVersion,
  onDeleteVersion,
  onUpdateQuestions,
  onUpdateDeliverables,
  onUpdateBrief,
  onUpdateApproval,
  onRecordScopeChangeReport,
  onUpdateScopeChangeDecision,
  onApplyAcceptedScopeChanges,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState(null);
  const [reanalyzeOpen, setReanalyzeOpen] = useState(false);
  const [updatedRequest, setUpdatedRequest] = useState('');
  const [reanalyzing, setReanalyzing] = useState(false);
  const [reanalyzeError, setReanalyzeError] = useState(null);
  const { copy, copiedId } = useCopyToClipboard();

  const deliverables = session?.analysis?.deliverables || [];
  const deliverablesPct = useMemo(() => {
    if (!deliverables.length) return '';
    const done = deliverables.filter((d) => d.completed).length;
    return `${Math.round((done / deliverables.length) * 100)}%`;
  }, [deliverables]);

  if (!session || !session.analysis) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <FileText className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            No active project analysis yet
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Paste a client project request to generate your evidence-based analysis dashboard, risk radar, questions, and editable brief.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              to="/analyze"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700"
            >
              Analyse a Project
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { analysis } = session;
  const summary = analysis.summary || {};
  const firewall = analysis.assumptionFirewallReport || {};

  const approvalStatus = session?.approval?.status || 'Draft';
  const latestScopeChangesCount =
    session?.scopeChangeReports?.[0]?.changes?.filter((c) => c.decision === 'Pending')?.length || 0;

  const sidebarCounts = {
    confirmed: summary.confirmedCount ?? analysis.confirmedRequirements?.length ?? 0,
    unclear: summary.unclearCount ?? analysis.unclearRequirements?.length ?? 0,
    missing: summary.missingCount ?? analysis.missingRequirements?.length ?? 0,
    highRisks: summary.highRiskCount ?? 0,
    questions: analysis.clarificationQuestions?.length ?? 0,
    deliverablesProgress: deliverablesPct,
    scopeChanges: latestScopeChangesCount,
    approvalStatus,
    approvalBadge: approvalStatus === 'Approved' ? '✓' : '',
    versionsCount: activeProject?.versions?.length || 1,
  };

  const handleViewEvidence = (id) => {
    setSelectedEvidenceId(id);
    setActiveTab('evidence');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReanalyzeModal = () => {
    setUpdatedRequest(session.originalRequest || '');
    setReanalyzeError(null);
    setReanalyzeOpen(true);
  };

  const handleReanalyze = async (e) => {
    e?.preventDefault();
    const trimmed = updatedRequest.trim();
    if (trimmed.length < INPUT_LIMITS.minChars) {
      setReanalyzeError({
        title: 'Input too short',
        message: `Please enter at least ${INPUT_LIMITS.minChars} characters to reanalyse.`,
      });
      return;
    }

    setReanalyzing(true);
    setReanalyzeError(null);
    try {
      const next = await reanalyzeProjectRequest({
        projectName: session.projectName,
        category: session.category,
        originalRequest: session.originalRequest,
        updatedRequest: trimmed,
        previousAnalysis: session.analysis,
      });
      onAnalysisComplete(next, {
        asNewVersion: true,
        label: 'Updated client requirements',
      });
      setReanalyzeOpen(false);
      setSelectedEvidenceId(null);
      setActiveTab('overview');
    } catch (err) {
      setReanalyzeError({
        title: 'Re-analysis Failed',
        message: err.message || 'Unable to reanalyse right now.',
        code: err.code,
      });
    } finally {
      setReanalyzing(false);
    }
  };

  const handleQuickCopyBrief = () => {
    const text =
      session.projectBriefMarkdown || computeBriefMarkdown(session.projectBrief);
    copy(text, 'topbar-brief');
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        counts={sidebarCounts}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Dashboard Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                    {session.projectName}
                  </h1>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {session.category}
                  </span>
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    v{session.versionNumber || 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('approval')}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset transition ${
                      approvalStatus === 'Approved'
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                        : approvalStatus === 'Pending Review'
                        ? 'bg-indigo-50 text-indigo-700 ring-indigo-200'
                        : approvalStatus === 'Changes Requested'
                        ? 'bg-amber-50 text-amber-800 ring-amber-200'
                        : 'bg-slate-100 text-slate-700 ring-slate-200'
                    }`}
                  >
                    {approvalStatus}
                  </button>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                      firewall.firewallStatus === 'ITEMS_FILTERED'
                        ? 'bg-amber-50 text-amber-800 ring-amber-200'
                        : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {firewall.firewallStatus === 'ITEMS_FILTERED'
                      ? 'Firewall Filtered'
                      : 'Verified Analysis'}
                  </span>
                </div>
                {session.analyzedAt && (
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Analysed {formatDateTime(session.analyzedAt)}
                    {session.modelUsed ? ` · ${session.modelUsed}` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openReanalyzeModal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reanalyse</span>
              </button>

              <button
                type="button"
                onClick={handleQuickCopyBrief}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {copiedId === 'topbar-brief' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Copy Brief</span>
                  </>
                )}
              </button>

              <Link
                to="/analyze"
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-violet-700"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                New Analysis
              </Link>
            </div>
          </div>

          {/* Scrollable mobile tabs */}
          <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
            {DASHBOARD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {/* Main workspace content */}
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {/* Changes banner after reanalysis */}
          {session.changesSummary && activeTab === 'overview' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Re-analysis complete — delta vs. previous version:
              </span>
              <div className="flex flex-wrap gap-3 font-medium">
                <span>Confirmed: {session.changesSummary.confirmedDelta >= 0 ? `+${session.changesSummary.confirmedDelta}` : session.changesSummary.confirmedDelta}</span>
                <span>Unclear: {session.changesSummary.unclearDelta >= 0 ? `+${session.changesSummary.unclearDelta}` : session.changesSummary.unclearDelta}</span>
                <span>Missing: {session.changesSummary.missingDelta >= 0 ? `+${session.changesSummary.missingDelta}` : session.changesSummary.missingDelta}</span>
                <span>High Risks: {session.changesSummary.highRiskDelta >= 0 ? `+${session.changesSummary.highRiskDelta}` : session.changesSummary.highRiskDelta}</span>
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <>
              <SummaryCards summary={summary} onNavigate={setActiveTab} />

              {/* Executive Overview Card */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-soft">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    Project Overview
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('brief')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Open Editable Brief
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {analysis.projectOverview}
                </p>

                {analysis.projectObjectives?.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Stated Objectives
                    </p>
                    <ul className="mt-2 grid grid-cols-1 gap-1.5 text-sm text-slate-700 sm:grid-cols-2">
                      {analysis.projectObjectives.map((obj, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Snapshot: Risk Radar + Vague Terms */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Scope Risk Radar Summary
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('risks')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      View all risks →
                    </button>
                  </div>
                  <ScopeRiskRadar risks={analysis.risks || []} compact />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Quick Actions
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      {
                        tab: 'evidence',
                        title: 'Inspect Original Evidence',
                        desc: 'Highlighted client wording linked to every requirement.',
                      },
                      {
                        tab: 'firewall',
                        title: 'Review Assumption Firewall',
                        desc: `${analysis.optionalSuggestions?.length || 0} isolated suggestion(s) kept out of Confirmed.`,
                      },
                      {
                        tab: 'questions',
                        title: 'Client Questions',
                        desc: `${summary.criticalQuestions || 0} critical question(s) ready to copy and send.`,
                      },
                      {
                        tab: 'deliverables',
                        title: 'Deliverables Checklist',
                        desc: deliverablesPct ? `${deliverablesPct} complete — edit & track sign-off.` : 'Track scope approval tasks.',
                      },
                    ].map((action) => (
                      <button
                        key={action.tab}
                        type="button"
                        onClick={() => setActiveTab(action.tab)}
                        className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-soft transition hover:border-indigo-300 hover:shadow-card"
                      >
                        <p className="text-sm font-bold text-slate-900">{action.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {action.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <VagueTermsPanel
                items={analysis.vagueTerms || []}
                onHighlight={handleViewEvidence}
              />

              <ConfirmedRequirements
                items={analysis.confirmedRequirements || []}
                selectedEvidenceId={selectedEvidenceId}
                onViewEvidence={handleViewEvidence}
              />

              <UnclearRequirements
                items={analysis.unclearRequirements || []}
                selectedEvidenceId={selectedEvidenceId}
                onViewEvidence={handleViewEvidence}
              />

              <MissingRequirements items={analysis.missingRequirements || []} />

              {/* Strict isolated suggestions reminder on overview too */}
              {analysis.optionalSuggestions?.length > 0 && (
                <div className="rounded-xl border border-dashed border-violet-300 bg-violet-50/40 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-violet-950">
                      Optional Suggestions – Not Confirmed by Client ({analysis.optionalSuggestions.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('firewall')}
                      className="text-xs font-semibold text-violet-700 hover:underline"
                    >
                      Open Assumption Firewall →
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-violet-800/80">
                    Kept strictly separate from confirmed requirements to protect against unintended scope commitments.
                  </p>
                </div>
              )}
            </>
          )}

          {activeTab === 'confirmed' && (
            <ConfirmedRequirements
              items={analysis.confirmedRequirements || []}
              selectedEvidenceId={selectedEvidenceId}
              onViewEvidence={handleViewEvidence}
            />
          )}

          {activeTab === 'unclear' && (
            <div className="space-y-6">
              <UnclearRequirements
                items={analysis.unclearRequirements || []}
                selectedEvidenceId={selectedEvidenceId}
                onViewEvidence={handleViewEvidence}
              />
              <VagueTermsPanel
                items={analysis.vagueTerms || []}
                onHighlight={handleViewEvidence}
              />
            </div>
          )}

          {activeTab === 'missing' && (
            <MissingRequirements items={analysis.missingRequirements || []} />
          )}

          {activeTab === 'evidence' && (
            <EvidenceViewer
              originalRequest={session.originalRequest}
              confirmedRequirements={analysis.confirmedRequirements || []}
              unclearRequirements={analysis.unclearRequirements || []}
              vagueTerms={analysis.vagueTerms || []}
              selectedEvidenceId={selectedEvidenceId}
              onSelectEvidence={setSelectedEvidenceId}
            />
          )}

          {activeTab === 'firewall' && <AssumptionFirewall analysis={analysis} />}

          {activeTab === 'risks' && <ScopeRiskRadar risks={analysis.risks || []} />}

          {activeTab === 'questions' && (
            <ClientQuestionBuilder
              questions={analysis.clarificationQuestions || []}
              projectName={session.projectName}
              onChangeQuestions={onUpdateQuestions}
            />
          )}

          {activeTab === 'brief' && (
            <ProjectBriefEditor session={session} onSaveBrief={onUpdateBrief} />
          )}

          {activeTab === 'deliverables' && (
            <DeliverablesChecklist
              items={analysis.deliverables || []}
              onChangeItems={onUpdateDeliverables}
            />
          )}

          {activeTab === 'scope-changes' && (
            <ScopeChangeDetector
              session={session}
              onRecordReport={onRecordScopeChangeReport}
              onUpdateDecision={onUpdateScopeChangeDecision}
              onApplyAccepted={onApplyAcceptedScopeChanges}
            />
          )}

          {activeTab === 'approval' && (
            <ApprovalWorkflow
              session={session}
              onUpdateApproval={onUpdateApproval}
              onSaveNewVersion={onSaveNewVersion}
            />
          )}

          {activeTab === 'history' && (
            <ProjectHistory
              workspace={workspace}
              activeProject={activeProject}
              activeVersion={activeVersion}
              onSelectVersion={onSelectProjectVersion}
              onSaveNewVersion={onSaveNewVersion}
              onDeleteVersion={onDeleteVersion}
            />
          )}
        </main>
      </div>

      {/* Reanalyse Modal */}
      {reanalyzeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-elevated">
            {reanalyzing ? (
              <AnalysisLoader isReanalysis />
            ) : (
              <form onSubmit={handleReanalyze}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Reanalyse Updated Requirements
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Add client answers or clarified requirements below. BriefReady will re-run Gemini analysis and the Assumption Firewall.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReanalyzeOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {reanalyzeError && (
                  <div className="mt-4">
                    <ErrorMessage
                      title={reanalyzeError.title}
                      message={reanalyzeError.message}
                      code={reanalyzeError.code}
                      onRetry={handleReanalyze}
                    />
                  </div>
                )}

                <textarea
                  rows={8}
                  value={updatedRequest}
                  onChange={(e) => setUpdatedRequest(e.target.value)}
                  className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />

                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-slate-400">
                    {updatedRequest.length.toLocaleString()} / {INPUT_LIMITS.maxChars.toLocaleString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReanalyzeOpen(false)}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white hover:from-indigo-700 hover:to-violet-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Run Re-analysis
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
