import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DiagnosisPage } from './pages/DiagnosisPage';
import { ProfilePage } from './pages/ProfilePage';
import { DashboardPage } from './pages/DashboardPage';
import { ExercisePlannerPage } from './pages/ExercisePlannerPage';
import { ExerciseLibraryPage } from './pages/ExerciseLibraryPage';
import { FoodAnalyzerPage } from './pages/FoodAnalyzerPage';
import { DietPlannerPage } from './pages/DietPlannerPage';
import { DailyRoutinePage } from './pages/DailyRoutinePage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { MedicationsPage } from './pages/MedicationsPage';
import { ChatbotPage } from './pages/ChatbotPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

const ProtectedPage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f2f6fa] text-sm font-semibold text-[#111315] dark:bg-[#0c1218] dark:text-slate-200">
        Loading UNDO Healthcare Companion...
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>;
};

const RootEntry: React.FC = () => {
  const { user, profile, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f2f6fa] text-sm font-semibold text-[#111315] dark:bg-[#0c1218] dark:text-slate-200">
        Loading UNDO Healthcare Companion...
      </div>
    );
  }
  if (user) {
    if (profile && !profile.onboarding_completed) {
      return <Navigate to="/onboarding" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  return <AuthPage />;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootEntry />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/welcome" element={<LandingPage />} />
          <Route path="/onboarding" element={<ProtectedPage><OnboardingPage /></ProtectedPage>} />
          <Route path="/diagnosis" element={<ProtectedPage><DiagnosisPage /></ProtectedPage>} />
          <Route path="/profile" element={<ProtectedPage><ProfilePage /></ProtectedPage>} />
          <Route path="/dashboard" element={<ProtectedPage><DashboardPage /></ProtectedPage>} />
          <Route path="/exercise-planner" element={<ProtectedPage><ExercisePlannerPage /></ProtectedPage>} />
          <Route path="/exercises" element={<ProtectedPage><ExerciseLibraryPage /></ProtectedPage>} />
          <Route path="/food-analyzer" element={<ProtectedPage><FoodAnalyzerPage /></ProtectedPage>} />
          <Route path="/diet-planner" element={<ProtectedPage><DietPlannerPage /></ProtectedPage>} />
          <Route path="/routine" element={<ProtectedPage><DailyRoutinePage /></ProtectedPage>} />
          <Route path="/appointments" element={<ProtectedPage><AppointmentsPage /></ProtectedPage>} />
          <Route path="/medications" element={<ProtectedPage><MedicationsPage /></ProtectedPage>} />
          <Route path="/assistant" element={<ProtectedPage><ChatbotPage /></ProtectedPage>} />
          <Route path="/history" element={<ProtectedPage><HistoryPage /></ProtectedPage>} />
          <Route path="/settings" element={<ProtectedPage><SettingsPage /></ProtectedPage>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
