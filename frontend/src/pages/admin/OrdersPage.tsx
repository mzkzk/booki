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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { RefreshCcw, Loader2, ShoppingCart, Package, Eye, Edit, User, Plus, Download } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import type { Order } from '@/types';
import api from '@/lib/api';
import * as XLSX from 'xlsx';

export function OrdersAdminPage() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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

  const openViewModal = (order: Order) => {
    setViewOrder(order);
    setViewDialogOpen(true);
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

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { status });
      toast({ title: t('toast.success'), description: t('toast.order_updated', { defaultValue: 'Order updated' }), variant: 'success' });
      fetchOrders();
      // Update the view modal if it's showing this order
      if (viewOrder && viewOrder.id === orderId) {
        setViewOrder(data);
      }
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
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
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => openViewModal(order)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="icon">
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuLabel>{t('orders.change_status', { defaultValue: 'Change Status' })}</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleUpdateStatus(order.id, 'PENDING')}>
                                  {t('orders.status_pending')}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleUpdateStatus(order.id, 'PURCHASED')}>
                                  {t('orders.status_purchased')}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleUpdateStatus(order.id, 'SHIPPED')}>
                                  {t('orders.status_shipped')}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleUpdateStatus(order.id, 'COMPLETED')}>
                                  {t('orders.status_completed')}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleUpdateStatus(order.id, 'CANCELLED')} className="text-destructive font-medium">
                                  {t('orders.status_cancelled')}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => confirmRefund(order)} className="text-destructive font-medium">
                                  {t('orders.refund')}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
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

      {/* View Details Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{t('orders.order_details', { defaultValue: 'Order Details' })} #{viewOrder?.id.slice(0, 8).toUpperCase()}</span>
              {viewOrder && getStatusBadge(viewOrder.status)}
            </DialogTitle>
          </DialogHeader>
          
          {viewOrder && (
            <div className="space-y-8 mt-4">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Customer Info */}
                <div className="space-y-4 bg-muted/30 p-4 rounded-lg border">
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <User className="h-5 w-5 text-primary" />
                    {t('orders.customer')}
                  </h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="text-muted-foreground">{t('auth.fullName', { defaultValue: 'Name' })}:</span> <span className="font-medium">{viewOrder.user?.name}</span></p>
                    <p><span className="text-muted-foreground">{t('auth.email', { defaultValue: 'Email' })}:</span> <span className="font-medium">{viewOrder.user?.email}</span></p>
                    <p><span className="text-muted-foreground">{t('orders.date')}:</span> <span className="font-medium">{formatDate(viewOrder.createdAt)}</span></p>
                  </div>
                </div>

                {/* Status Controls */}
                <div className="space-y-4 bg-muted/30 p-4 rounded-lg border">
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <Package className="h-5 w-5 text-primary" />
                    {t('orders.status', { defaultValue: 'Status Controls' })}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      variant={viewOrder.status === 'PENDING' ? 'default' : 'outline'} 
                      size="sm" 
                      onClick={() => handleUpdateStatus(viewOrder.id, 'PENDING')}
                    >
                      {t('orders.status_pending')}
                    </Button>
                    <Button 
                      variant={viewOrder.status === 'PURCHASED' ? 'default' : 'outline'} 
                      size="sm" 
                      onClick={() => handleUpdateStatus(viewOrder.id, 'PURCHASED')}
                      className={viewOrder.status === 'PURCHASED' ? 'bg-green-600 hover:bg-green-700' : ''}
                    >
                      {t('orders.status_purchased')}
                    </Button>
                    <Button 
                      variant={viewOrder.status === 'SHIPPED' ? 'default' : 'outline'} 
                      size="sm" 
                      onClick={() => handleUpdateStatus(viewOrder.id, 'SHIPPED')}
                      className={viewOrder.status === 'SHIPPED' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                    >
                      {t('orders.status_shipped')}
                    </Button>
                    <Button 
                      variant={viewOrder.status === 'COMPLETED' ? 'default' : 'outline'} 
                      size="sm" 
                      onClick={() => handleUpdateStatus(viewOrder.id, 'COMPLETED')}
                    >
                      {t('orders.status_completed')}
                    </Button>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleUpdateStatus(viewOrder.id, 'CANCELLED')}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      {t('orders.status_cancelled')}
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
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

              {/* Order Items */}
              <div>
                <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-primary" />
                  {t('orders.items')}
                </h3>
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>{t('books.book_title', { defaultValue: 'Book' })}</TableHead>
                        <TableHead className="text-center">{t('orders.qty')}</TableHead>
                        <TableHead className="text-end">{t('books.price', { defaultValue: 'Price' })}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {viewOrder.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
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
