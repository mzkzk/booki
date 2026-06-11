import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ShoppingCart, Check } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import type { Book } from '@/types';
import api from '@/lib/api';

interface BookCardProps {
  book: Book;
  onAddToCart: () => void;
}

export function BookCard({ book, onAddToCart }: BookCardProps) {
  const { t } = useTranslation();
  const [isAdding, setIsAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleAddToCart = async () => {
    setIsAdding(true);
    try {
      await api.post('/cart', { bookId: book.id, quantity: 1 });
      setAdded(true);
      onAddToCart();
      setTimeout(() => setAdded(false), 2000);
    } catch (error) {
      console.error('Failed to add to cart:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const outOfStock = book.stock <= 0;

  return (
    <>
      <Card 
        className="flex flex-col h-full transition-all hover:shadow-lg hover:border-primary/50 cursor-pointer group"
        onClick={() => setIsOpen(true)}
      >
        <CardHeader className="pb-2 relative">
          <div className="aspect-[3/4] bg-muted rounded-md flex items-center justify-center mb-2 overflow-hidden relative">
            {book.coverImage ? (
              <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
            ) : (
              <div className="text-muted-foreground text-4xl font-bold opacity-20 transition-transform duration-300 group-hover:scale-110">
                {book.title.charAt(0)}
              </div>
            )}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-white font-medium bg-black/50 px-3 py-1.5 rounded-full text-sm backdrop-blur-sm">
                {t('common.details', { defaultValue: 'View Details' })}
              </span>
            </div>
          </div>
          <h3 className="font-semibold text-lg leading-tight line-clamp-2 group-hover:text-primary transition-colors">{book.title}</h3>
          <p className="text-sm text-muted-foreground">{book.author}</p>
        </CardHeader>
        <CardContent className="flex-1 pb-2">
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold text-primary">{formatCurrency(book.price)}</span>
            {outOfStock ? (
              <Badge variant="destructive">{t('book.out_of_stock')}</Badge>
            ) : book.stock < 5 ? (
              <Badge variant="warning">{t('book.only_left', { count: book.stock })}</Badge>
            ) : (
              <Badge variant="secondary">{t('book.in_stock')}</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">ISBN: {book.isbn}</p>
          {book.description && (
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{book.description}</p>
          )}
        </CardContent>
        <CardFooter>
          <Button
            className="w-full"
            onClick={(e) => {
              e.stopPropagation();
              handleAddToCart();
            }}
            disabled={isAdding || outOfStock || added}
            variant={added ? 'secondary' : 'default'}
          >
            {added ? (
              <>
                <Check className="mr-2 h-4 w-4" />
                {t('book.added')}
              </>
            ) : (
              <>
                <ShoppingCart className="mr-2 h-4 w-4" />
                {t('book.add_to_cart')}
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl w-[95vw] md:w-[90vw] max-h-[90vh] overflow-y-auto p-0 gap-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="sr-only">{book.title}</DialogTitle>
          </DialogHeader>
          <div className="grid md:grid-cols-2 gap-0">
            <div className="bg-muted/30 p-8 flex items-center justify-center">
              <div className="w-full max-w-[300px] aspect-[3/4] bg-background rounded-xl shadow-2xl flex items-center justify-center overflow-hidden border border-border/50">
                {book.coverImage ? (
                  <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-muted-foreground text-8xl font-bold opacity-20">
                    {book.title.charAt(0)}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex flex-col p-8">
              <h2 className="text-3xl md:text-4xl font-extrabold mb-2 text-foreground">{book.title}</h2>
              <p className="text-xl text-muted-foreground mb-6 font-medium">{book.author}</p>
              
              <div className="flex items-center gap-4 mb-8">
                <span className="text-4xl font-black text-primary">{formatCurrency(book.price)}</span>
                {outOfStock ? (
                  <Badge variant="destructive" className="text-base px-3 py-1">{t('book.out_of_stock')}</Badge>
                ) : book.stock < 5 ? (
                  <Badge variant="warning" className="text-base px-3 py-1">{t('book.only_left', { count: book.stock })}</Badge>
                ) : (
                  <Badge variant="secondary" className="text-base px-3 py-1 bg-green-500/10 text-green-600 hover:bg-green-500/20 dark:text-green-400">{t('book.in_stock')}</Badge>
                )}
              </div>

              <div className="space-y-6 mb-8 flex-1">
                <div>
                  <h4 className="font-semibold text-lg mb-2 flex items-center gap-2">
                    {t('book.description', { defaultValue: 'Description' })}
                  </h4>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-line text-[15px]">
                    {book.description || t('book.no_description', { defaultValue: 'No description available for this book.' })}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm bg-accent/30 p-5 rounded-xl border border-border/50">
                  <div>
                    <span className="text-muted-foreground block mb-1 text-xs uppercase tracking-wider font-semibold">ISBN</span>
                    <span className="font-medium text-foreground">{book.isbn}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block mb-1 text-xs uppercase tracking-wider font-semibold">{t('shop.stock', { defaultValue: 'Stock' })}</span>
                    <span className="font-medium text-foreground">{book.stock}</span>
                  </div>
                  {book.section && (
                    <div>
                      <span className="text-muted-foreground block mb-1 text-xs uppercase tracking-wider font-semibold">{t('shop.section', { defaultValue: 'Section' })}</span>
                      <span className="font-medium text-foreground">{book.section}</span>
                    </div>
                  )}
                  {book.category && (
                    <div>
                      <span className="text-muted-foreground block mb-1 text-xs uppercase tracking-wider font-semibold">{t('shop.category', { defaultValue: 'Category' })}</span>
                      <span className="font-medium text-foreground">{book.category}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-auto pt-4 border-t border-border/50">
                <Button
                  size="lg"
                  className="w-full text-lg h-14 rounded-xl shadow-lg hover:shadow-primary/25 transition-all"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddToCart();
                  }}
                  disabled={isAdding || outOfStock || added}
                  variant={added ? 'secondary' : 'default'}
                >
                  {added ? (
                    <>
                      <Check className="mr-3 h-6 w-6" />
                      {t('book.added')}
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="mr-3 h-6 w-6" />
                      {t('book.add_to_cart')}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
