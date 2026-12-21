import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ToastContainer } from '@/components/ui/Toast';
import { useToast } from '@/hooks/useToast';

// Auth pages
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';

// Customer pages
import { ShopPage } from '@/pages/customer/ShopPage';
import { WalletPage } from '@/pages/customer/WalletPage';
import { OrdersPage } from '@/pages/customer/OrdersPage';
import { StoreStatusWrapper } from '@/components/customer/StoreStatusWrapper';

// Admin pages
import { DashboardPage } from '@/pages/admin/DashboardPage';
import { BooksPage } from '@/pages/admin/BooksPage';
import { OrdersAdminPage } from '@/pages/admin/OrdersPage';
import { CodesPage } from '@/pages/admin/CodesPage';
import { WalletsPage } from '@/pages/admin/WalletsPage';
import UsersPage from '@/pages/admin/UsersPage';
import { ReportsPage } from '@/pages/admin/ReportsPage';
import { SettingsPage } from '@/pages/admin/SettingsPage';

function AppContent() {
  const { toasts, dismiss } = useToast();

  return (
    <>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Customer routes */}
        <Route
          path="/shop"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER', 'EMPLOYEE', 'ADMIN']}>
              <StoreStatusWrapper>
                <ShopPage />
              </StoreStatusWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/wallet"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER', 'EMPLOYEE', 'ADMIN']}>
              <StoreStatusWrapper>
                <WalletPage />
              </StoreStatusWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER', 'EMPLOYEE', 'ADMIN']}>
              <StoreStatusWrapper>
                <OrdersPage />
              </StoreStatusWrapper>
            </ProtectedRoute>
          }
        />

        {/* Admin & Staff routes (permission-scoped for EMPLOYEE) */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} requiredPermission="view_reports">
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/books"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} requiredPermission="manage_books">
              <BooksPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} requiredPermission="manage_orders">
              <OrdersAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/codes"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} requiredPermission="manage_codes">
              <CodesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/wallets"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} requiredPermission="manage_wallets">
              <WalletsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} requiredPermission="manage_users">
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} requiredPermission="view_reports">
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'EMPLOYEE']} requiredPermission="manage_settings">
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Root redirect handled by ProtectedRoute */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <div />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SettingsProvider>
          <AppContent />
        </SettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
