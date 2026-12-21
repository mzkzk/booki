import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ShoppingCart, Check, Heart, BadgeCheck } from 'lucide-react';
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
  const [isFavorited, setIsFavorited] = useState(false);

  const handleAddToCart = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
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

  const isUnavailable = book.isAvailable === false;
  const outOfStock = book.stock <= 0 || isUnavailable;

  return (
    <>
      <div
        className="bg-card border border-border/50 rounded-xl overflow-hidden transition-all hover:shadow-lg hover:shadow-primary/5 hover:border-primary/30 cursor-pointer group flex flex-col"
        onClick={() => setIsOpen(true)}
      >
        <div className="relative p-3 pb-0">
          <div className="aspect-[3/4] bg-muted/30 rounded-lg flex items-center justify-center overflow-hidden relative">
            {book.coverImage ? (
              <img
                src={book.coverImage}
                alt={book.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="text-muted-foreground text-5xl font-bold opacity-15">
                {book.title.charAt(0)}
              </div>
            )}

            <button
              type="button"
              className="absolute top-2 end-2 h-8 w-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center transition-colors hover:bg-black/60"
              onClick={(e) => {
                e.stopPropagation();
                setIsFavorited(!isFavorited);
              }}
            >
              <Heart
                className={`h-4 w-4 transition-colors ${
                  isFavorited ? 'fill-red-500 text-red-500' : 'text-white'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-semibold text-base leading-tight line-clamp-1 group-hover:text-primary transition-colors">
            {book.title}
          </h3>
          <p className="text-sm text-muted-foreground mt-0.5">{book.author}</p>

          <div className="flex items-center justify-between mt-3">
            <span className="text-lg font-bold text-primary">{formatCurrency(book.price)}</span>
            {!outOfStock ? (
              <span className="flex items-center gap-1 text-xs text-green-500 font-medium">
                <BadgeCheck className="h-4 w-4" />
                {t('book.in_stock')}
              </span>
            ) : (
              <span className="text-xs text-destructive font-medium">
                {isUnavailable ? t('books.unavailable') : t('book.out_of_stock')}
              </span>
            )}
          </div>

          <Button
            className="w-full mt-3 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-semibold"
            onClick={handleAddToCart}
            disabled={isAdding || outOfStock || added}
          >
            {added ? (
              <>
                <Check className="me-2 h-4 w-4" />
                {t('book.added')}
              </>
            ) : (
              <>
                <ShoppingCart className="me-2 h-4 w-4" />
                {t('book.add_to_cart')}
              </>
            )}
          </Button>
        </div>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl w-[95vw] md:w-[90vw] max-h-[90vh] overflow-y-auto p-0 gap-0 bg-card border-border/50">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle className="sr-only">{book.title}</DialogTitle>
          </DialogHeader>
          <div className="grid md:grid-cols-2 gap-0">
            <div className="bg-muted/20 p-8 flex items-center justify-center">
              <div className="w-full max-w-[300px] aspect-[3/4] bg-background rounded-xl shadow-2xl flex items-center justify-center overflow-hidden border border-border/50">
                {book.coverImage ? (
                  <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-muted-foreground text-8xl font-bold opacity-15">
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
                {!outOfStock ? (
                  <span className="flex items-center gap-1 text-sm text-green-500 font-medium bg-green-500/10 px-3 py-1 rounded-full">
                    <BadgeCheck className="h-4 w-4" />
                    {t('book.in_stock')}
                  </span>
                ) : (
                  <span className="text-sm text-destructive font-medium bg-destructive/10 px-3 py-1 rounded-full">
                    {isUnavailable ? t('books.unavailable') : t('book.out_of_stock')}
                  </span>
                )}
              </div>

              <div className="space-y-6 mb-8 flex-1">
                <div>
                  <h4 className="font-semibold text-lg mb-2">{t('book.description')}</h4>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-line text-[15px]">
                    {book.description || t('common.no_description')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm bg-accent/30 p-5 rounded-xl border border-border/50">
                  <div>
                    <span className="text-muted-foreground block mb-1 text-xs uppercase tracking-wider font-semibold">
                      {t('book.isbn')}
                    </span>
                    <span className="font-medium text-foreground">{book.isbn}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block mb-1 text-xs uppercase tracking-wider font-semibold">
                      {t('books.stock')}
                    </span>
                    <span className="font-medium text-foreground">{book.stock}</span>
                  </div>
                  {book.section && (
                    <div>
                      <span className="text-muted-foreground block mb-1 text-xs uppercase tracking-wider font-semibold">
                        {t('books.section')}
                      </span>
                      <span className="font-medium text-foreground">{book.section}</span>
                    </div>
                  )}
                  {book.category && (
                    <div>
                      <span className="text-muted-foreground block mb-1 text-xs uppercase tracking-wider font-semibold">
                        {t('books.category')}
                      </span>
                      <span className="font-medium text-foreground">{book.category}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-auto pt-4 border-t border-border/50">
                <Button
                  size="lg"
                  className="w-full text-lg h-14 rounded-xl shadow-lg hover:shadow-primary/25 transition-all bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-semibold"
                  onClick={handleAddToCart}
                  disabled={isAdding || outOfStock || added}
                >
                  {added ? (
                    <>
                      <Check className="me-3 h-6 w-6" />
                      {t('book.added')}
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="me-3 h-6 w-6" />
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
