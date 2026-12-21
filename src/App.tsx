import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CollaboratorListPage from './pages/CollaboratorListPage';
import CollaboratorDetailPage from './pages/CollaboratorDetailPage';
import UserListPage from './pages/UserListPage';
import UserDetailPage from './pages/UserDetailPage';
import SystemLogsPage from './pages/SystemLogsPage';
import UploadHistoryPage from './pages/UploadHistoryPage';
import UploadDocumentsPage from './pages/UploadDocumentsPage';
import ReconciliationPage from './pages/ReconciliationPage';
import ExpiringContractsPage from './pages/ExpiringContractsPage';
import CollaboratorExpensesPage from './pages/CollaboratorExpensesPage';
import ServiceFeesPage from './pages/ServiceFeesPage';
import HoldTrackingPage from './pages/HoldTrackingPage';
import StandardWorkdaysPage from './pages/StandardWorkdaysPage';
import ServiceFeeHistoryPage from './pages/ServiceFeeHistoryPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/collaborators"
            element={
              <ProtectedRoute>
                <CollaboratorListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/collaborators/upload-documents"
            element={
              <ProtectedRoute>
                <UploadDocumentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reconciliation"
            element={
              <ProtectedRoute>
                <ReconciliationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expiring-contracts"
            element={
              <ProtectedRoute>
                <ExpiringContractsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/collaborator-expenses"
            element={
              <ProtectedRoute>
                <CollaboratorExpensesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/service-fees"
            element={
              <ProtectedRoute>
                <ServiceFeesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/service-fees/hold-tracking"
            element={
              <ProtectedRoute>
                <HoldTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/service-fees/standard-workdays"
            element={
              <ProtectedRoute>
                <StandardWorkdaysPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/service-fees/history"
            element={
              <ProtectedRoute>
                <ServiceFeeHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/collaborators/reconciliation"
            element={<Navigate to="/reconciliation" replace />}
          />
          <Route
            path="/collaborators/:employeeCode"
            element={
              <ProtectedRoute>
                <CollaboratorDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <AdminRoute>
                <UserListPage />
              </AdminRoute>
            }
          />
          <Route
            path="/users/:username"
            element={
              <AdminRoute>
                <UserDetailPage />
              </AdminRoute>
            }
          />
          <Route
            path="/system-logs"
            element={
              <AdminRoute>
                <SystemLogsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/upload-history"
            element={
              <AdminRoute>
                <UploadHistoryPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
