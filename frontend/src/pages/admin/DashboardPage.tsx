import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, BookOpen, Users, ShoppingCart, TrendingUp } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

interface DashboardStats {
  totalBooks: number;
  totalUsers: number;
  totalOrders: number;
  totalRevenue: number;
  recentOrders: Array<{
    id: string;
    total: number;
    status: string;
    createdAt: string;
    user: { name: string; email: string };
    items: Array<{ book: { title: string } }>;
  }>;
  orderStats: {
    completed: number;
    processing: number;
    cancelled: number;
    refunded: number;
  };
  topBooks: Array<{
    id: string;
    title: string;
    author: string;
    coverImage?: string;
  }>;
}

export function DashboardPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [booksRes, usersRes, ordersRes] = await Promise.all([
        api.get('/books'),
        api.get('/wallet/all'), 
        api.get('/orders'),
      ]);

      const books = booksRes.data;
      const wallets = usersRes.data;
      const orders = ordersRes.data;

      const totalRevenue = orders
        .filter((o: any) => ['COMPLETED', 'PURCHASED', 'SHIPPED'].includes(o.status))
        .reduce((sum: number, o: any) => sum + o.total, 0);

      // Calculate order status distribution
      const orderStats = {
        completed: orders.filter((o: any) => o.status === 'COMPLETED').length,
        processing: orders.filter((o: any) => ['PENDING', 'PURCHASED', 'SHIPPED'].includes(o.status)).length,
        cancelled: orders.filter((o: any) => o.status === 'CANCELLED').length,
        refunded: orders.filter((o: any) => o.status === 'REFUNDED').length,
      };

      setStats({
        totalBooks: books.length,
        totalUsers: wallets.length,
        totalOrders: orders.length,
        totalRevenue,
        recentOrders: orders.slice(0, 5),
        orderStats,
        topBooks: books.slice(0, 3), // Mocking top books with the first 3
      });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Mock revenue data
  const revenueData = [
    { name: t('common.months.jan', { defaultValue: 'يناير' }), total: 0 },
    { name: t('common.months.feb', { defaultValue: 'فبراير' }), total: 4000 },
    { name: t('common.months.mar', { defaultValue: 'مارس' }), total: 8000 },
    { name: t('common.months.apr', { defaultValue: 'أبريل' }), total: 6000 },
    { name: t('common.months.may', { defaultValue: 'مايو' }), total: 9000 },
    { name: t('common.months.jun', { defaultValue: 'يونيو' }), total: stats?.totalRevenue || 12000 },
  ];

  const orderStatusData = [
    { name: t('orders.status_completed', { defaultValue: 'مكتمل' }), value: stats?.orderStats.completed || 0, color: '#10b981' },
    { name: t('orders.status_processing', { defaultValue: 'قيد المعالجة' }), value: stats?.orderStats.processing || 0, color: '#eab308' },
    { name: t('orders.status_cancelled', { defaultValue: 'ملغي' }), value: stats?.orderStats.cancelled || 0, color: '#ef4444' },
    { name: t('orders.status_refunded', { defaultValue: 'مردود' }), value: stats?.orderStats.refunded || 0, color: '#3b82f6' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-4xl">👋</span>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t('dashboard.welcome', { defaultValue: 'مرحباً بك في لوحة التحكم' })}</h1>
            <p className="text-muted-foreground mt-1">{t('dashboard.overview_today', { defaultValue: 'إليك نظرة عامة على متجرك اليوم' })}</p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Card className="border-s-4 border-s-emerald-500 bg-card/50 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.revenue', { defaultValue: 'إجمالي الإيرادات' })}</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{formatCurrency(stats?.totalRevenue || 0)}</div>
                  <p className="text-xs text-emerald-500 mt-2 font-medium bg-emerald-500/10 inline-flex px-2 py-0.5 rounded-full">
                    +12.5% <span className="text-muted-foreground ms-1">{t('dashboard.from_previous', { defaultValue: 'عن الفترة السابقة' })}</span>
                  </p>
                </CardContent>
              </Card>

              <Card className="border-s-4 border-s-blue-500 bg-card/50 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.total_orders', { defaultValue: 'إجمالي الطلبات' })}</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <ShoppingCart className="h-5 w-5 text-blue-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.totalOrders || 0}</div>
                  <p className="text-xs text-blue-500 mt-2 font-medium bg-blue-500/10 inline-flex px-2 py-0.5 rounded-full">
                    +5.0% <span className="text-muted-foreground ms-1">{t('dashboard.from_previous', { defaultValue: 'عن الفترة السابقة' })}</span>
                  </p>
                </CardContent>
              </Card>

              <Card className="border-s-4 border-s-purple-500 bg-card/50 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.total_users', { defaultValue: 'إجمالي المستخدمين' })}</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                    <Users className="h-5 w-5 text-purple-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.totalUsers || 0}</div>
                  <p className="text-xs text-emerald-500 mt-2 font-medium bg-emerald-500/10 inline-flex px-2 py-0.5 rounded-full">
                    +100% <span className="text-muted-foreground ms-1">{t('dashboard.from_previous', { defaultValue: 'عن الفترة السابقة' })}</span>
                  </p>
                </CardContent>
              </Card>

              <Card className="border-s-4 border-s-orange-500 bg-card/50 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.total_books', { defaultValue: 'إجمالي الكتب' })}</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-orange-500/10 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-orange-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.totalBooks || 0}</div>
                  <p className="text-xs text-emerald-500 mt-2 font-medium bg-emerald-500/10 inline-flex px-2 py-0.5 rounded-full">
                    +25% <span className="text-muted-foreground ms-1">{t('dashboard.from_previous', { defaultValue: 'عن الفترة السابقة' })}</span>
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
              <Card className="lg:col-span-4 shadow-sm bg-card/50">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t('dashboard.monthly_revenue', { defaultValue: 'الإيرادات الشهرية' })}</CardTitle>
                  <Badge variant="outline">{t('dashboard.last_6_months', { defaultValue: 'آخر 6 أشهر' })}</Badge>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.2} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} tickFormatter={(val) => `LYD ${val / 1000}k`} dx={-10} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                          formatter={(value: number) => [formatCurrency(value), t('dashboard.revenue', { defaultValue: 'الإيرادات' })]}
                        />
                        <Area type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-3 shadow-sm bg-card/50">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t('dashboard.order_status', { defaultValue: 'حالة الطلبات' })}</CardTitle>
                  <Badge variant="outline">{t('dashboard.all_orders', { defaultValue: 'كل الطلبات' })}</Badge>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center">
                  <div className="h-[300px] w-full relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={orderStatusData}
                          cx="50%"
                          cy="50%"
                          innerRadius={80}
                          outerRadius={110}
                          paddingAngle={2}
                          dataKey="value"
                          stroke="none"
                        >
                          {orderStatusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }} />
                        <Legend 
                          verticalAlign="middle" 
                          align="right"
                          layout="vertical"
                          iconType="circle"
                          formatter={(value, entry: any) => (
                            <span className="text-sm font-medium ms-2">{value}</span>
                          )}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none pr-32">
                      <p className="text-sm text-muted-foreground">{t('dashboard.total', { defaultValue: 'إجمالي' })}</p>
                      <p className="text-4xl font-bold">{stats?.totalOrders || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
              <Card className="lg:col-span-4 shadow-sm bg-card/50">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t('dashboard.latest_orders', { defaultValue: 'أحدث الطلبات' })}</CardTitle>
                  <Badge variant="secondary" className="cursor-pointer">{t('dashboard.view_all', { defaultValue: 'عرض الكل' })}</Badge>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-start">
                      <thead className="text-muted-foreground border-b border-border/50">
                        <tr>
                          <th className="pb-3 font-medium">{t('orders.order_id', { defaultValue: 'رقم الطلب' })}</th>
                          <th className="pb-3 font-medium">{t('orders.customer', { defaultValue: 'العميل' })}</th>
                          <th className="pb-3 font-medium">{t('orders.book', { defaultValue: 'الكتاب' })}</th>
                          <th className="pb-3 font-medium">{t('orders.amount', { defaultValue: 'المبلغ' })}</th>
                          <th className="pb-3 font-medium">{t('orders.status', { defaultValue: 'الحالة' })}</th>
                          <th className="pb-3 font-medium">{t('orders.date', { defaultValue: 'التاريخ' })}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {stats?.recentOrders?.map((order) => (
                          <tr key={order.id} className="hover:bg-muted/50 transition-colors">
                            <td className="py-4 font-medium">{order.id.slice(0, 8).toUpperCase()}</td>
                            <td className="py-4">
                              <div className="flex flex-col">
                                <span>{order.user.name}</span>
                                <span className="text-xs text-muted-foreground">{order.user.email}</span>
                              </div>
                            </td>
                            <td className="py-4 text-muted-foreground max-w-[120px] truncate">
                              {order.items.map(i => i.book.title).join(', ')}
                            </td>
                            <td className="py-4 font-medium">{formatCurrency(order.total)}</td>
                            <td className="py-4">
                              <Badge variant={['COMPLETED', 'SHIPPED'].includes(order.status) ? 'success' : 'secondary'} className={['COMPLETED', 'SHIPPED'].includes(order.status) ? 'bg-emerald-500/10 text-emerald-500' : ''}>
                                {order.status}
                              </Badge>
                            </td>
                            <td className="py-4 text-muted-foreground text-xs">
                              <div className="flex flex-col">
                                <span>{formatDate(order.createdAt).split(',')[0]}</span>
                                <span>{formatDate(order.createdAt).split(',')[1]}</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {(!stats?.recentOrders || stats.recentOrders.length === 0) && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-muted-foreground">
                              {t('dashboard.no_orders', { defaultValue: 'لا توجد طلبات حتى الآن' })}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-3 shadow-sm bg-card/50">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t('dashboard.top_books', { defaultValue: 'أفضل الكتب' })}</CardTitle>
                  <Badge variant="secondary" className="cursor-pointer">{t('dashboard.view_all', { defaultValue: 'عرض الكل' })}</Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {stats?.topBooks?.map((book, index) => (
                      <div key={book.id} className="flex items-center justify-between group">
                        <div className="flex items-center gap-4">
                          <div className="text-lg font-bold text-muted-foreground w-6 text-center">
                            {index + 1}
                          </div>
                          <div className="h-16 w-12 bg-muted rounded overflow-hidden flex-shrink-0">
                            {book.coverImage ? (
                              <img src={book.coverImage} alt={book.title} className="h-full w-full object-cover" />
                            ) : (
                              <div className="h-full w-full bg-primary/10 flex items-center justify-center">
                                <BookOpen className="h-4 w-4 text-primary" />
                              </div>
                            )}
                          </div>
                          <div>
                            <h4 className="font-medium line-clamp-1 group-hover:text-primary transition-colors">{book.title}</h4>
                            <p className="text-sm text-muted-foreground">{book.author}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!stats?.topBooks || stats.topBooks.length === 0) && (
                      <div className="py-8 text-center text-muted-foreground">
                        {t('dashboard.no_books', { defaultValue: 'لا توجد كتب' })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
