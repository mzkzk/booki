import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BookCard } from '@/components/customer/BookCard';
import { CartDrawer } from '@/components/customer/CartDrawer';
import { Navbar } from '@/components/customer/Navbar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, BookOpen, Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import type { Book } from '@/types';
import api from '@/lib/api';
import { useSettings } from '@/context/SettingsContext';

export function ShopPage() {
  const { t } = useTranslation();
  const [books, setBooks] = useState<Book[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<Book[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cartCount, setCartCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { settings } = useSettings();

  useEffect(() => {
    fetchBooks();
    fetchCartCount();
  }, []);

  useEffect(() => {
    const filtered = books.filter((book) => {
      const matchesSearch =
        book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.isbn.includes(searchQuery);

      const matchesSection = selectedSection === 'all' || book.section === selectedSection;
      const matchesCategory = selectedCategory === 'all' || book.category === selectedCategory;

      return matchesSearch && matchesSection && matchesCategory;
    });
    setFilteredBooks(filtered);
  }, [searchQuery, selectedSection, selectedCategory, books]);

  const uniqueSections = Array.from(new Set(books.map((b) => b.section).filter(Boolean))) as string[];
  const uniqueCategories = Array.from(new Set(books.map((b) => b.category).filter(Boolean))) as string[];

  const fetchBooks = async () => {
    try {
      const { data } = await api.get('/books');
      setBooks(data);
      setFilteredBooks(data);
    } catch (error) {
      console.error('Failed to fetch books:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCartCount = async () => {
    try {
      const { data } = await api.get('/cart');
      setCartCount(data.reduce((sum: number, item: any) => sum + item.quantity, 0));
    } catch {
      setCartCount(0);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar>
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="text-sm">
            {t('shop.balance')}: {formatCurrency(user?.wallet?.balance || 0)}
          </Badge>
          <CartDrawer cartCount={cartCount} onCartUpdate={fetchCartCount} />
        </div>
      </Navbar>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight mb-2">{t('shop.title')}</h1>
          <p className="text-muted-foreground">{t('shop.description')}</p>
        </div>

        <div className="flex flex-col md:flex-row gap-2 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('shop.search')}
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={!settings?.showProducts}
            />
          </div>
          
          <div className="flex gap-2 w-full md:w-auto">
            <Select value={selectedSection} onValueChange={setSelectedSection} disabled={!settings?.showProducts}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder={t('shop.all_sections')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('shop.all_sections')}</SelectItem>
                {uniqueSections.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedCategory} onValueChange={setSelectedCategory} disabled={!settings?.showProducts}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder={t('shop.all_categories')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('shop.all_categories')}</SelectItem>
                {uniqueCategories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(searchQuery || selectedSection !== 'all' || selectedCategory !== 'all') && (
            <Button 
              variant="ghost" 
              onClick={() => {
                setSearchQuery('');
                setSelectedSection('all');
                setSelectedCategory('all');
              }}
            >
              {t('common.cancel')}
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : !settings?.showProducts ? (
          <div className="text-center py-20 border rounded-xl bg-card">
            <BookOpen className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-20" />
            <h3 className="text-lg font-medium text-muted-foreground">{t('shop.products_hidden_title')}</h3>
            <p className="text-sm text-muted-foreground">{t('shop.products_hidden_desc')}</p>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="text-center py-20">
            <BookOpen className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-20" />
            <h3 className="text-lg font-medium text-muted-foreground">{t('shop.no_books')}</h3>
            <p className="text-sm text-muted-foreground">{t('shop.try_adjusting')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredBooks.map((book) => (
              <BookCard key={book.id} book={book} onAddToCart={fetchCartCount} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
