import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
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
  Plus,
  Pencil,
  Trash2,
  Search,
  Loader2,
  BookOpen,
  ImageUp,
  TrendingUp,
  AlertTriangle,
  Layers,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Download,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { useThemeLang } from '@/context/ThemeLangContext';
import { exportWorkbook, type ExportFormat } from '@/lib/export';
import type { Book } from '@/types';
import api from '@/lib/api';

export function BooksPage() {
  const { t } = useTranslation();
  const { hasPermission } = useAuth();
  const { language } = useThemeLang();
  const isRtl = language === 'ar';
  const canExport = hasPermission('export_data');

  const [books, setBooks] = useState<Book[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'unavailable'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [isLoading, setIsLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Dialogs
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    price: '',
    stock: '',
    isAvailable: true,
    description: '',
    coverImage: '',
    section: '',
    category: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const { toast } = useToast();

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(8);

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      const { data } = await api.get('/books?all=true');
      setBooks(Array.isArray(data) ? data : []);
    } catch {
      toast({ title: t('toast.error'), description: t('toast.failed_load_books'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const uniqueAuthors = useMemo(
    () => Array.from(new Set(books.map((b) => b.author).filter(Boolean))),
    [books]
  );
  const uniqueCategories = useMemo(
    () => Array.from(new Set(books.map((b) => b.category || '').filter(Boolean))),
    [books]
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = books.filter((book) => {
      const matchesSearch =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q);
      const matchesAuthor = !authorFilter || book.author === authorFilter;
      const matchesCategory = !categoryFilter || (book.category || '') === categoryFilter;
      const isAvail = book.isAvailable !== false;
      const matchesAvail =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && isAvail) ||
        (availabilityFilter === 'unavailable' && !isAvail);
      return matchesSearch && matchesAuthor && matchesCategory && matchesAvail;
    });

    return [...list].sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });
  }, [books, searchQuery, authorFilter, categoryFilter, availabilityFilter, sortOrder]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, authorFilter, categoryFilter, availabilityFilter, sortOrder, itemsPerPage]);

  const handleToggleAvailability = async (book: Book) => {
    const nextValue = book.isAvailable === false;
    setTogglingId(book.id);
    try {
      const { data } = await api.patch(`/books/${book.id}/availability`, {
        isAvailable: nextValue,
      });
      setBooks((prev) => prev.map((b) => (b.id === book.id ? { ...b, isAvailable: data.isAvailable } : b)));
      toast({
        title: t('toast.success'),
        description: nextValue ? t('books.available_to_client') : t('books.unavailable'),
        variant: 'success',
      });
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_save_book'),
        variant: 'destructive',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleExport = (format: ExportFormat) => {
    if (!canExport) {
      toast({ title: t('toast.error'), description: t('export.no_permission'), variant: 'destructive' });
      return;
    }

    const headers = [
      t('books.book_title'),
      t('books.author'),
      t('books.isbn'),
      t('books.category'),
      t('books.section'),
      t('books.price'),
      t('books.stock'),
      t('books.availability'),
    ];

    const rows = filteredBooks.map((b) => [
      b.title,
      b.author,
      b.isbn,
      b.category || t('books.uncategorized'),
      b.section || '',
      Number((b.price / 100).toFixed(2)),
      b.stock,
      b.isAvailable !== false ? t('books.available_to_client') : t('books.unavailable'),
    ]);

    exportWorkbook({
      filenameBase: 'books',
      format,
      isRtl,
      sheets: [
        {
          name: t('export.books_sheet'),
          headers,
          rows,
        },
        {
          name: t('export.summary_sheet'),
          headers: [t('export.metric'), t('export.value')],
          rows: [
            [t('books.total_books'), filteredBooks.length],
            [t('books.available_to_client'), filteredBooks.filter((b) => b.isAvailable !== false).length],
            [t('books.unavailable'), filteredBooks.filter((b) => b.isAvailable === false).length],
            [t('books.total_inventory'), filteredBooks.reduce((s, b) => s + b.stock, 0)],
          ],
        },
      ],
    });
    toast({ title: t('toast.success'), description: t('toast.export_success'), variant: 'success' });
  };

  const openCreateDialog = () => {
    setEditingBook(null);
    setFormData({
      title: '',
      author: '',
      isbn: '',
      price: '',
      stock: '',
      isAvailable: true,
      description: '',
      coverImage: '',
      section: '',
      category: '',
    });
    setSelectedFile(null);
    setImagePreview(null);
    setDialogOpen(true);
  };

  const openEditDialog = (book: Book) => {
    setEditingBook(book);
    setFormData({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      price: (book.price / 100).toFixed(2),
      stock: book.stock.toString(),
      isAvailable: book.isAvailable !== false,
      description: book.description || '',
      coverImage: book.coverImage || '',
      section: book.section || '',
      category: book.category || '',
    });
    setSelectedFile(null);
    setImagePreview(book.coverImage || null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let coverImagePath = formData.coverImage;

      if (selectedFile) {
        const uploadData = new FormData();
        uploadData.append('image', selectedFile);
        const { data: uploadResult } = await api.post('/upload', uploadData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        coverImagePath = uploadResult.url || uploadResult.imageUrl;
      }

      const payload = {
        ...formData,
        coverImage: coverImagePath,
        price: Math.round(parseFloat(formData.price) * 100),
        stock: parseInt(formData.stock, 10),
        isAvailable: Boolean(formData.isAvailable),
      };

      if (editingBook) {
        await api.put(`/books/${editingBook.id}`, payload);
        toast({ title: t('toast.success'), description: t('toast.book_updated'), variant: 'success' });
      } else {
        await api.post('/books', payload);
        toast({ title: t('toast.success'), description: t('toast.book_created'), variant: 'success' });
      }

      setDialogOpen(false);
      fetchBooks();
    } catch (error: any) {
      const errorData = error.response?.data;
      let errorMsg = errorData?.error || t('toast.failed_save_book');
      if (errorData?.details?.length) {
        errorMsg = errorData.details.map((d: any) => `${d.path}: ${d.message}`).join('\n');
      }
      toast({
        title: t('toast.error'),
        description: errorMsg,
        variant: 'destructive',
      });
    }
  };

  const confirmDelete = (book: Book) => {
    setDeletingBook(book);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingBook) return;
    try {
      await api.delete(`/books/${deletingBook.id}`);
      toast({ title: t('toast.success'), description: t('toast.book_deleted'), variant: 'success' });
      fetchBooks();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_save_book'),
        variant: 'destructive',
      });
    } finally {
      setDeleteDialogOpen(false);
      setDeletingBook(null);
    }
  };

  // Metrics
  const totalInventoryValue = books.reduce((sum, book) => sum + book.price * book.stock, 0);
  const outOfStockCount = books.filter((book) => book.stock === 0).length;
  const totalInventoryCount = books.reduce((sum, book) => sum + book.stock, 0);
  const totalBooksCount = books.length;

  // Pagination logic
  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / itemsPerPage));
  const paginatedBooks = filteredBooks.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getCategoryColor = (category: string) => {
    if (!category) return 'bg-secondary text-secondary-foreground';
    const cat = category.toLowerCase();
    if (cat.includes('رواية') || cat.includes('novel') || cat.includes('fiction'))
      return 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20';
    if (cat.includes('رومانسية') || cat.includes('romance'))
      return 'bg-purple-500/10 text-purple-500 border border-purple-500/20';
    if (cat.includes('ديستوبيا') || cat.includes('dystopian'))
      return 'bg-red-500/10 text-red-500 border border-red-500/20';
    if (cat.includes('كلاسيكية') || cat.includes('classic'))
      return 'bg-blue-500/10 text-blue-500 border border-blue-500/20';
    return 'bg-secondary text-secondary-foreground';
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-lg bg-card border flex items-center justify-center shrink-0">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight mb-0.5">{t('books.manage_books')}</h1>
              <p className="text-muted-foreground text-sm">{t('books.manage_inventory_desc')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {canExport && (
              <>
                <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')}>
                  <FileSpreadsheet className="me-2 h-4 w-4 text-emerald-500" />
                  {t('export.excel_short')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
                  <Download className="me-2 h-4 w-4" />
                  {t('export.csv_short')}
                </Button>
              </>
            )}
            <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90">
              <Plus className="me-2 h-4 w-4" />
              {t('books.add_new_book')}
            </Button>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-s-4 border-s-purple-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t('books.total_books')}</CardTitle>
              <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                <Layers className="h-5 w-5 text-purple-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalBooksCount}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('books.books_in_store')}</p>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-blue-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t('books.total_inventory')}</CardTitle>
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <ImageUp className="h-5 w-5 text-blue-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalInventoryCount}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('books.copies_available')}</p>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-amber-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-amber-500">{t('books.out_of_stock')}</CardTitle>
              <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-500">{outOfStockCount}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('books.unavailable_book')}</p>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-emerald-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-emerald-500">{t('books.total_value')}</CardTitle>
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-emerald-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-500">{formatCurrency(totalInventoryValue)}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('books.total_inventory_value')}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row gap-3 bg-card/50 p-2 rounded-lg border shadow-sm">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('books.search_placeholder')}
                className="ps-10 bg-transparent border-0 focus-visible:ring-0 shadow-none h-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="hidden lg:block w-[1px] bg-border my-2" />
          <div className="flex gap-2 flex-wrap lg:flex-nowrap">
            <select
              value={authorFilter}
              onChange={(e) => setAuthorFilter(e.target.value)}
              className="h-10 px-3 py-2 bg-transparent border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary min-w-[140px]"
            >
              <option value="">{t('books.all_authors')}</option>
              {uniqueAuthors.map((author) => (
                <option key={author} value={author}>
                  {author}
                </option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 px-3 py-2 bg-transparent border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary min-w-[120px]"
            >
              <option value="">{t('books.category_filter')}</option>
              {uniqueCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'available' | 'unavailable')}
              className="h-10 px-3 py-2 bg-transparent border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary min-w-[140px]"
            >
              <option value="all">{t('books.availability')}: {t('dashboard.all_orders').split(' ')[0]}</option>
              <option value="available">{t('books.available_to_client')}</option>
              <option value="unavailable">{t('books.unavailable')}</option>
            </select>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="h-10 px-3 py-2 bg-muted/50 border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary font-medium min-w-[130px]"
            >
              <option value="newest">{t('books.sort_newest')}</option>
              <option value="oldest">{t('books.sort_oldest')}</option>
            </select>
          </div>
        </div>

        {/* Data Table */}
        <Card className="bg-card/50 shadow-sm border-x-0 sm:border-x">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredBooks.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-20" />
                <p className="text-muted-foreground">{t('books.no_books')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-start">
                  <thead className="text-muted-foreground border-b border-border/50 bg-muted/30">
                    <tr>
                      <th className="py-4 px-4 font-medium text-start">{t('books.book_col')}</th>
                      <th className="py-4 px-4 font-medium text-start">{t('books.author')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('books.category_col')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('books.price')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('books.stock')}</th>
                      <th className="py-4 px-4 font-medium text-center">ISBN</th>
                      <th className="py-4 px-4 font-medium text-end">{t('books.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {paginatedBooks.map((book) => {
                      const isAvailable = book.isAvailable !== false;
                      return (
                        <tr key={book.id} className="hover:bg-muted/30 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="h-14 w-10 bg-muted rounded overflow-hidden flex-shrink-0 shadow-sm border">
                                {book.coverImage ? (
                                  <img src={book.coverImage} alt={book.title} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="h-full w-full bg-primary/10 flex items-center justify-center">
                                    <BookOpen className="h-4 w-4 text-primary" />
                                  </div>
                                )}
                              </div>
                              <span className="font-semibold text-[15px]">{book.title}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground">{book.author}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(book.category || '')}`}>
                              {book.category || t('books.uncategorized')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-medium">{formatCurrency(book.price)}</td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-flex px-2 py-1 rounded text-xs font-bold border ${
                                book.stock > 10
                                  ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                  : book.stock > 0
                                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                                    : 'bg-red-500/10 text-red-500 border-red-500/20'
                              }`}
                            >
                              {book.stock}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center text-muted-foreground font-mono text-xs">{book.isbn}</td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={togglingId === book.id}
                                onClick={() => handleToggleAvailability(book)}
                                className={
                                  isAvailable
                                    ? 'h-8 px-2.5 text-xs font-semibold border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 whitespace-nowrap'
                                    : 'h-8 px-2.5 text-xs font-semibold border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 whitespace-nowrap'
                                }
                              >
                                {togglingId === book.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin me-1.5" />
                                ) : isAvailable ? (
                                  <Eye className="h-3.5 w-3.5 me-1.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5 me-1.5" />
                                )}
                                {isAvailable ? t('books.available_to_client') : t('books.unavailable')}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                title={t('books.edit')}
                                className="h-8 w-8 bg-blue-600 hover:bg-blue-700 text-white rounded"
                                onClick={() => openEditDialog(book)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                title={t('books.delete')}
                                className="h-8 w-8 bg-red-500 hover:bg-red-600 text-white rounded"
                                onClick={() => confirmDelete(book)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>

          {/* Pagination Footer */}
          {!isLoading && filteredBooks.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t bg-muted/20">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  {isRtl ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </Button>
                <div className="h-8 min-w-8 px-2 flex items-center justify-center bg-primary text-primary-foreground rounded font-medium text-sm">
                  {currentPage} / {totalPages}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  {isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </Button>
              </div>
              <div className="text-sm text-muted-foreground">
                {t('books.showing')} {(currentPage - 1) * itemsPerPage + 1} -{' '}
                {Math.min(currentPage * itemsPerPage, filteredBooks.length)} {t('books.of')}{' '}
                {filteredBooks.length} {t('books.books_list')}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  className="h-8 px-2 bg-transparent border rounded text-xs outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value={8}>8 {t('books.per_page')}</option>
                  <option value={15}>15 {t('books.per_page')}</option>
                  <option value={30}>30 {t('books.per_page')}</option>
                </select>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBook ? t('books.edit_book') : t('books.add_new_book')}</DialogTitle>
            <DialogDescription>
              {editingBook ? t('books.edit_book_desc') : t('books.add_new_book_desc')}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">{t('books.book_title')}</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="author">{t('books.author')}</Label>
                  <Input
                    id="author"
                    value={formData.author}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="isbn">{t('books.isbn')}</Label>
                <Input
                  id="isbn"
                  value={formData.isbn}
                  onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">{t('books.price')} (LYD)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stock">{t('books.stock')}</Label>
                  <Input
                    id="stock"
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Client Availability Toggle */}
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                <div>
                  <Label className="text-sm font-semibold">{t('books.availability')}</Label>
                  <p className="text-xs text-muted-foreground">
                    {formData.isAvailable ? t('books.available_to_client') : t('books.unavailable')}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setFormData({ ...formData, isAvailable: !formData.isAvailable })}
                  className={
                    formData.isAvailable
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  }
                >
                  {formData.isAvailable ? (
                    <>
                      <Eye className="h-3.5 w-3.5 me-1.5" />
                      {t('books.available_to_client')}
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5 me-1.5" />
                      {t('books.unavailable')}
                    </>
                  )}
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{t('wallet.description_col')}</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{t('books.cover_image_url')}</Label>
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="coverImageFile"
                    className="flex items-center gap-2 px-4 py-2 rounded-md border border-dashed border-muted-foreground/40 cursor-pointer hover:bg-muted/50 transition-colors text-sm font-medium text-muted-foreground"
                  >
                    <ImageUp className="h-4 w-4" />
                    {selectedFile ? selectedFile.name : t('books.cover_image_url')}
                  </label>
                  <input
                    id="coverImageFile"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSelectedFile(file);
                        setImagePreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                </div>
                {(imagePreview || formData.coverImage) && (
                  <div className="mt-2 rounded-lg overflow-hidden border border-border w-24 h-32">
                    <img
                      src={imagePreview || formData.coverImage}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="section">{t('books.section')}</Label>
                  <Input
                    id="section"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">{t('books.category')}</Label>
                  <Input
                    id="category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit">{editingBook ? t('books.edit') : t('books.add_book')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('books.delete_confirm_title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('books.delete_confirm_desc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
