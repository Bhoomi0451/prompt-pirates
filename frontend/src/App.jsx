import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import QuestionBankPage from './pages/QuestionBankPage';
import ProblemDetailPage from './pages/ProblemDetailPage';
import PracticePage from './pages/PracticePage';
import LeaderboardPage from './pages/LeaderboardPage';
import BattleLobbyPage from './pages/BattleLobbyPage';
import BattleJoinRedirectPage from './pages/BattleJoinRedirectPage';
import BattleArenaPage from './pages/BattleArenaPage';
import BattleResultPage from './pages/BattleResultPage';
import BattleInterviewPage from './pages/BattleInterviewPage';
import ScorecardPage from './pages/ScorecardPage';
import BattleHistoryPage from './pages/BattleHistoryPage';
import SettingsPage from './pages/SettingsPage';
import CodeReviewPage from './pages/CodeReviewPage';
import SkillAnalysisPage from './pages/SkillAnalysisPage';

import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminQuestionsPage from './pages/admin/AdminQuestionsPage';
import AdminBattlesPage from './pages/admin/AdminBattlesPage';
import AdminSubmissionsPage from './pages/admin/AdminSubmissionsPage';
import AdminViolationsPage from './pages/admin/AdminViolationsPage';
import AdminInterviewsPage from './pages/admin/AdminInterviewsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

function UserAppRoutes() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/problems" element={<QuestionBankPage />} />
        <Route path="/problems/:id" element={<ProblemDetailPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />

        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/practice" element={<ProtectedRoute><PracticePage /></ProtectedRoute>} />
        <Route path="/practice/:id" element={<ProtectedRoute><PracticePage /></ProtectedRoute>} />
        <Route path="/battle" element={<ProtectedRoute><BattleLobbyPage /></ProtectedRoute>} />
        <Route path="/battle/join/:inviteCode" element={<ProtectedRoute><BattleJoinRedirectPage /></ProtectedRoute>} />
        <Route path="/battle/:id" element={<ProtectedRoute><BattleArenaPage /></ProtectedRoute>} />
        <Route path="/battle/:id/result" element={<ProtectedRoute><BattleResultPage /></ProtectedRoute>} />
        <Route path="/battle/:id/interview" element={<ProtectedRoute><BattleInterviewPage /></ProtectedRoute>} />
        <Route path="/battle/:id/scorecard" element={<ProtectedRoute><ScorecardPage /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><BattleHistoryPage /></ProtectedRoute>} />
        <Route path="/code-review" element={<ProtectedRoute><CodeReviewPage /></ProtectedRoute>} />
        <Route path="/code-review/:reviewId" element={<ProtectedRoute><CodeReviewPage /></ProtectedRoute>} />
        <Route path="/skills" element={<ProtectedRoute><SkillAnalysisPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MainLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Separate Admin Portal */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin/*"
            element={
              <AdminRoute>
                <AdminLayout>
                  <Routes>
                    <Route path="dashboard" element={<AdminDashboardPage />} />
                    <Route path="analytics" element={<AdminDashboardPage />} />
                    <Route path="users" element={<AdminUsersPage />} />
                    <Route path="questions" element={<AdminQuestionsPage />} />
                    <Route path="battles" element={<AdminBattlesPage />} />
                    <Route path="submissions" element={<AdminSubmissionsPage />} />
                    <Route path="violations" element={<AdminViolationsPage />} />
                    <Route path="interviews" element={<AdminInterviewsPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                    <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                  </Routes>
                </AdminLayout>
              </AdminRoute>
            }
          />

          {/* User Arena Portal */}
          <Route path="/*" element={<UserAppRoutes />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
