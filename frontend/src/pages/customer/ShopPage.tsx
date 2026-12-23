import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BookCard } from '@/components/customer/BookCard';
import { CartDrawer } from '@/components/customer/CartDrawer';
import { Navbar } from '@/components/customer/Navbar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Search,
  BookOpen,
  Loader2,
  ArrowRight,
  Download,
  Monitor,
  Shield,
  RotateCcw,
  Globe,
  MessageCircle,
  Share2,
  Mail,
  LayoutGrid,
  List,
  BookMarked,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import type { Book } from '@/types';
import api from '@/lib/api';
import { useSettings } from '@/context/SettingsContext';

interface ShopStats {
  totalBooks: number;
  totalUsers: number;
}

export function ShopPage() {
  const { t } = useTranslation();
  const [books, setBooks] = useState<Book[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<Book[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [cartCount, setCartCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<ShopStats>({ totalBooks: 0, totalUsers: 0 });
  const { user } = useAuth();
  const { settings } = useSettings();

  useEffect(() => {
    fetchBooks();
    fetchCartCount();
    fetchStats();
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

    if (sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (sortBy === 'price_low') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_high') {
      filtered.sort((a, b) => b.price - a.price);
    }

    setFilteredBooks(filtered);
  }, [searchQuery, selectedSection, selectedCategory, sortBy, books]);

  const uniqueSections = Array.from(new Set(books.map((b) => b.section).filter(Boolean))) as string[];
  const uniqueCategories = Array.from(new Set(books.map((b) => b.category).filter(Boolean))) as string[];

  const fetchBooks = async () => {
    try {
      const { data } = await api.get('/books?all=false');
      const availableBooks = Array.isArray(data)
        ? data.filter((book: Book) => book.isAvailable !== false)
        : [];
      setBooks(availableBooks);
      setFilteredBooks(availableBooks);
    } catch (error) {
      console.error('Failed to fetch books:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCartCount = async (nextCount?: number) => {
    if (typeof nextCount === 'number') {
      setCartCount(nextCount);
      return;
    }
    try {
      const { data } = await api.get('/cart');
      setCartCount(Array.isArray(data) ? data.reduce((sum: number, item: any) => sum + item.quantity, 0) : 0);
    } catch {
      setCartCount(0);
    }
  };

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/books/stats');
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={t('shop.search_placeholder')}
      >
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm hidden sm:flex border-primary/30 bg-primary/5">
            {t('shop.balance')}: {formatCurrency(user?.wallet?.balance || 0)}
          </Badge>
          <CartDrawer
            cartCount={cartCount}
            onCartUpdate={fetchCartCount}
            onOrderPlaced={() => {
              void fetchBooks();
              void fetchStats();
            }}
          />
        </div>
      </Navbar>

      <section className="relative hero-gradient overflow-hidden">
        <div className="container mx-auto px-4 py-16 md:py-24 relative z-10">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/10 rounded-full px-4 py-2 mb-6">
                <BookMarked className="h-4 w-4 text-purple-300" />
                <span className="text-sm text-purple-200">{t('shop.hero_badge')}</span>
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6">
                {t('shop.hero_title_1')}
                <br />
                <span className="text-gradient-purple">{t('shop.hero_title_2')}</span>
              </h1>
              <p className="text-lg text-purple-200/70 mb-8 max-w-lg">
                {t('shop.hero_description')}
              </p>
              <div className="flex flex-wrap gap-4">
                <Button
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-white px-8"
                  onClick={() => document.getElementById('books')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                >
                  {t('shop.browse_books')}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
            </div>
            <div className="hidden md:flex justify-center">
              <div className="relative">
                <div className="w-72 h-80 bg-gradient-to-br from-purple-600/30 to-purple-900/30 rounded-2xl backdrop-blur-sm border border-white/10 flex items-center justify-center">
                  <div className="w-48 h-64 bg-gradient-to-br from-purple-800 to-indigo-900 rounded-lg shadow-2xl flex items-center justify-center border border-white/20 transform rotate-3 hover:rotate-0 transition-transform">
                    <BookOpen className="h-16 w-16 text-white/40" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 pb-12 relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            <div className="flex items-center gap-4 bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4">
              <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalBooks}+</p>
                <p className="text-sm text-purple-200/60">{t('shop.stat_books')}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4">
              <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                <svg className="h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalUsers}+</p>
                <p className="text-sm text-purple-200/60">{t('shop.stat_customers')}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4">
              <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                <svg className="h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">24/7</p>
                <p className="text-sm text-purple-200/60">{t('shop.stat_support')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="books" className="container mx-auto px-4 py-12 scroll-mt-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl md:text-3xl font-extrabold">{t('shop.popular_books')}</h2>
        </div>

        <div className="flex flex-col md:flex-row gap-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('shop.search')}
              className="pl-10 bg-secondary/50 border-border/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={!settings?.showProducts}
            />
          </div>

          <div className="flex gap-3 flex-wrap">
            <Select value={selectedSection} onValueChange={setSelectedSection} disabled={!settings?.showProducts}>
              <SelectTrigger className="w-full md:w-[160px] bg-secondary/50 border-border/50">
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
              <SelectTrigger className="w-full md:w-[160px] bg-secondary/50 border-border/50">
                <SelectValue placeholder={t('shop.all_categories')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('shop.all_categories')}</SelectItem>
                {uniqueCategories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy} disabled={!settings?.showProducts}>
              <SelectTrigger className="w-full md:w-[160px] bg-secondary/50 border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{t('shop.newest_first')}</SelectItem>
                <SelectItem value="oldest">{t('shop.oldest_first') || 'Oldest First'}</SelectItem>
                <SelectItem value="price_low">{t('shop.price_low') || 'Price: Low to High'}</SelectItem>
                <SelectItem value="price_high">{t('shop.price_high') || 'Price: High to Low'}</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex border border-border/50 rounded-lg overflow-hidden bg-secondary/50">
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-10 w-10 rounded-none"
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-10 w-10 rounded-none"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : !settings?.showProducts ? (
          <div className="text-center py-20 border rounded-xl bg-card border-border/50">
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
          <div className={viewMode === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
            : 'flex flex-col gap-4'
          }>
            {filteredBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onAddToCart={fetchCartCount}
              />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-border/50 bg-secondary/30">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { icon: Download, title: t('shop.feature_download'), desc: t('shop.feature_download_desc') },
              { icon: Monitor, title: t('shop.feature_read'), desc: t('shop.feature_read_desc') },
              { icon: Shield, title: t('shop.feature_payment'), desc: t('shop.feature_payment_desc') },
              { icon: RotateCcw, title: t('shop.feature_refund'), desc: t('shop.feature_refund_desc') },
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">{feature.title}</p>
                  <p className="text-sm text-muted-foreground">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 bg-card/50">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 font-bold text-xl mb-4">
                <BookOpen className="h-6 w-6 text-primary" />
                {t('common.app_name')}
              </div>
              <p className="text-sm text-muted-foreground whitespace-pre-line mb-4">
                {t('shop.footer_description')}
              </p>
              <div className="flex gap-3">
                {[Globe, MessageCircle, Share2, Mail].map((Icon, i) => (
                  <a
                    key={i}
                    href="#"
                    className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('shop.footer_shop')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_all_books')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_categories')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_best_sellers')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_new_arrivals')}</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('shop.footer_customer_service')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_help_center')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_contact_us')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_refund_policy')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_shipping_policy')}</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('shop.footer_company')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_about_us')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_privacy_policy')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_terms')}</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">{t('shop.footer_faq')}</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('shop.footer_newsletter')}</h4>
              <p className="text-sm text-muted-foreground mb-4">{t('shop.footer_newsletter_desc')}</p>
              <div className="flex gap-2">
                <Input placeholder={t('shop.footer_email_placeholder')} className="bg-secondary/50 border-border/50" />
                <Button className="bg-primary hover:bg-primary/90 shrink-0">{t('shop.footer_subscribe')}</Button>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-border/50">
          <div className="container mx-auto px-4 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">{t('shop.footer_copyright')}</p>
            <div className="flex items-center gap-4 text-muted-foreground">
              <span className="text-sm font-semibold">VISA</span>
              <span className="text-sm font-semibold">Mastercard</span>
              <span className="text-sm font-semibold">PayPal</span>
              <span className="text-sm font-semibold">Apple Pay</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
