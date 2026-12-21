import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { ReactNode } from 'react';
import type { User } from '@/types';

const ADMIN_ROUTE_PERMISSIONS: Array<{ path: string; permission: string }> = [
  { path: '/admin/dashboard', permission: 'view_reports' },
  { path: '/admin/books', permission: 'manage_books' },
  { path: '/admin/orders', permission: 'manage_orders' },
  { path: '/admin/codes', permission: 'manage_codes' },
  { path: '/admin/wallets', permission: 'manage_wallets' },
  { path: '/admin/users', permission: 'manage_users' },
  { path: '/admin/reports', permission: 'view_reports' },
  { path: '/admin/settings', permission: 'manage_settings' },
];

export function getDefaultHomeForUser(user: User | null): string {
  if (!user) return '/login';
  if (user.role === 'ADMIN') return '/admin/dashboard';
  if (user.role === 'EMPLOYEE') {
    const perms = user.permissions || [];
    const firstAllowed = ADMIN_ROUTE_PERMISSIONS.find((r) => perms.includes(r.permission));
    return firstAllowed ? firstAllowed.path : '/shop';
  }
  return '/shop';
}

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
  requiredPermission?: string;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requiredPermission,
}: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated, hasPermission } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Role-based access control
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultHomeForUser(user)} replace />;
  }

  // Permission-based access control for admin/staff pages
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to={getDefaultHomeForUser(user)} replace />;
  }

  // Smart redirect from root or login
  if (location.pathname === '/' || location.pathname === '/login') {
    return <Navigate to={getDefaultHomeForUser(user)} replace />;
  }

  return <>{children}</>;
}

// Role-based redirect hook for use after login
export function useRoleRedirect() {
  const { user } = useAuth();
  return () => getDefaultHomeForUser(user);
}
