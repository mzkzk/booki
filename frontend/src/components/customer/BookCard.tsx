import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
    <Card className="flex flex-col h-full transition-shadow hover:shadow-lg">
      <CardHeader className="pb-2">
        <div className="aspect-[3/4] bg-muted rounded-md flex items-center justify-center mb-2 overflow-hidden">
          {book.coverImage ? (
            <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
          ) : (
            <div className="text-muted-foreground text-4xl font-bold opacity-20">
              {book.title.charAt(0)}
            </div>
          )}
        </div>
        <h3 className="font-semibold text-lg leading-tight line-clamp-2">{book.title}</h3>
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
          onClick={handleAddToCart}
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
  );
}
