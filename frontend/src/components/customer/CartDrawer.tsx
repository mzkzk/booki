import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ShoppingCart, Minus, Plus, Trash2, Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import type { CartItem } from '@/types';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { APP_EVENTS, emitAppEvent } from '@/lib/events';

// Simple Sheet component since we haven't generated it
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface CartDrawerProps {
  cartCount: number;
  onCartUpdate: (nextCount?: number) => void | Promise<void>;
  onOrderPlaced?: () => void | Promise<void>;
}

export function CartDrawer({ cartCount, onCartUpdate, onOrderPlaced }: CartDrawerProps) {
  const { t } = useTranslation();
  const { refreshUser } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      fetchCart();
    }
  }, [isOpen]);

  const fetchCart = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/cart');
      setItems(data);
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_cart'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const updateQuantity = async (itemId: string, quantity: number) => {
    try {
      if (quantity <= 0) {
        await api.delete(`/cart/${itemId}`);
      } else {
        await api.put(`/cart/${itemId}`, { quantity });
      }
      fetchCart();
      onCartUpdate();
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_update_cart'), variant: 'destructive' });
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart');
      setItems([]);
      onCartUpdate(0);
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_clear_cart'), variant: 'destructive' });
    }
  };

  const checkout = async () => {
    if (items.length === 0) return;
    setIsCheckingOut(true);
    try {
      const cartItemIds = items.map((item) => item.id);
      await api.post('/orders', { cartItemIds });
      setItems([]);
      onCartUpdate(0);
      setIsOpen(false);
      toast({ title: t('toast.success'), description: t('toast.order_placed'), variant: 'success' });
      emitAppEvent(APP_EVENTS.NOTIFICATIONS_UPDATED);
      void refreshUser();
      void onOrderPlaced?.();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_update_cart'),
        variant: 'destructive',
      });
    } finally {
      setIsCheckingOut(false);
    }
  };

  const total = items.reduce((sum, item) => sum + item.book.price * item.quantity, 0);
  const hasUnavailableItems = items.some((item) => item.book.isAvailable === false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" className="relative">
          <ShoppingCart className="h-5 w-5" />
          {cartCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs">
              {cartCount}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            {t('cart.title')} ({items.length} {t('cart.items')})
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <ShoppingCart className="h-12 w-12 mx-auto mb-2 opacity-20" />
            <p>{t('cart.empty')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-4 p-3 rounded-lg border">
                <div className="h-16 w-12 bg-muted rounded flex items-center justify-center text-xs font-bold text-muted-foreground">
                  {item.book.title.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{item.book.title}</p>
                  <p className="text-sm text-muted-foreground">{item.book.author}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-sm font-semibold text-primary">
                      {formatCurrency(item.book.price)}
                    </p>
                    {item.book.isAvailable === false && (
                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0 h-4">
                        {t('books.unavailable')}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-8 text-center font-medium">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    disabled={item.book.isAvailable === false || item.quantity >= item.book.stock}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  onClick={() => updateQuantity(item.id, 0)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <Separator />

            <div className="flex items-center justify-between text-lg font-bold">
              <span>{t('cart.total')}</span>
              <span>{formatCurrency(total)}</span>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={clearCart}>
                {t('cart.clear')}
              </Button>
              <Button className="flex-1" onClick={checkout} disabled={isCheckingOut || hasUnavailableItems}>
                {isCheckingOut ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('common.processing')}
                  </>
                ) : (
                  `${t('cart.checkout')} (${formatCurrency(total)})`
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
