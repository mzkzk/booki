import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { ExportButton } from '@/components/admin/ExportButton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import {
  RefreshCcw,
  Loader2,
  ShoppingCart,
  Package,
  Eye,
  User,
  Search,
  Lock,
  Unlock,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { useThemeLang } from '@/context/ThemeLangContext';
import { exportWorkbook, type ExportFormat } from '@/lib/export';
import { ORDER_LIFECYCLE_STEPS, type Order } from '@/types';
import { APP_EVENTS, emitAppEvent } from '@/lib/events';
import api from '@/lib/api';

export function OrdersAdminPage() {
  const { t } = useTranslation();
  const { hasPermission, refreshUser } = useAuth();
  const { language } = useThemeLang();
  const isRtl = language === 'ar';
  const canExport = hasPermission('export_data');

  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [refundingOrder, setRefundingOrder] = useState<Order | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewOrder, setViewOrder] = useState<Order | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const { data } = await api.get('/orders');
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      toast({ title: t('toast.error'), description: t('toast.failed_load_orders'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        (order.user?.name || '').toLowerCase().includes(q) ||
        (order.user?.email || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, searchQuery, statusFilter]);

  const confirmRefund = (order: Order) => {
    setRefundingOrder(order);
    setRefundDialogOpen(true);
  };

  const openViewModal = (order: Order) => {
    setViewOrder(order);
    setViewDialogOpen(true);
  };

  const syncOrderInState = async (updated: Partial<Order> | null | undefined) => {
    if (!updated || !updated.id) {
      await fetchOrders();
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === updated.id ? ({ ...o, ...updated } as Order) : o))
    );
    setViewOrder((prev) =>
      prev && prev.id === updated.id ? ({ ...prev, ...updated } as Order) : prev
    );
  };

  const handleRefund = async () => {
    if (!refundingOrder) return;
    setIsUpdating(true);
    setUpdatingOrderId(refundingOrder.id);
    try {
      await api.post(`/orders/${refundingOrder.id}/refund`);
      toast({ title: t('toast.success'), description: t('toast.order_refunded'), variant: 'success' });
      await fetchOrders();
      emitAppEvent(APP_EVENTS.NOTIFICATIONS_UPDATED);
      void refreshUser();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_load_orders'),
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
      setUpdatingOrderId(null);
      setRefundDialogOpen(false);
      setRefundingOrder(null);
    }
  };

  const handleUpdateStatus = async (orderId: string, status: string) => {
    setIsUpdating(true);
    setUpdatingOrderId(orderId);
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { status });
      await syncOrderInState(data);
      toast({ title: t('toast.success'), description: t('toast.order_updated'), variant: 'success' });
      emitAppEvent(APP_EVENTS.NOTIFICATIONS_UPDATED);
      void refreshUser();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
      setUpdatingOrderId(null);
    }
  };

  const handleCloseReview = async (orderId: string) => {
    setIsUpdating(true);
    setUpdatingOrderId(orderId);
    try {
      const { data } = await api.post(`/orders/${orderId}/review/close`);
      await syncOrderInState(data);
      toast({
        title: t('toast.success'),
        description: t('orders.review_closed_success'),
        variant: 'success',
      });
      emitAppEvent(APP_EVENTS.NOTIFICATIONS_UPDATED);
      void refreshUser();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
      setUpdatingOrderId(null);
    }
  };

  const handleReopenReview = async (orderId: string) => {
    setIsUpdating(true);
    setUpdatingOrderId(orderId);
    try {
      const { data } = await api.post(`/orders/${orderId}/review/reopen`);
      await syncOrderInState(data);
      toast({
        title: t('toast.success'),
        description: t('orders.review_reopened_success'),
        variant: 'success',
      });
      emitAppEvent(APP_EVENTS.NOTIFICATIONS_UPDATED);
      void refreshUser();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
      setUpdatingOrderId(null);
    }
  };

  const getStatusLabel = (status: string) =>
    t(`orders.status_${status.toLowerCase()}`, { defaultValue: status });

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
        return <Badge className="bg-blue-600 text-white hover:bg-blue-700">{label}</Badge>;
      case 'OUT_FOR_DELIVERY':
        return <Badge className="bg-purple-600 text-white hover:bg-purple-700">{label}</Badge>;
      case 'DELIVERED':
      case 'COMPLETED':
        return <Badge className="bg-emerald-600 text-white hover:bg-emerald-700">{label}</Badge>;
      case 'PURCHASED':
        return <Badge className="bg-teal-600 text-white hover:bg-teal-700">{label}</Badge>;
      case 'REFUNDED':
        return <Badge variant="warning">{label}</Badge>;
      case 'CANCELLED':
        return <Badge variant="destructive">{label}</Badge>;
      default:
        return <Badge>{label}</Badge>;
    }
  };

  const handleExport = (format: ExportFormat) => {
    if (!canExport) {
      toast({ title: t('toast.error'), description: t('export.no_permission'), variant: 'destructive' });
      return;
    }

    const headers = [
      t('orders.order_id'),
      t('orders.customer'),
      t('auth.email'),
      t('orders.items'),
      t('orders.total'),
      t('orders.status'),
      t('orders.review_open') + ' / ' + t('orders.review_closed'),
      t('wallet.amount'),
      t('orders.date'),
    ];

    const rows = filteredOrders.map((order) => [
      order.id.slice(0, 8).toUpperCase(),
      order.user?.name || '',
      order.user?.email || '',
      order.items.map((item) => `${item.quantity}x ${item.book.title}`).join(', '),
      Number((order.total / 100).toFixed(2)),
      getStatusLabel(order.status),
      order.reviewStatus === 'CLOSED' ? t('orders.review_closed') : t('orders.review_open'),
      order.isCharged ? t('orders.ledger_charged') : t('orders.ledger_pending'),
      formatDate(order.createdAt),
    ]);

    exportWorkbook({
      filenameBase: 'orders',
      format,
      isRtl,
      sheets: [
        {
          name: t('export.orders_sheet'),
          headers,
          rows,
        },
        {
          name: t('export.summary_sheet'),
          headers: [t('export.metric'), t('export.value')],
          rows: [
            [t('reports.totalOrders'), filteredOrders.length],
            [t('orders.status_pending'), filteredOrders.filter((o) => o.status === 'PENDING').length],
            [t('orders.status_delivered'), filteredOrders.filter((o) => ['DELIVERED', 'COMPLETED'].includes(o.status)).length],
            [
              t('reports.totalSales'),
              Number((filteredOrders.reduce((s, o) => s + (o.isCharged ? o.total : 0), 0) / 100).toFixed(2)),
            ],
          ],
        },
      ],
    });
    toast({ title: t('toast.success'), description: t('toast.export_success'), variant: 'success' });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-1">{t('orders.title')}</h1>
            <p className="text-muted-foreground">{t('orders.description')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canExport && <ExportButton onExport={handleExport} />}
            <Button variant="outline" size="sm" onClick={fetchOrders}>
              <RefreshCcw className="me-2 h-4 w-4" />
              {t('common.refresh')}
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('orders.search')}
              className="ps-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-md border bg-card text-sm min-w-[200px]"
          >
            <option value="ALL">{t('codes.all_statuses')}</option>
            {ORDER_LIFECYCLE_STEPS.map((st) => (
              <option key={st} value={st}>
                {getStatusLabel(st)}
              </option>
            ))}
            <option value="PURCHASED">{getStatusLabel('PURCHASED')}</option>
            <option value="COMPLETED">{getStatusLabel('COMPLETED')}</option>
            <option value="REFUNDED">{getStatusLabel('REFUNDED')}</option>
            <option value="CANCELLED">{getStatusLabel('CANCELLED')}</option>
          </select>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-20" />
                <p className="text-muted-foreground">{t('orders.no_orders')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-start">{t('orders.order_id')}</TableHead>
                      <TableHead className="text-start">{t('orders.customer')}</TableHead>
                      <TableHead className="text-start">{t('orders.items')}</TableHead>
                      <TableHead className="text-end">{t('orders.total')}</TableHead>
                      <TableHead className="text-center">{t('orders.status')}</TableHead>
                      <TableHead className="text-center">{t('orders.date')}</TableHead>
                      <TableHead className="text-end">{t('orders.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrders.map((order) => {
                      const isClosed = order.reviewStatus === 'CLOSED';
                      const isTerminal = order.status === 'CANCELLED' || order.status === 'REFUNDED';
                      return (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-sm text-start">
                            #{order.id.slice(0, 8).toUpperCase()}
                          </TableCell>
                          <TableCell className="text-start">
                            <div>
                              <p className="font-medium text-sm">{order.user?.name}</p>
                              <p className="text-xs text-muted-foreground">{order.user?.email}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-start">
                            <div className="text-sm max-w-[240px] truncate">
                              {order.items.map((item, i) => (
                                <span key={item.id}>
                                  {item.quantity}x {item.book.title}
                                  {i < order.items.length - 1 ? ', ' : ''}
                                </span>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-end font-bold">
                            <div>{formatCurrency(order.total)}</div>
                            <span
                              className={`text-[10px] font-medium ${
                                order.isCharged ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {order.isCharged ? t('orders.ledger_charged') : t('orders.ledger_pending')}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex flex-col items-center gap-1">
                              {getStatusBadge(order.status)}
                              <span className="text-[10px] text-muted-foreground">
                                {isClosed ? t('orders.review_closed') : t('orders.review_open')}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm whitespace-nowrap text-center">
                            {formatDate(order.createdAt)}
                          </TableCell>
                          <TableCell className="text-end">
                            <div className="flex items-center justify-end gap-1.5">
                              {!isTerminal && (
                                isClosed ? (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={isUpdating}
                                      onClick={() => handleReopenReview(order.id)}
                                      className="h-8 text-xs border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 whitespace-nowrap"
                                    >
                                      {updatingOrderId === order.id ? (
                                        <Loader2 className="h-3.5 w-3.5 me-1 animate-spin" />
                                      ) : (
                                        <Unlock className="h-3.5 w-3.5 me-1" />
                                      )}
                                      {t('orders.reopen_review')}
                                    </Button>
                                  ) : (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={isUpdating}
                                      onClick={() => handleCloseReview(order.id)}
                                      className="h-8 text-xs border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 whitespace-nowrap"
                                    >
                                      {updatingOrderId === order.id ? (
                                        <Loader2 className="h-3.5 w-3.5 me-1 animate-spin" />
                                      ) : (
                                        <Lock className="h-3.5 w-3.5 me-1" />
                                      )}
                                      {t('orders.close_review')}
                                    </Button>
                                  )
                              )}
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openViewModal(order)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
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
            <AlertDialogDescription>{t('orders.refund_confirm_desc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleRefund} className="bg-yellow-600 text-white hover:bg-yellow-700">
              {t('orders.confirm_refund')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Details Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-3">
              <span>
                {t('orders.order_details')} #{viewOrder?.id.slice(0, 8).toUpperCase()}
              </span>
              {viewOrder && getStatusBadge(viewOrder.status)}
            </DialogTitle>
          </DialogHeader>

          {viewOrder && (
            <div className="space-y-6 mt-2">
              <div className="grid md:grid-cols-2 gap-4">
                {/* Customer Info */}
                <div className="space-y-3 bg-muted/30 p-4 rounded-lg border">
                  <h3 className="font-semibold text-base flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    {t('orders.customer')}
                  </h3>
                  <div className="space-y-1.5 text-sm">
                    <p>
                      <span className="text-muted-foreground">{t('auth.fullName')}:</span>{' '}
                      <span className="font-medium">{viewOrder.user?.name}</span>
                    </p>
                    <p>
                      <span className="text-muted-foreground">{t('auth.email')}:</span>{' '}
                      <span className="font-medium">{viewOrder.user?.email}</span>
                    </p>
                    <p>
                      <span className="text-muted-foreground">{t('orders.date')}:</span>{' '}
                      <span className="font-medium">{formatDate(viewOrder.createdAt)}</span>
                    </p>
                    <div className="flex items-center gap-2 pt-2">
                      <Badge variant="outline">
                        {viewOrder.reviewStatus === 'CLOSED' ? t('orders.review_closed') : t('orders.review_open')}
                      </Badge>
                      <Badge variant="outline" className={viewOrder.isCharged ? 'text-emerald-600' : 'text-amber-600'}>
                        {viewOrder.isCharged ? t('orders.ledger_charged') : t('orders.ledger_pending')}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Review State Controls */}
                <div className="space-y-3 bg-muted/30 p-4 rounded-lg border">
                  <h3 className="font-semibold text-base flex items-center gap-2">
                    <Lock className="h-4 w-4 text-primary" />
                    {t('orders.change_status')}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={isUpdating || viewOrder.status === 'CANCELLED' || viewOrder.status === 'REFUNDED'}
                      onClick={() => handleCloseReview(viewOrder.id)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {updatingOrderId === viewOrder.id ? (
                        <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 me-1.5" />
                      )}
                      {t('orders.close_review')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isUpdating || viewOrder.status === 'CANCELLED' || viewOrder.status === 'REFUNDED'}
                      onClick={() => handleReopenReview(viewOrder.id)}
                      className="border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                    >
                      {updatingOrderId === viewOrder.id ? (
                        <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5 me-1.5" />
                      )}
                      {t('orders.reopen_review')}
                    </Button>
                  </div>
                  <Separator />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(viewOrder.id, 'CANCELLED')}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      {t('orders.status_cancelled')}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isUpdating || !viewOrder.isCharged}
                      onClick={() => {
                        setViewDialogOpen(false);
                        confirmRefund(viewOrder);
                      }}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      {t('orders.refund')}
                    </Button>
                  </div>
                </div>
              </div>

              {/* 6-Step Lifecycle Status Controls */}
              <div className="space-y-3 bg-muted/30 p-4 rounded-lg border">
                <h3 className="font-semibold text-base flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" />
                  {t('orders.status')}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ORDER_LIFECYCLE_STEPS.map((st, idx) => (
                    <Button
                      key={st}
                      variant={viewOrder.status === st ? 'default' : 'outline'}
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(viewOrder.id, st)}
                      className="justify-start h-auto py-2 px-3 text-start"
                    >
                      <span className="font-mono text-xs opacity-70 me-1.5">{idx + 1}.</span>
                      <span className="text-xs leading-tight">{getStatusLabel(st)}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Order Items */}
              <div>
                <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-primary" />
                  {t('orders.items')}
                </h3>
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="text-start">{t('books.book_title')}</TableHead>
                        <TableHead className="text-center">{t('orders.qty')}</TableHead>
                        <TableHead className="text-end">{t('books.price')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {viewOrder.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="text-start">
                            <p className="font-medium">{item.book.title}</p>
                            <p className="text-xs text-muted-foreground">{item.book.author}</p>
                          </TableCell>
                          <TableCell className="text-center">{item.quantity}</TableCell>
                          <TableCell className="text-end font-medium">{formatCurrency(item.unitPrice)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="bg-muted/50 p-4 flex justify-between items-center border-t">
                    <span className="font-bold text-lg">{t('orders.total')}</span>
                    <span className="font-black text-xl text-primary">{formatCurrency(viewOrder.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
