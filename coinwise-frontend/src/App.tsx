import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from './components/MainLayout';
import { GuestRoute, ProtectedRoute } from './components/RouteGuards';
import { AuthProvider, getDashboardPath, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminOfficersPage } from './pages/admin/AdminOfficersPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { OpenAccountPage } from './pages/auth/OpenAccountPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';
import { FundTransferPage } from './pages/customer/FundTransferPage';
import { TransactionHistoryPage } from './pages/customer/TransactionHistoryPage';
import { CustomerManagementPage } from './pages/officer/CustomerManagementPage';
import { OfficerDashboardPage } from './pages/officer/OfficerDashboardPage';
import { OfficerTransactionsPage } from './pages/officer/OfficerTransactionsPage';

const RoleHomeRedirect: React.FC = () => {
  const { user } = useAuth();
  return <Navigate to={getDashboardPath(user?.role)} replace />;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/open-account" element={<OpenAccountPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                  <Route element={<ProtectedRoute roles={['CUSTOMER']} />}>
                    <Route path="/customer/dashboard" element={<CustomerDashboardPage />} />
                    <Route path="/customer/transfer" element={<FundTransferPage />} />
                    <Route path="/customer/transactions" element={<TransactionHistoryPage />} />
                    <Route path="/customer/profile" element={<CustomerProfilePage />} />
                  </Route>

                  <Route element={<ProtectedRoute roles={['BANK_OFFICER']} />}>
                    <Route path="/officer/dashboard" element={<OfficerDashboardPage />} />
                    <Route path="/officer/customers" element={<CustomerManagementPage />} />
                    <Route path="/officer/transactions" element={<OfficerTransactionsPage />} />
                  </Route>

                  <Route element={<ProtectedRoute roles={['SUPER_ADMIN']} />}>
                    <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                    <Route path="/admin/officers" element={<AdminOfficersPage />} />
                    <Route path="/admin/transactions" element={<OfficerTransactionsPage />} />
                  </Route>

                  <Route path="/" element={<RoleHomeRedirect />} />
                  <Route path="*" element={<RoleHomeRedirect />} />
                </Route>
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
