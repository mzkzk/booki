import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { RefreshCcw, Loader2, PackageCheck, PackageX, Clock, ShoppingCart } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import type { Order } from '@/types';
import api from '@/lib/api';

export function OrdersAdminPage() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [refundingOrder, setRefundingOrder] = useState<Order | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const { data } = await api.get('/orders');
      setOrders(data);
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_orders'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const confirmRefund = (order: Order) => {
    setRefundingOrder(order);
    setRefundDialogOpen(true);
  };

  const handleRefund = async () => {
    if (!refundingOrder) return;
    try {
      await api.post(`/orders/${refundingOrder.id}/refund`);
      toast({ title: t('toast.success'), description: t('toast.order_refunded'), variant: 'success' });
      fetchOrders();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_load_orders'),
        variant: 'destructive',
      });
    } finally {
      setRefundDialogOpen(false);
      setRefundingOrder(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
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
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight mb-2">{t('orders.title')}</h1>
            <p className="text-muted-foreground">{t('orders.description')}</p>
          </div>
          <Button variant="outline" onClick={fetchOrders}>
            <RefreshCcw className="mr-2 h-4 w-4" />
            {t('common.refresh')}
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-20" />
                <p className="text-muted-foreground">{t('orders.no_orders')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('orders.order_id')}</TableHead>
                      <TableHead>{t('orders.customer')}</TableHead>
                      <TableHead>{t('orders.items')}</TableHead>
                      <TableHead className="text-end">{t('orders.total')}</TableHead>
                      <TableHead>{t('orders.status')}</TableHead>
                      <TableHead>{t('orders.date')}</TableHead>
                      <TableHead className="text-end">{t('orders.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-sm">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{order.user?.name}</p>
                            <p className="text-xs text-muted-foreground">{order.user?.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {order.items.map((item, i) => (
                              <div key={item.id}>
                                {item.quantity}x {item.book.title}
                                {i < order.items.length - 1 && ', '}
                              </div>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-end font-bold">
                          {formatCurrency(order.total)}
                        </TableCell>
                        <TableCell>{getStatusBadge(order.status)}</TableCell>
                        <TableCell className="text-sm whitespace-nowrap">
                          {formatDate(order.createdAt)}
                        </TableCell>
                        <TableCell className="text-end">
                          {order.status === 'COMPLETED' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => confirmRefund(order)}
                            >
                              <RefreshCcw className="mr-2 h-3 w-3" />
                              {t('orders.refund')}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Refund Confirmation */}
      <AlertDialog open={refundDialogOpen} onOpenChange={setRefundDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('orders.refund_confirm_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('orders.refund_confirm_desc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleRefund} className="bg-yellow-600 text-white hover:bg-yellow-700">
              {t('orders.confirm_refund')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
