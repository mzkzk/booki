import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navbar } from '@/components/customer/Navbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ShoppingBag, Loader2, Package, PackageCheck, PackageX, Clock } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { Order } from '@/types';
import api from '@/lib/api';

export function OrdersPage() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const { data } = await api.get('/orders/my');
      setOrders(data);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PURCHASED':
        return <PackageCheck className="h-4 w-4 text-green-500" />;
      case 'SHIPPED':
        return <Package className="h-4 w-4 text-blue-500" />;
      case 'COMPLETED':
        return <PackageCheck className="h-4 w-4 text-green-500" />;
      case 'REFUNDED':
        return <PackageX className="h-4 w-4 text-yellow-500" />;
      case 'PENDING':
        return <Clock className="h-4 w-4 text-blue-500" />;
      default:
        return <Package className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PURCHASED':
        return <Badge variant="success" className="bg-green-600 hover:bg-green-700">{t('orders.status_purchased')}</Badge>;
      case 'SHIPPED':
        return <Badge variant="default" className="bg-blue-600 hover:bg-blue-700">{t('orders.status_shipped')}</Badge>;
      case 'COMPLETED':
        return <Badge variant="success">{t('orders.status_completed')}</Badge>;
      case 'REFUNDED':
        return <Badge variant="warning">{t('orders.status_refunded')}</Badge>;
      case 'PENDING':
        return <Badge variant="default">{t('orders.status_pending')}</Badge>;
      case 'CANCELLED':
        return <Badge variant="destructive">{t('orders.status_cancelled')}</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight mb-6">{t('orders.title')}</h1>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-20" />
            <h3 className="text-lg font-medium text-muted-foreground">{t('orders.no_orders')}</h3>
            <p className="text-sm text-muted-foreground">{t('orders.start_shopping')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">
                        {t('orders.order')} #{order.id.slice(0, 8).toUpperCase()}
                      </CardTitle>
                      <CardDescription>{formatDate(order.createdAt)}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(order.status)}
                      {getStatusBadge(order.status)}
                    </div>
                  </div>
                  {(order.status === 'PURCHASED' || order.status === 'SHIPPED') && (
                    <div className="mt-3 text-sm font-medium text-muted-foreground bg-muted/50 p-2 rounded-md">
                      {order.status === 'PURCHASED' ? t('orders.status_purchased_msg') : t('orders.status_shipped_msg')}
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-8 bg-muted rounded flex items-center justify-center text-xs font-bold text-muted-foreground">
                            {item.book.title.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{item.book.title}</p>
                            <p className="text-xs text-muted-foreground">{item.book.author}</p>
                          </div>
                        </div>
                        <div className="text-end">
                          <p className="text-sm font-medium">{formatCurrency(item.unitPrice)}</p>
                          <p className="text-xs text-muted-foreground">{t('orders.qty')}: {item.quantity}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Separator className="my-3" />
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)} {t('orders.items')}
                    </span>
                    <span className="text-lg font-bold">{formatCurrency(order.total)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
