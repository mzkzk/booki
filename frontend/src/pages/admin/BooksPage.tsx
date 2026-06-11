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
import { Plus, Pencil, Trash2, Search, Loader2, BookOpen, ImageUp } from 'lucide-react';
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
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);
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

      // If a new file was selected, upload it first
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight mb-2">{t('books.title')}</h1>
            <p className="text-muted-foreground">{t('books.description')}</p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            {t('books.add_book')}
          </Button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('books.search')}
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <Card>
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
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('books.book_title')}</TableHead>
                      <TableHead>{t('books.author')}</TableHead>
                      <TableHead>ISBN</TableHead>
                      <TableHead className="text-end">{t('books.price')}</TableHead>
                      <TableHead className="text-end">{t('books.stock')}</TableHead>
                      <TableHead className="text-end">{t('books.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredBooks.map((book) => (
                      <TableRow key={book.id}>
                        <TableCell className="font-medium">{book.title}</TableCell>
                        <TableCell>{book.author}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{book.isbn}</TableCell>
                        <TableCell className="text-end">{formatCurrency(book.price)}</TableCell>
                        <TableCell className="text-end">
                          <Badge variant={book.stock < 5 ? 'destructive' : 'secondary'}>
                            {book.stock}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-end">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(book)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive"
                              onClick={() => confirmDelete(book)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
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
