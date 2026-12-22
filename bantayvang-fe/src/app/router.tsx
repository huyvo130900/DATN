import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '@/components/shared/protected-route'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { ADMIN_ROLES, ROLES } from '@/lib/constants'
import { useAuthListener } from '@/hooks/use-auth-listener'
import { useRealtimeNotifications } from '@/hooks/use-realtime-notifications'

const AdminLayout = lazy(() => import('@/components/layout/admin-layout').then(m => ({ default: m.AdminLayout })))
const StudentLayout = lazy(() => import('@/components/layout/student-layout').then(m => ({ default: m.StudentLayout })))
const DeptManagerLayout = lazy(() => import('@/components/layout/dept-manager-layout').then(m => ({ default: m.DeptManagerLayout })))

const LoginPage = lazy(() => import('@/features/auth/pages/login-page').then(m => ({ default: m.LoginPage })))
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/forgot-password-page').then(m => ({ default: m.ForgotPasswordPage })))
const PublicRegistrationPage = lazy(() => import('@/features/registration/pages/public-registration-page').then(m => ({ default: m.PublicRegistrationPage })))
const UnauthorizedPage = lazy(() => import('@/pages/unauthorized-page').then(m => ({ default: m.UnauthorizedPage })))

const UsersPage = lazy(() => import('@/features/users/pages/users-page').then(m => ({ default: m.UsersPage })))
const DepartmentsPage = lazy(() => import('@/features/departments/pages/departments-page').then(m => ({ default: m.DepartmentsPage })))
const QuestionsPage = lazy(() => import('@/features/questions/pages/questions-page').then(m => ({ default: m.QuestionsPage })))
const QuestionTypesPage = lazy(() => import('@/features/questions/pages/question-types-page').then(m => ({ default: m.QuestionTypesPage })))
const ExamsPage = lazy(() => import('@/features/exams/pages/exams-page').then(m => ({ default: m.ExamsPage })))
const KyThiPage = lazy(() => import('@/features/ky-thi/pages/ky-thi-page').then(m => ({ default: m.KyThiPage })))
const ExamMonitorPage = lazy(() => import('@/features/ky-thi/pages/monitor/exam-monitor-page').then(m => ({ default: m.ExamMonitorPage })))
const GradingPage = lazy(() => import('@/features/grading/pages/grading-page').then(m => ({ default: m.GradingPage })))
const BulkEssayGradingPage = lazy(() => import('@/features/grading/pages/bulk-essay-grading-page').then(m => ({ default: m.BulkEssayGradingPage })))
const ResultsByKyThiPage = lazy(() => import('@/features/results-by-kythi/pages/results-by-kythi-page').then(m => ({ default: m.ResultsByKyThiPage })))
const StatisticsPage = lazy(() => import('@/features/statistics/pages/statistics-page').then(m => ({ default: m.StatisticsPage })))
const AdminRegistrationPage = lazy(() => import('@/features/registration/pages/admin-registration-page').then(m => ({ default: m.AdminRegistrationPage })))
const AuditLogPage = lazy(() => import('@/features/audit-log/pages/audit-log-page').then(m => ({ default: m.AuditLogPage })))
const NotificationsPage = lazy(() => import('@/features/notifications/pages/notifications-page').then(m => ({ default: m.NotificationsPage })))
const DashboardPage = lazy(() => import('@/pages/dashboard-page').then(m => ({ default: m.DashboardPage })))
const DeptManagerDashboard = lazy(() => import('@/pages/dept-manager-dashboard').then(m => ({ default: m.DeptManagerDashboard })))

const ExamWaitingPage = lazy(() => import('@/pages/exam-waiting-page').then(m => ({ default: m.ExamWaitingPage })))
const ChangePasswordPage = lazy(() => import('@/features/auth/pages/change-password-page').then(m => ({ default: m.ChangePasswordPage })))
const ExamTakingPage = lazy(() => import('@/features/exam-taking/pages/exam-taking-page').then(m => ({ default: m.ExamTakingPage })))
const ExamResultPage = lazy(() => import('@/features/exam-taking/pages/exam-result-page').then(m => ({ default: m.ExamResultPage })))

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <LoadingSpinner size="lg" />
    </div>
  )
}

function AppRoutes() {
  useAuthListener()
  useRealtimeNotifications()

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dang-ky" element={<PublicRegistrationPage />} />
        <Route path="/quen-mat-khau" element={<ForgotPasswordPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="departments" element={<DepartmentsPage />} />
          <Route path="questions" element={<QuestionsPage />} />
          <Route path="question-types" element={<QuestionTypesPage />} />
          <Route path="exams" element={<ExamsPage />} />
          <Route path="ky-thi" element={<KyThiPage />} />
          <Route path="ky-thi/:id/monitor" element={<ExamMonitorPage />} />
          <Route path="grading" element={<GradingPage />} />
          <Route path="grading/bulk" element={<BulkEssayGradingPage />} />
          <Route path="results" element={<ResultsByKyThiPage />} />
          <Route path="statistics" element={<StatisticsPage />} />
          <Route path="dang-ky-thi" element={<AdminRegistrationPage />} />
          <Route path="audit-log" element={<AuditLogPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        <Route
          path="/dept-manager"
          element={
            <ProtectedRoute allowedRoles={[ROLES.DEPT_MANAGER]}>
              <DeptManagerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DeptManagerDashboard />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="questions" element={<QuestionsPage />} />
          <Route path="ky-thi" element={<KyThiPage />} />
          <Route path="ky-thi/:id/monitor" element={<ExamMonitorPage />} />
          <Route path="results" element={<ResultsByKyThiPage />} />
          <Route path="dang-ky-thi" element={<AdminRegistrationPage />} />
          <Route path="grading" element={<GradingPage />} />
          <Route path="grading/bulk" element={<BulkEssayGradingPage />} />
          <Route path="statistics" element={<StatisticsPage />} />
          <Route path="audit-log" element={<AuditLogPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        <Route
          path="/"
          element={
            <ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.THI_SINH_NGOAI]}>
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/exam-waiting" replace />} />
          <Route path="exam-waiting" element={<ExamWaitingPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="doi-mat-khau" element={<ChangePasswordPage />} />
        </Route>

        <Route
          path="/exam/:examSubmissionId"
          element={
            <ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.THI_SINH_NGOAI]}>
              <ExamTakingPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/exam-result/:examSubmissionId"
          element={
            <ProtectedRoute>
              <ExamResultPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
