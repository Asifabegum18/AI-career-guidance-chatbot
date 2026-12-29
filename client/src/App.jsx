import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';

import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Onboarding } from './pages/Onboarding';
import { Dashboard } from './pages/Dashboard';
import { CareerDnaProfile } from './pages/CareerDnaProfile';
import { SkillIntelligence } from './pages/SkillIntelligence';
import { JobMarket } from './pages/JobMarket';
import { ChatPage } from './pages/ChatPage';
import { DiscoverCareers } from './pages/DiscoverCareers';
import { Roadmaps } from './pages/Roadmaps';
import { ResumeAnalyzer } from './pages/ResumeAnalyzer';
import { MockInterview } from './pages/MockInterview';
import { QuizAssessmentPage } from './pages/QuizAssessmentPage';
import { ConceptLearningPage } from './pages/ConceptLearningPage';
import { CodeAssessmentPage } from './pages/CodeAssessmentPage';
import { AssessmentReportPage } from './pages/AssessmentReportPage';

import { MainLayout } from './layouts/MainLayout';
import { Spinner } from './components/common/Loader';

const RequireAuthOnly = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-[#121214]">
        <Spinner className="w-8 h-8 text-gray-500" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Router>
            <Routes>
              {/* Public Landing Pages */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/onboarding"
                element={
                  <RequireAuthOnly>
                    <Onboarding />
                  </RequireAuthOnly>
                }
              />

              {/* Protected Dashboard Pages */}
              <Route element={<MainLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<CareerDnaProfile />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/discover" element={<DiscoverCareers />} />
                <Route path="/career-mapping" element={<DiscoverCareers />} />
                <Route path="/skills" element={<SkillIntelligence />} />
                <Route path="/skill-assessment/:skillId/quiz" element={<QuizAssessmentPage />} />
                <Route path="/skill-assessment/:skillId/concept" element={<ConceptLearningPage />} />
                <Route path="/skill-assessment/:skillId/code" element={<CodeAssessmentPage />} />
                <Route path="/assessment-report/:assessmentId" element={<AssessmentReportPage />} />
                <Route path="/jobs" element={<JobMarket />} />
                <Route path="/roadmaps" element={<Roadmaps />} />
                <Route path="/resume" element={<ResumeAnalyzer />} />
                <Route path="/interview" element={<MockInterview />} />
              </Route>

              {/* Redirect fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
