import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, BookOpen, Users, ShoppingCart, DollarSign, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import api from '@/lib/api';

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
      // Fetch all necessary data
      const [booksRes, usersRes, ordersRes] = await Promise.all([
        api.get('/books'),
        api.get('/wallet/all'), // Using wallets to count users
        api.get('/orders'),
      ]);

      const books = booksRes.data;
      const wallets = usersRes.data;
      const orders = ordersRes.data;

      const totalRevenue = orders
        .filter((o: any) => ['COMPLETED', 'PURCHASED', 'SHIPPED'].includes(o.status))
        .reduce((sum: number, o: any) => sum + o.total, 0);

      setStats({
        totalBooks: books.length,
        totalUsers: wallets.length,
        totalOrders: orders.length,
        totalRevenue,
        recentOrders: orders.slice(0, 5),
      });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const statCards = [
    {
      title: t('dashboard.total_books'),
      value: stats?.totalBooks || 0,
      icon: BookOpen,
      description: t('dashboard.books_in_inventory'),
    },
    {
      title: t('dashboard.total_users'),
      value: stats?.totalUsers || 0,
      icon: Users,
      description: t('dashboard.registered_users'),
    },
    {
      title: t('dashboard.total_orders'),
      value: stats?.totalOrders || 0,
      icon: ShoppingCart,
      description: t('dashboard.all_time_orders'),
    },
    {
      title: t('dashboard.revenue'),
      value: formatCurrency(stats?.totalRevenue || 0),
      icon: DollarSign,
      description: t('dashboard.completed_order_revenue'),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight mb-2">{t('dashboard.title')}</h1>
          <p className="text-muted-foreground">{t('dashboard.overview')}</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {statCards.map((card) => (
                <Card key={card.title}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                    <card.icon className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{card.value}</div>
                    <p className="text-xs text-muted-foreground">{card.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  {t('dashboard.recent_orders')}
                </CardTitle>
                <CardDescription>{t('dashboard.latest_orders')}</CardDescription>
              </CardHeader>
              <CardContent>
                {stats?.recentOrders && stats.recentOrders.length > 0 ? (
                  <div className="space-y-4">
                    {stats.recentOrders.map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between p-3 rounded-lg border"
                      >
                        <div>
                          <p className="font-medium">
                            {t('orders.order')} #{order.id.slice(0, 8).toUpperCase()}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {order.user.name} ({order.user.email})
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.items.map((i) => i.book.title).join(', ')}
                          </p>
                        </div>
                        <div className="text-end">
                          <p className="font-bold">{formatCurrency(order.total)}</p>
                          <Badge
                            variant={
                              ['COMPLETED', 'PURCHASED'].includes(order.status)
                                ? 'success'
                                : order.status === 'SHIPPED'
                                ? 'default'
                                : order.status === 'REFUNDED'
                                ? 'warning'
                                : 'default'
                            }
                            className={order.status === 'SHIPPED' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                          >
                            {t(`orders.status_${order.status.toLowerCase()}`)}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">{t('dashboard.no_orders')}</p>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
