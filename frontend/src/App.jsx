import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';

import StudentDashboard from './pages/student/StudentDashboard';
import ExploreQuizzes from './pages/student/ExploreQuizzes';
import QuizRunner from './pages/student/QuizRunner';
import MyResults from './pages/student/MyResults';
import ResultAnalysis from './pages/student/ResultAnalysis';
import ProfilePage from './pages/student/ProfilePage';

import AdminOverview from './pages/admin/AdminOverview';
import ManageQuizzes from './pages/admin/ManageQuizzes';
import QuizEditor from './pages/admin/QuizEditor';
import ManageQuestions from './pages/admin/ManageQuestions';
import AdminStudents from './pages/admin/AdminStudents';
import AdminResults from './pages/admin/AdminResults';
import AdminSettings from './pages/admin/AdminSettings';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Website */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Student Portal */}
            <Route element={<ProtectedRoute allowedRoles={['student', 'admin']} />}>
              <Route path="/student" element={<DashboardLayout role="student" title="Student Workspace" />}>
                <Route index element={<StudentDashboard />} />
                <Route path="quizzes" element={<ExploreQuizzes />} />
                <Route path="quiz/:quizId" element={<QuizRunner />} />
                <Route path="results" element={<MyResults />} />
                <Route path="results/:attemptId" element={<ResultAnalysis />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* Admin Portal */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<DashboardLayout role="admin" title="Admin Control Center" />}>
                <Route index element={<AdminOverview />} />
                <Route path="quizzes" element={<ManageQuizzes />} />
                <Route path="quizzes/new" element={<QuizEditor />} />
                <Route path="quizzes/:id/edit" element={<QuizEditor />} />
                <Route path="questions" element={<ManageQuestions />} />
                <Route path="students" element={<AdminStudents />} />
                <Route path="results" element={<AdminResults />} />
                <Route path="results/:attemptId" element={<ResultAnalysis />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
