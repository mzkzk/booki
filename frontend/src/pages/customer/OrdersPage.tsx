import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navbar } from '@/components/customer/Navbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  ShoppingBag,
  Loader2,
  Package,
  PackageCheck,
  PackageX,
  Clock,
  Truck,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ORDER_LIFECYCLE_STEPS, type Order } from '@/types';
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
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusLabel = (status: string) =>
    t(`orders.status_${status.toLowerCase()}`, { defaultValue: status });

  const getStatusMessage = (status: string) => {
    const key = `orders.status_${status.toLowerCase()}_msg`;
    return t(key, { defaultValue: '' });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Clock className="h-4 w-4 text-amber-500" />;
      case 'APPROVED_FOR_PURCHASE':
        return <CheckCircle2 className="h-4 w-4 text-sky-500" />;
      case 'AWAITING_SHIPPING':
        return <Package className="h-4 w-4 text-indigo-500" />;
      case 'SHIPPED':
        return <Truck className="h-4 w-4 text-blue-500" />;
      case 'OUT_FOR_DELIVERY':
        return <MapPin className="h-4 w-4 text-purple-500" />;
      case 'DELIVERED':
      case 'COMPLETED':
      case 'PURCHASED':
        return <PackageCheck className="h-4 w-4 text-emerald-500" />;
      case 'REFUNDED':
      case 'CANCELLED':
        return <PackageX className="h-4 w-4 text-destructive" />;
      default:
        return <Package className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const label = getStatusLabel(status);
    switch (status) {
      case 'PENDING':
        return <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">{label}</Badge>;
      case 'APPROVED_FOR_PURCHASE':
        return <Badge className="bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">{label}</Badge>;
      case 'AWAITING_SHIPPING':
        return <Badge className="bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">{label}</Badge>;
      case 'SHIPPED':
        return <Badge className="bg-blue-600 text-white">{label}</Badge>;
      case 'OUT_FOR_DELIVERY':
        return <Badge className="bg-purple-600 text-white">{label}</Badge>;
      case 'DELIVERED':
      case 'COMPLETED':
        return <Badge className="bg-emerald-600 text-white">{label}</Badge>;
      case 'PURCHASED':
        return <Badge className="bg-teal-600 text-white">{label}</Badge>;
      case 'REFUNDED':
        return <Badge variant="warning">{label}</Badge>;
      case 'CANCELLED':
        return <Badge variant="destructive">{label}</Badge>;
      default:
        return <Badge>{label}</Badge>;
    }
  };

  const getLifecycleStepIndex = (status: string): number => {
    const idx = ORDER_LIFECYCLE_STEPS.indexOf(status as any);
    if (idx !== -1) return idx;
    if (status === 'PURCHASED') return 1;
    if (status === 'COMPLETED') return 5;
    return -1;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl md:text-[42px] font-extrabold tracking-tight mb-6">{t('orders.title')}</h1>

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
            {orders.map((order) => {
              const stepIdx = getLifecycleStepIndex(order.status);
              const msg = getStatusMessage(order.status);
              const isCancelledOrRefunded = order.status === 'CANCELLED' || order.status === 'REFUNDED';

              return (
                <Card key={order.id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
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

                    {msg && (
                      <div className="mt-3 text-sm font-medium text-muted-foreground bg-muted/50 p-2.5 rounded-md">
                        {msg}
                      </div>
                    )}

                    {/* 6-step visual progress tracker */}
                    {!isCancelledOrRefunded && stepIdx >= 0 && (
                      <div className="mt-4 pt-2 overflow-x-auto">
                        <div className="grid grid-cols-6 gap-1 min-w-[560px]">
                          {ORDER_LIFECYCLE_STEPS.map((st, idx) => {
                            const reached = idx <= stepIdx;
                            return (
                              <div key={st} className="flex flex-col items-center gap-1.5 text-center">
                                <div className="w-full flex items-center">
                                  <div
                                    className={`h-1.5 w-full rounded-full transition-colors ${
                                      reached ? 'bg-primary' : 'bg-muted'
                                    }`}
                                  />
                                </div>
                                <span
                                  className={`text-[10px] leading-tight px-0.5 ${
                                    reached ? 'font-semibold text-foreground' : 'text-muted-foreground'
                                  }`}
                                >
                                  {getStatusLabel(st)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </CardHeader>

                  <CardContent>
                    <div className="space-y-3">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-8 bg-muted rounded flex items-center justify-center text-xs font-bold text-muted-foreground overflow-hidden">
                              {item.book.coverImage ? (
                                <img
                                  src={item.book.coverImage}
                                  alt={item.book.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                item.book.title.charAt(0)
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{item.book.title}</p>
                              <p className="text-xs text-muted-foreground">{item.book.author}</p>
                            </div>
                          </div>
                          <div className="text-end">
                            <p className="text-sm font-medium">{formatCurrency(item.unitPrice)}</p>
                            <p className="text-xs text-muted-foreground">
                              {t('orders.qty')}: {item.quantity}
                            </p>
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
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
