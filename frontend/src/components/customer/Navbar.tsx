import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import api from '@/lib/api';
import type { AppNotification } from '@/types';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  BookOpen,
  LogOut,
  Wallet,
  ShoppingBag,
  Search,
  Bell,
  CheckCheck,
  ShieldCheck,
} from 'lucide-react';
import { ThemeLangToggle } from '@/components/ui/ThemeLangToggle';
import { getDefaultHomeForUser } from '@/components/auth/ProtectedRoute';
import { APP_EVENTS, onAppEvent } from '@/lib/events';

interface NavbarProps {
  children?: React.ReactNode;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
}

export function Navbar({ children, searchValue, onSearchChange, searchPlaceholder }: NavbarProps) {
  const { t, i18n } = useTranslation();
  const { user, isStaff, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const getLocalizedNotification = (n: AppNotification) => {
    const shortId = n.orderId ? ` (#${n.orderId.slice(0, 8).toUpperCase()})` : '';
    const titleKey = `notifications.types.${n.type}.title`;
    const msgKey = `notifications.types.${n.type}.message`;
    const hasLocalizedTitle = i18n.exists(titleKey);
    const hasLocalizedMsg = i18n.exists(msgKey);
    const isReopenedLegacy = n.type === 'ORDER_PENDING' && (n.title.includes('إعادة فتح') || n.title.toLowerCase().includes('reopened'));

    if (isReopenedLegacy) {
      return {
        title: `${t('notifications.types.ORDER_REVIEW_REOPENED.title')}${shortId}`,
        message: t('notifications.types.ORDER_REVIEW_REOPENED.message'),
      };
    }

    return {
      title: hasLocalizedTitle ? `${t(titleKey)}${shortId}` : n.title,
      message: hasLocalizedMsg ? t(msgKey) : n.message,
    };
  };

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications');
      if (data) {
        setNotifications(Array.isArray(data) ? data : data.notifications || []);
        const count =
          typeof data.unreadCount === 'number'
            ? data.unreadCount
            : (Array.isArray(data) ? data : data.notifications || []).filter(
                (n: AppNotification) => !n.isRead
              ).length;
        setUnreadCount(count);
      }
    } catch {
      // Silently ignore if notifications fail to fetch
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    const unsubscribe = onAppEvent(APP_EVENTS.NOTIFICATIONS_UPDATED, fetchNotifications);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [user, fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const brandName = settings?.storeName || t('common.app_name');

  return (
    <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link to="/shop" className="flex items-center gap-2 font-bold text-xl shrink-0">
          {settings?.storeLogo ? (
            <img
              src={settings.storeLogo}
              alt={brandName}
              className="h-7 w-7 rounded object-cover"
            />
          ) : (
            <BookOpen className="h-6 w-6 text-primary" />
          )}
          <span>{brandName}</span>
        </Link>

        {onSearchChange && (
          <div className="relative flex-1 max-w-md hidden md:block">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder || t('shop.search')}
              className="ps-10 bg-secondary/50 border-border/50"
              value={searchValue || ''}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          {children}

          {isStaff && (
            <Link to={getDefaultHomeForUser(user)}>
              <Button variant="outline" size="sm" className="hidden md:flex gap-2">
                <ShieldCheck className="h-4 w-4" />
                {user?.role === 'EMPLOYEE'
                  ? t('nav.staff_panel', { defaultValue: 'Staff Panel' })
                  : t('nav.admin_panel')}
              </Button>
            </Link>
          )}

          <Link to="/wallet">
            <Button variant="ghost" size="sm" className="hidden sm:flex gap-2">
              <Wallet className="h-4 w-4" />
              {t('nav.wallet')}
            </Button>
          </Link>

          <Link to="/orders">
            <Button variant="ghost" size="sm" className="hidden sm:flex gap-2">
              <ShoppingBag className="h-4 w-4" />
              {t('nav.orders')}
            </Button>
          </Link>

          {/* Notification Bell */}
          {user && (
            <DropdownMenu onOpenChange={(open) => open && fetchNotifications()}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-9 w-9">
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <Badge className="absolute -top-1 -end-1 h-5 min-w-5 px-1 flex items-center justify-center rounded-full text-[10px]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-80 max-h-96 overflow-y-auto" align="end">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>{t('notifications.title', { defaultValue: 'Notifications' })}</span>
                  {unreadCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1 px-2"
                      onClick={markAllRead}
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      {t('notifications.mark_all_read', { defaultValue: 'Mark all read' })}
                    </Button>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    {t('notifications.empty', { defaultValue: 'No notifications yet' })}
                  </div>
                ) : (
                  notifications.slice(0, 10).map((n) => {
                    const localized = getLocalizedNotification(n);
                    return (
                    <DropdownMenuItem
                      key={n.id}
                      onClick={() => {
                        if (!n.isRead) markAsRead(n.id);
                        if (n.orderId) navigate('/orders');
                      }}
                      className={`flex flex-col items-start gap-1 py-2.5 cursor-pointer ${
                        !n.isRead ? 'bg-primary/5' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between w-full gap-2">
                        <span className="text-xs font-semibold line-clamp-1">{localized.title}</span>
                        {!n.isRead && (
                          <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{localized.message}</p>
                      <span className="text-[10px] text-muted-foreground/70">
                        {new Date(n.createdAt).toLocaleString(i18n.language === 'ar' ? 'ar' : 'en-US')}
                      </span>
                    </DropdownMenuItem>
                    );
                  })
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <ThemeLangToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                <Avatar className="h-9 w-9">
                  <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user?.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {isStaff && (
                <DropdownMenuItem onClick={() => navigate(getDefaultHomeForUser(user))}>
                  <ShieldCheck className="me-2 h-4 w-4" />
                  {user?.role === 'EMPLOYEE'
                    ? t('nav.staff_panel', { defaultValue: 'Staff Panel' })
                    : t('nav.admin_panel')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => navigate('/wallet')}>
                <Wallet className="me-2 h-4 w-4" />
                {t('nav.wallet')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/orders')}>
                <ShoppingBag className="me-2 h-4 w-4" />
                {t('nav.orders')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                <LogOut className="me-2 h-4 w-4" />
                {t('nav.logout')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
