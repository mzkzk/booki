import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useThemeLang } from '@/context/ThemeLangContext';
import { useSettings } from '@/context/SettingsContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  BookOpen,
  LayoutDashboard,
  Library,
  Gift,
  ShoppingCart,
  Wallet,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Store,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ThemeLangToggle } from '@/components/ui/ThemeLangToggle';
import { useTranslation } from 'react-i18next';
import { getDefaultHomeForUser } from '@/components/auth/ProtectedRoute';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { t } = useTranslation();
  const { user, logout, hasPermission } = useAuth();
  const { language } = useThemeLang();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isRtl = language === 'ar';

  const allNavItems = [
    { path: '/admin/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard, permission: 'view_reports' },
    { path: '/admin/books', label: t('nav.books'), icon: Library, permission: 'manage_books' },
    { path: '/admin/orders', label: t('nav.orders'), icon: ShoppingCart, permission: 'manage_orders' },
    { path: '/admin/codes', label: t('nav.codes'), icon: Gift, permission: 'manage_codes' },
    { path: '/admin/wallets', label: t('nav.wallets'), icon: Wallet, permission: 'manage_wallets' },
    { path: '/admin/users', label: t('nav.users', { defaultValue: 'Users' }), icon: Users, permission: 'manage_users' },
    { path: '/admin/reports', label: t('nav.reports', { defaultValue: 'Reports' }), icon: BarChart3, permission: 'view_reports' },
    { path: '/admin/settings', label: t('nav.settings', { defaultValue: 'Settings' }), icon: Settings, permission: 'manage_settings' },
  ];

  const navItems = allNavItems.filter((item) => hasPermission(item.permission));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const brandName = settings?.storeName || t('common.app_name');
  const homePath = getDefaultHomeForUser(user);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen bg-background flex">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar (RTL-aware) */}
      <aside
        className={cn(
          'fixed inset-y-0 z-50 w-64 bg-card transform transition-transform duration-200 ease-in-out lg:transform-none',
          isRtl ? 'right-0 border-l' : 'left-0 border-r',
          sidebarOpen
            ? 'translate-x-0'
            : isRtl
              ? 'translate-x-full lg:translate-x-0'
              : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between h-16 px-6 border-b">
            <Link to={homePath} className="flex items-center gap-2 font-bold text-xl truncate">
              {settings?.storeLogo ? (
                <img
                  src={settings.storeLogo}
                  alt={brandName}
                  className="h-7 w-7 rounded object-cover shrink-0"
                />
              ) : (
                <BookOpen className="h-6 w-6 text-primary shrink-0" />
              )}
              <span className="truncate">{brandName}</span>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <nav className="flex-1 flex flex-col px-4 py-4 overflow-y-auto">
            <div className="space-y-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-md text-[15px] font-semibold transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}

              <div className="pt-4 mt-4 border-t">
                <Link
                  to="/shop"
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-md text-[15px] font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <Store className="h-4 w-4 shrink-0" />
                  <span className="truncate">{t('nav.shop')}</span>
                </Link>
              </div>
            </div>

            <div className="mt-auto pt-4 border-t flex items-center gap-3 px-2 py-2">
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  {user?.name?.charAt(0).toUpperCase() || 'A'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium truncate">{user?.name}</p>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                    {user?.role === 'ADMIN'
                      ? t('users.admin')
                      : user?.role === 'EMPLOYEE'
                        ? t('users.employee', { defaultValue: 'Employee' })
                        : t('users.customer')}
                  </Badge>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                title={t('nav.logout')}
                className="text-destructive shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </nav>
        </div>
      </aside>

      {/* Main content (RTL-aware) */}
      <div className={cn('flex-1 flex flex-col min-w-0', isRtl ? 'lg:mr-64' : 'lg:ml-64')}>
        <header className="h-16 border-b bg-card flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-semibold">
              {user?.role === 'EMPLOYEE'
                ? t('nav.staff_panel', { defaultValue: 'Staff Panel' })
                : t('nav.admin_panel')}
            </h1>
          </div>
          <ThemeLangToggle />
        </header>
        <main className="flex-1 p-4 lg:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
