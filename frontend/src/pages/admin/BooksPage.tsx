import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import { Plus, Pencil, Trash2, Search, Loader2, BookOpen, ImageUp, Filter, TrendingUp, AlertTriangle, Layers, ChevronLeft, ChevronRight, MoreVertical } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import type { Book } from '@/types';
import api from '@/lib/api';

export function BooksPage() {
  const { t } = useTranslation();
  const [books, setBooks] = useState<Book[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<Book[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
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
  const itemsPerPage = 5;

  useEffect(() => {
    fetchBooks();
  }, []);

  useEffect(() => {
    const filtered = books.filter(
      (book) =>
        book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.isbn.includes(searchQuery)
    );
    setFilteredBooks(filtered);
    setCurrentPage(1); // Reset to first page on search
  }, [searchQuery, books]);

  const fetchBooks = async () => {
    try {
      const { data } = await api.get('/books');
      setBooks(data);
      setFilteredBooks(data);
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_books'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const openCreateDialog = () => {
    setEditingBook(null);
    setFormData({
      title: '', author: '', isbn: '', price: '', stock: '', description: '', coverImage: '', section: '', category: '',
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
        coverImagePath = uploadResult.url;
      }

      const payload = {
        ...formData,
        coverImage: coverImagePath,
        price: Math.round(parseFloat(formData.price) * 100),
        stock: parseInt(formData.stock),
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
  const outOfStockCount = books.filter(book => book.stock === 0).length;
  const totalInventoryCount = books.reduce((sum, book) => sum + book.stock, 0);
  const totalBooksCount = books.length;

  // Pagination logic
  const totalPages = Math.ceil(filteredBooks.length / itemsPerPage);
  const paginatedBooks = filteredBooks.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getCategoryColor = (category: string) => {
    if (!category) return 'bg-secondary text-secondary-foreground';
    const cat = category.toLowerCase();
    if (cat.includes('رواية') || cat.includes('novel')) return 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20';
    if (cat.includes('رومانسية') || cat.includes('romance')) return 'bg-purple-500/10 text-purple-500 border border-purple-500/20';
    if (cat.includes('ديستوبيا') || cat.includes('dystopian')) return 'bg-red-500/10 text-red-500 border border-red-500/20';
    if (cat.includes('كلاسيكية') || cat.includes('classic')) return 'bg-blue-500/10 text-blue-500 border border-blue-500/20';
    return 'bg-secondary text-secondary-foreground';
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        
        {/* Header */}
        <div className="flex flex-col-reverse md:flex-row items-start md:items-center justify-between gap-4">
          <Button onClick={openCreateDialog} className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto">
            <Plus className="me-2 h-4 w-4" />
            {t('books.add_new_book', { defaultValue: 'إضافة كتاب جديد' })}
          </Button>
          <div className="flex items-center gap-3 text-end md:text-start ms-auto">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight mb-1">{t('books.manage_books', { defaultValue: 'إدارة الكتب' })}</h1>
              <p className="text-muted-foreground text-sm">{t('books.manage_inventory_desc', { defaultValue: 'إدارة مخزون متجرك بسهولة' })}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-card border flex items-center justify-center">
              <BookOpen className="h-6 w-6 text-muted-foreground" />
            </div>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-s-4 border-s-purple-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                <Layers className="h-5 w-5 text-purple-500" />
              </div>
              <CardTitle className="text-sm font-medium text-end">{t('books.total_books', { defaultValue: 'إجمالي الكتب' })}</CardTitle>
            </CardHeader>
            <CardContent className="text-end">
              <div className="text-3xl font-bold">{totalBooksCount}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('books.books_in_store', { defaultValue: 'كتاب في المتجر' })}</p>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-blue-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <ImageUp className="h-5 w-5 text-blue-500" />
              </div>
              <CardTitle className="text-sm font-medium text-end">{t('books.total_inventory', { defaultValue: 'إجمالي المخزون' })}</CardTitle>
            </CardHeader>
            <CardContent className="text-end">
              <div className="text-3xl font-bold">{totalInventoryCount}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('books.copies_available', { defaultValue: 'نسخة متاحة' })}</p>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-amber-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              </div>
              <CardTitle className="text-sm font-medium text-amber-500 text-end">{t('books.out_of_stock', { defaultValue: 'نفد المخزون' })}</CardTitle>
            </CardHeader>
            <CardContent className="text-end">
              <div className="text-3xl font-bold text-amber-500">{outOfStockCount}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('books.unavailable_book', { defaultValue: 'كتاب غير متوفر' })}</p>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-emerald-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-emerald-500" />
              </div>
              <CardTitle className="text-sm font-medium text-emerald-500 text-end">{t('books.total_value', { defaultValue: 'إجمالي القيمة' })}</CardTitle>
            </CardHeader>
            <CardContent className="text-end">
              <div className="text-3xl font-bold text-emerald-500">{formatCurrency(totalInventoryValue)}</div>
              <p className="text-xs text-muted-foreground mt-1">{t('books.total_inventory_value', { defaultValue: 'القيمة الإجمالية للمخزون' })}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row gap-3 bg-card/50 p-2 rounded-lg border shadow-sm">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('books.search_placeholder', { defaultValue: 'ابحث عن كتاب...' })}
                className="pe-10 bg-transparent border-0 focus-visible:ring-0 shadow-none h-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="hidden lg:block w-[1px] bg-border my-2"></div>
          <div className="flex gap-2 flex-wrap lg:flex-nowrap">
            <select className="h-10 px-3 py-2 bg-transparent border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary min-w-[140px]">
              <option value="">{t('books.all_authors', { defaultValue: 'جميع المؤلفين' })}</option>
              {Array.from(new Set(books.map(b => b.author))).map(author => (
                <option key={author} value={author}>{author}</option>
              ))}
            </select>
            <select className="h-10 px-3 py-2 bg-transparent border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary min-w-[120px]">
              <option value="">{t('books.category_filter', { defaultValue: 'التصنيف' })}</option>
              <option value="novel">{t('books.novel', { defaultValue: 'رواية' })}</option>
              <option value="romance">{t('books.romance', { defaultValue: 'رومانسية' })}</option>
            </select>
            <Button variant="outline" className="h-10 px-4 gap-2 border-dashed">
              <Filter className="h-4 w-4" />
              {t('books.filter_btn', { defaultValue: 'تصفية' })}
            </Button>
            <select className="h-10 px-3 py-2 bg-muted/50 border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary font-medium min-w-[130px]">
              <option value="newest">{t('books.sort_newest', { defaultValue: 'ترتيب: الأحدث' })}</option>
              <option value="oldest">{t('books.sort_oldest', { defaultValue: 'ترتيب: الأقدم' })}</option>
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
                      <th className="py-4 px-4 font-medium text-start">{t('books.book_col', { defaultValue: 'الكتاب' })}</th>
                      <th className="py-4 px-4 font-medium text-start">{t('books.author', { defaultValue: 'المؤلف' })}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('books.category_col', { defaultValue: 'الصنف' })}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('books.stock', { defaultValue: 'المخزون' })}</th>
                      <th className="py-4 px-4 font-medium text-center">ISBN</th>
                      <th className="py-4 px-4 font-medium text-end">{t('books.actions', { defaultValue: 'الإجراءات' })}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {paginatedBooks.map((book) => (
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
                            {book.category || t('books.uncategorized', { defaultValue: 'غير مصنف' })}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex px-2 py-1 rounded text-xs font-bold border ${book.stock > 10 ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : book.stock > 0 ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                            {book.stock}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center text-muted-foreground font-mono text-xs">{book.isbn}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 bg-muted hover:bg-muted/80 text-muted-foreground rounded"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 bg-blue-600 hover:bg-blue-700 text-white rounded"
                              onClick={() => openEditDialog(book)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 bg-red-500 hover:bg-red-600 text-white rounded"
                              onClick={() => confirmDelete(book)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
          
          {/* Pagination Footer */}
          {!isLoading && filteredBooks.length > 0 && (
            <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20">
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-8 w-8"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronRight className="h-4 w-4" /> {/* Right arrow points left in RTL context conceptually, but lucide doesn't auto-flip so we use right for previous in RTL */}
                </Button>
                <div className="h-8 w-8 flex items-center justify-center bg-blue-600 text-white rounded font-medium text-sm">
                  {currentPage}
                </div>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-8 w-8"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
              <div className="text-sm text-muted-foreground">
                {t('books.showing', { defaultValue: 'عرض' })} {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredBooks.length)} {t('books.of', { defaultValue: 'من' })} {filteredBooks.length} {t('books.books', { defaultValue: 'كتب' })}
              </div>
              <div className="flex items-center gap-2">
                <select className="h-8 px-2 bg-transparent border rounded text-xs outline-none focus:ring-1 focus:ring-primary">
                  <option value="10">10 {t('books.per_page', { defaultValue: 'لكل صفحة' })}</option>
                  <option value="20">20 {t('books.per_page', { defaultValue: 'لكل صفحة' })}</option>
                </select>
              </div>
            </div>
          )}
        </Card>

      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingBook ? t('books.edit_book') : t('books.add_new_book')}</DialogTitle>
            <DialogDescription>
              {editingBook
                ? t('books.edit_book_desc')
                : t('books.add_new_book_desc')}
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
              <div className="space-y-2">
                <Label htmlFor="description">{t('wallet.description_col') || 'Description'}</Label>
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
                  <Label htmlFor="section">{t('books.section') || 'Section'}</Label>
                  <Input
                    id="section"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">{t('books.category') || 'Category'}</Label>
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
              <Button type="submit">
                {editingBook ? t('books.edit') : t('books.add_book')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('books.delete_confirm_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('books.delete_confirm_desc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
