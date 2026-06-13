import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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

interface RevenueEntry {
  month: number;
  year: number;
  total: number;
}

interface DashboardStats {
  totalBooks: number;
  totalUsers: number;
  totalOrders: number;
  totalRevenue: number;
  revenueData: RevenueEntry[];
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
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const monthKeys = ['common.months.jan', 'common.months.feb', 'common.months.mar', 'common.months.apr', 'common.months.may', 'common.months.jun', 'common.months.jul', 'common.months.aug', 'common.months.sep', 'common.months.oct', 'common.months.nov', 'common.months.dec'];

  const fetchStats = async () => {
    try {
      const res = await api.get('/dashboard');
      setStats(res.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const revenueData = stats?.revenueData.map((d) => ({
    name: t(monthKeys[d.month]),
    total: d.total,
  })) || [];

  const orderStatusData = [
    { name: t('orders.status_completed'), value: stats?.orderStats.completed || 0, color: '#10b981' },
    { name: t('orders.status_processing'), value: stats?.orderStats.processing || 0, color: '#eab308' },
    { name: t('orders.status_cancelled'), value: stats?.orderStats.cancelled || 0, color: '#ef4444' },
    { name: t('orders.status_refunded'), value: stats?.orderStats.refunded || 0, color: '#3b82f6' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-4xl">👋</span>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t('dashboard.welcome')}</h1>
            <p className="text-muted-foreground mt-1">{t('dashboard.overview_today')}</p>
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
                  <CardTitle className="text-sm font-medium">{t('dashboard.revenue')}</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{formatCurrency(stats?.totalRevenue || 0)}</div>
                </CardContent>
              </Card>

              <Card className="border-s-4 border-s-blue-500 bg-card/50 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.total_orders')}</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <ShoppingCart className="h-5 w-5 text-blue-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.totalOrders || 0}</div>
                </CardContent>
              </Card>

              <Card className="border-s-4 border-s-purple-500 bg-card/50 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.total_users')}</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                    <Users className="h-5 w-5 text-purple-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.totalUsers || 0}</div>
                </CardContent>
              </Card>

              <Card className="border-s-4 border-s-orange-500 bg-card/50 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.total_books')}</CardTitle>
                  <div className="h-10 w-10 rounded-full bg-orange-500/10 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-orange-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats?.totalBooks || 0}</div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
              <Card className="lg:col-span-4 shadow-sm bg-card/50">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t('dashboard.monthly_revenue')}</CardTitle>
                  <Badge variant="outline">{t('dashboard.last_6_months')}</Badge>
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
                          formatter={(value: any) => [formatCurrency(value), t('dashboard.revenue')]}
                        />
                        <Area type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-3 shadow-sm bg-card/50">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t('dashboard.order_status')}</CardTitle>
                  <Badge variant="outline">{t('dashboard.all_orders')}</Badge>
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
                          formatter={(value: any) => (
                            <span className="text-sm font-medium ms-2">{value}</span>
                          )}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none pr-32">
                      <p className="text-sm text-muted-foreground">{t('dashboard.total')}</p>
                      <p className="text-4xl font-bold">{stats?.totalOrders || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
              <Card className="lg:col-span-4 shadow-sm bg-card/50">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t('dashboard.latest_orders')}</CardTitle>
                  <Badge variant="secondary" className="cursor-pointer" onClick={() => navigate('/admin/orders')}>{t('dashboard.view_all')}</Badge>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-start">
                      <thead className="text-muted-foreground border-b border-border/50">
                        <tr>
                          <th className="pb-3 font-medium text-start">{t('orders.order_id')}</th>
                          <th className="pb-3 font-medium text-start">{t('orders.customer')}</th>
                          <th className="pb-3 font-medium text-start">{t('orders.book')}</th>
                          <th className="pb-3 font-medium text-end">{t('orders.amount')}</th>
                          <th className="pb-3 font-medium text-center">{t('orders.status')}</th>
                          <th className="pb-3 font-medium text-center">{t('orders.date')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {stats?.recentOrders?.map((order) => (
                          <tr key={order.id} className="hover:bg-muted/50 transition-colors">
                            <td className="py-4 font-medium text-start">{order.id.slice(0, 8).toUpperCase()}</td>
                            <td className="py-4 text-start">
                              <div className="flex flex-col">
                                <span>{order.user.name}</span>
                                <span className="text-xs text-muted-foreground">{order.user.email}</span>
                              </div>
                            </td>
                            <td className="py-4 text-muted-foreground max-w-[120px] truncate text-start">
                              {order.items.map(i => i.book.title).join(', ')}
                            </td>
                            <td className="py-4 font-medium text-end">{formatCurrency(order.total)}</td>
                            <td className="py-4 text-center">
                              <Badge variant={['COMPLETED', 'SHIPPED'].includes(order.status) ? 'success' : 'secondary'} className={['COMPLETED', 'SHIPPED'].includes(order.status) ? 'bg-emerald-500/10 text-emerald-500' : ''}>
                                {t(`orders.status_${order.status.toLowerCase()}`)}
                              </Badge>
                            </td>
                            <td className="py-4 text-muted-foreground text-xs text-center">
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
                              {t('dashboard.no_orders')}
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
                  <CardTitle>{t('dashboard.top_books')}</CardTitle>
                  <Badge variant="secondary" className="cursor-pointer" onClick={() => navigate('/admin/orders')}>{t('dashboard.view_all')}</Badge>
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
                        {t('dashboard.no_books')}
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
