import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import ProjectInput from './pages/ProjectInput';
import AnalysisDashboard from './pages/AnalysisDashboard';
import { useAnalysisStore } from './hooks/useAnalysisStore';

export default function App() {
  const {
    workspace,
    activeProject,
    activeVersion,
    session,
    draftInput,
    setDraftInput,
    setAnalysisSession,
    saveNewVersion,
    selectProjectVersion,
    deleteVersion,
    updateQuestions,
    updateDeliverables,
    updateBrief,
    updateApproval,
    recordScopeChangeReport,
    updateScopeChangeDecision,
    applyAcceptedScopeChanges,
  } = useAnalysisStore();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/analyze"
          element={
            <ProjectInput
              draftInput={draftInput}
              setDraftInput={setDraftInput}
              onAnalysisComplete={setAnalysisSession}
            />
          }
        />
        <Route
          path="/dashboard"
          element={
            <AnalysisDashboard
              workspace={workspace}
              activeProject={activeProject}
              activeVersion={activeVersion}
              session={session}
              onAnalysisComplete={setAnalysisSession}
              onSaveNewVersion={saveNewVersion}
              onSelectProjectVersion={selectProjectVersion}
              onDeleteVersion={deleteVersion}
              onUpdateQuestions={updateQuestions}
              onUpdateDeliverables={updateDeliverables}
              onUpdateBrief={updateBrief}
              onUpdateApproval={updateApproval}
              onRecordScopeChangeReport={recordScopeChangeReport}
              onUpdateScopeChangeDecision={updateScopeChangeDecision}
              onApplyAcceptedScopeChanges={applyAcceptedScopeChanges}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
