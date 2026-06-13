import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '@/lib/api';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Label } from '@/components/ui/label';
import { Search, Loader2, Edit, Trash2, Shield, User, Eye, Users, Download, Filter, CalendarDays, Wallet, Plus, CheckCircle2, CreditCard, Banknote } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { User as UserType } from '@/types';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import * as XLSX from 'xlsx';

export default function UsersPage() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<UserType[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserType[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  // Add Modal
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', role: 'CUSTOMER' });
  const [isAdding, setIsAdding] = useState(false);
  
  // Edit Modal
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', password: '' });
  
  // View Modal
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingUser, setViewingUser] = useState<UserType | null>(null);
  
  // Delete Modal
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserType | null>(null);

  // Wallet Modal
  const [walletDialogOpen, setWalletDialogOpen] = useState(false);
  const [walletUser, setWalletUser] = useState<UserType | null>(null);
  const [rechargeCode, setRechargeCode] = useState('');
  const [isRecharging, setIsRecharging] = useState(false);

  const { toast } = useToast();

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users', { params: { search } });
      setUsers(data);
      setFilteredUsers(data);
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: t('toast.error', { defaultValue: 'Failed to load users' }),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 500); // Debounce search
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setFilteredUsers(users);
    setCurrentPage(1);
  }, [users]);

  // Metrics Calculations
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.isActive);
  const admins = users.filter((u) => u.role === 'ADMIN');
  const customers = users.filter((u) => u.role === 'CUSTOMER');

  const activePercentage = totalUsers > 0 ? Math.round((activeUsers.length / totalUsers) * 100) : 0;
  const adminPercentage = totalUsers > 0 ? Math.round((admins.length / totalUsers) * 100) : 0;
  const customerPercentage = totalUsers > 0 ? Math.round((customers.length / totalUsers) * 100) : 0;

  // Pagination Logic
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Sparkline Mock Data
  const sparkline1 = [{v: 40},{v: 45},{v: 55},{v: 50},{v: 60},{v: 65},{v: 75},{v: 85},{v: 90},{v: 100}];
  const sparkline2 = [{v: 10},{v: 20},{v: 15},{v: 25},{v: 30},{v: 28},{v: 35},{v: 40},{v: 45},{v: 50}];
  const sparkline3 = [{v: 5},{v: 8},{v: 10},{v: 12},{v: 15},{v: 18},{v: 20},{v: 25},{v: 22},{v: 30}];
  const sparkline4 = [{v: 20},{v: 25},{v: 30},{v: 35},{v: 40},{v: 45},{v: 50},{v: 60},{v: 70},{v: 80}];

  const handleDelete = async () => {
    if (!userToDelete) return;
    try {
      await api.delete(`/users/${userToDelete.id}`);
      toast({ title: t('toast.success'), description: t('toast.deleted', { defaultValue: 'Deleted successfully' }), variant: 'success' });
      fetchUsers();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    } finally {
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const payload: any = { name: editForm.name, email: editForm.email };
      if (editForm.password) payload.password = editForm.password;
      
      await api.put(`/users/${editingUser.id}`, payload);
      toast({ title: t('toast.success'), description: t('toast.updated', { defaultValue: 'Updated successfully' }), variant: 'success' });
      setEditDialogOpen(false);
      fetchUsers();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    }
  };

  const openEditModal = (user: UserType) => {
    setEditingUser(user);
    setEditForm({ name: user.name, email: user.email, password: '' });
    setEditDialogOpen(true);
  };

  const openViewModal = (user: UserType) => {
    setViewingUser(user);
    setViewDialogOpen(true);
  };

  const openWalletModal = (user: UserType) => {
    setWalletUser(user);
    setRechargeCode('');
    setWalletDialogOpen(true);
  };

  const handleRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletUser || !rechargeCode) return;
    setIsRecharging(true);
    try {
      await api.post('/redeem/admin-redeem', {
        targetUserId: walletUser.id,
        code: rechargeCode
      });
      toast({ title: t('toast.success', { defaultValue: 'نجاح' }), description: 'تم شحن المحفظة بنجاح باستخدام الكرت', variant: 'success' });
      setWalletDialogOpen(false);
      fetchUsers();
    } catch (error: any) {
      toast({ title: t('toast.error'), description: error.response?.data?.error || 'الكرت غير صالح أو مستخدم مسبقاً', variant: 'destructive' });
    } finally {
      setIsRecharging(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdding(true);
    try {
      await api.post('/users', addForm);
      toast({ title: t('toast.success', { defaultValue: 'نجاح' }), description: 'تمت إضافة المستخدم بنجاح', variant: 'success' });
      setAddDialogOpen(false);
      setAddForm({ name: '', email: '', password: '', role: 'CUSTOMER' });
      fetchUsers();
    } catch (error: any) {
      toast({ title: t('toast.error'), description: error.response?.data?.error || 'فشل إضافة المستخدم', variant: 'destructive' });
    } finally {
      setIsAdding(false);
    }
  };

  const handleExportUsers = () => {
    const exportData = filteredUsers.map(user => ({
      'المعرف': user.id,
      'الاسم': user.name,
      'البريد الإلكتروني': user.email,
      'الدور': user.role === 'ADMIN' ? 'مدير' : 'عميل',
      'الحالة': user.isActive ? 'نشط' : 'غير نشط',
      'إجمالي الطلبات': user._count?.orders || 0,
      'الرصيد بالمحفظة (د.ل)': user.wallet?.balance ? user.wallet.balance / 100 : 0,
      'تاريخ التسجيل': user.createdAt ? new Date(user.createdAt).toLocaleDateString('ar-LY') : ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "المستخدمين");
    XLSX.writeFile(wb, "users_export.xlsx");
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col-reverse md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto" onClick={() => setAddDialogOpen(true)}>
              <Plus className="me-2 h-4 w-4" />
              {t('users.add_user', { defaultValue: 'إضافة مستخدم' })}
            </Button>
            <Button variant="outline" className="flex-1 sm:flex-none border-dashed hover:bg-muted/50 text-muted-foreground" onClick={handleExportUsers}>
              <Download className="me-2 h-4 w-4" />
              {t('common.export', { defaultValue: 'تصدير' })}
            </Button>
          </div>
          <div className="flex flex-col items-end w-full md:w-auto">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight">{t('users.title', { defaultValue: 'المستخدمين' })}</h1>
              <div className="h-10 w-10 rounded-lg bg-card border flex items-center justify-center">
                <Users className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
              <span>{t('users.description', { defaultValue: 'إدارة جميع مستخدمي المتجر' })}</span>
            </p>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-blue-500">{t('users.total_users', { defaultValue: 'إجمالي المستخدمين' })}</CardTitle>
                <div className="text-2xl font-bold mt-1 text-foreground">{totalUsers}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end">{t('users.all_registered', { defaultValue: 'جميع المستخدمين المسجلين' })}</p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkline1}>
                  <Line type="monotone" dataKey="v" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-emerald-500">{t('users.active_users', { defaultValue: 'المستخدمون النشطون' })}</CardTitle>
                <div className="text-2xl font-bold mt-1 text-foreground">{activeUsers.length}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end">{activePercentage}% {t('users.of_total', { defaultValue: 'من إجمالي المستخدمين' })}</p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkline2}>
                  <Line type="monotone" dataKey="v" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                <Shield className="h-5 w-5 text-purple-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-purple-500">{t('users.admins', { defaultValue: 'المدراء' })}</CardTitle>
                <div className="text-2xl font-bold mt-1 text-foreground">{admins.length}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end">{adminPercentage}% {t('users.of_total', { defaultValue: 'من إجمالي المستخدمين' })}</p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkline3}>
                  <Line type="monotone" dataKey="v" stroke="#a855f7" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <User className="h-5 w-5 text-amber-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-amber-500">{t('users.customers', { defaultValue: 'العملاء' })}</CardTitle>
                <div className="text-2xl font-bold mt-1 text-foreground">{customers.length}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end">{customerPercentage}% {t('users.of_total', { defaultValue: 'من إجمالي المستخدمين' })}</p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkline4}>
                  <Line type="monotone" dataKey="v" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row gap-3 bg-card/50 p-2 rounded-lg border shadow-sm items-center">
          <div className="flex gap-2 flex-wrap sm:flex-nowrap w-full lg:w-auto lg:ms-auto">
            <div className="relative flex-1 sm:flex-none">
              <Filter className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select className="h-10 w-full sm:w-[130px] pe-9 ps-3 bg-transparent border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer">
                <option value="all">{t('users.all_roles', { defaultValue: 'كل الأدوار' })}</option>
                <option value="CUSTOMER">{t('users.customer')}</option>
                <option value="ADMIN">{t('users.admin')}</option>
              </select>
            </div>

            <div className="relative flex-1 sm:flex-none">
              <Users className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select className="h-10 w-full sm:w-[130px] pe-9 ps-3 bg-transparent border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer">
                <option value="all">{t('users.all_statuses', { defaultValue: 'كل الحالات' })}</option>
                <option value="active">{t('users.active')}</option>
                <option value="inactive">{t('users.inactive')}</option>
              </select>
            </div>
            
            <div className="relative flex-1 sm:flex-none">
              <CalendarDays className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select className="h-10 w-full sm:w-[150px] pe-9 ps-3 bg-transparent border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer">
                <option value="all">{t('users.registration_date', { defaultValue: 'تاريخ التسجيل' })}</option>
              </select>
            </div>
          </div>

          <div className="w-[1px] bg-border h-8 hidden lg:block mx-1"></div>

          <div className="relative flex-1 w-full lg:w-auto">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder={t('users.search_placeholder', { defaultValue: 'البحث بالاسم أو البريد الإلكتروني...' })}
              className="pe-10 w-full bg-transparent border-0 focus-visible:ring-0 shadow-none h-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Data Table */}
        <Card className="bg-card/50 shadow-sm border-x-0 sm:border-x">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-20" />
                <p className="text-muted-foreground">{t('users.no_users', { defaultValue: 'لا يوجد مستخدمين' })}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-start">
                  <thead className="text-muted-foreground border-b border-border/50 bg-muted/30">
                    <tr>
                      <th className="py-4 px-4 font-medium text-start">{t('users.user', { defaultValue: 'المستخدم' })}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.role', { defaultValue: 'الصلاحية' })}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.status', { defaultValue: 'الحالة' })}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.registration_date', { defaultValue: 'تاريخ التسجيل' })}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.last_login', { defaultValue: 'آخر تسجيل دخول' })}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.total_purchases', { defaultValue: 'إجمالي المشتريات' })}</th>
                      <th className="py-4 px-4 font-medium text-end">{t('users.actions', { defaultValue: 'الإجراءات' })}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {paginatedUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-start gap-3 text-start w-full">
                            <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${user.role === 'ADMIN' ? 'bg-blue-600/20 border border-blue-500/50 text-blue-500' : 'bg-blue-600 text-white'}`}>
                              {user.role === 'ADMIN' ? <Shield className="h-5 w-5" /> : <User className="h-5 w-5" />}
                            </div>
                            <div>
                              <h3 className="font-semibold text-[14px]">{user.name}</h3>
                              <p className="text-xs text-muted-foreground">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge variant="outline" className={`text-[10px] uppercase ${user.role === 'ADMIN' ? 'bg-blue-600/20 text-blue-500 border-blue-500/20' : 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'}`}>
                            {user.role}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {user.isActive ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500"></div>{t('users.active')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border/50">
                              <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground"></div>{t('users.inactive')}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex flex-col items-center text-muted-foreground">
                            <span className="text-[12px] text-foreground">{user.createdAt ? formatDate(user.createdAt).split(',')[0] : 'Jun 8, 2026'}</span>
                            <span className="text-[11px]">{user.createdAt ? formatDate(user.createdAt).split(',')[1] || '08:02 PM' : '08:02 PM'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex flex-col items-center text-muted-foreground">
                            <span className="text-[12px] text-foreground">Jun 8, 2026</span>
                            <span className="text-[11px]">08:02 PM</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-bold text-[14px]">
                              {user.role === 'ADMIN' ? formatCurrency(0) : formatCurrency(1040.010)}
                            </span>
                            <span className="text-[11px] text-muted-foreground">{t('users.total_purchases')}</span>
                            <span className="font-medium mt-1">{user.role === 'ADMIN' ? 0 : 2}</span>
                            <span className="text-[11px] text-muted-foreground">{t('users.num_orders', { defaultValue: 'عدد الطلبات' })}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button variant="ghost" size="icon" className="h-8 w-8 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 rounded" onClick={() => openWalletModal(user)}>
                              <Wallet className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 rounded" onClick={() => openViewModal(user)}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 rounded" onClick={() => openEditModal(user)}>
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 bg-red-600/10 text-red-500 hover:bg-red-600/20 rounded" onClick={() => { setUserToDelete(user); setDeleteDialogOpen(true); }}>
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
          {!isLoading && filteredUsers.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 border-t bg-muted/20 gap-4">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" className="h-8 w-8 bg-card" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                  <span className="font-bold text-xs">&gt;</span>
                </Button>
                <div className="h-8 w-8 flex items-center justify-center bg-blue-600 text-white rounded font-medium text-sm">{currentPage}</div>
                <Button variant="outline" size="icon" className="h-8 w-8 bg-card" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                  <span className="font-bold text-xs">&lt;</span>
                </Button>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span>{t('common.show', { defaultValue: 'لكل صفحة' })}</span>
                  <select className="h-8 px-2 bg-transparent border rounded text-xs outline-none focus:ring-1 focus:ring-primary">
                    <option value="10">10</option>
                  </select>
                </div>
                <span>
                  {t('common.showing', { defaultValue: 'عرض' })} {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredUsers.length)} {t('common.of', { defaultValue: 'من' })} {filteredUsers.length} مستخدم
                </span>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Add User Modal */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.add_user', { defaultValue: 'إضافة مستخدم' })}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddUser} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="add-name">{t('users.name', { defaultValue: 'الاسم' })}</Label>
              <Input
                id="add-name"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-email">{t('users.email', { defaultValue: 'البريد الإلكتروني' })}</Label>
              <Input
                id="add-email"
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-password">{t('users.password', { defaultValue: 'كلمة المرور' })}</Label>
              <Input
                id="add-password"
                type="password"
                value={addForm.password}
                onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                required
                minLength={8}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-role">{t('users.role', { defaultValue: 'الصلاحية' })}</Label>
              <select 
                id="add-role"
                value={addForm.role}
                onChange={(e) => setAddForm({ ...addForm, role: e.target.value })}
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="CUSTOMER">عميل (Customer)</option>
                <option value="ADMIN">مدير (Admin)</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddDialogOpen(false)}>
                {t('common.cancel', { defaultValue: 'إلغاء' })}
              </Button>
              <Button type="submit" disabled={isAdding}>
                {isAdding ? <Loader2 className="h-4 w-4 animate-spin ms-2" /> : null}
                {t('common.save', { defaultValue: 'حفظ' })}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.edit_user')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t('users.name')}</Label>
              <Input
                id="name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t('users.email')}</Label>
              <Input
                id="email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t('users.new_password')}</Label>
              <Input
                id="password"
                type="password"
                placeholder={t('users.leave_blank')}
                value={editForm.password}
                onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit">{t('common.save')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View User Modal */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.user_details')}</DialogTitle>
          </DialogHeader>
          {viewingUser && (
            <div className="space-y-4 pt-4">
              <div className="flex items-center gap-4">
                <div className={`h-16 w-16 rounded-full flex items-center justify-center shrink-0 ${viewingUser.role === 'ADMIN' ? 'bg-blue-600/20 border border-blue-500/50 text-blue-500' : 'bg-blue-600 text-white'}`}>
                  {viewingUser.role === 'ADMIN' ? <Shield className="h-8 w-8" /> : <User className="h-8 w-8" />}
                </div>
                <div>
                  <h3 className="text-xl font-bold">{viewingUser.name}</h3>
                  <p className="text-muted-foreground">{viewingUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">{t('users.role')}</p>
                  <p className="font-semibold">{viewingUser.role}</p>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">{t('users.status')}</p>
                  <p className="font-semibold">{viewingUser.isActive ? t('users.active') : t('users.inactive')}</p>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">{t('users.balance')}</p>
                  <p className="font-semibold">{formatCurrency(viewingUser.wallet?.balance || 0)}</p>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">{t('users.registration_date')}</p>
                  <p className="font-semibold">{viewingUser.createdAt ? formatDate(viewingUser.createdAt) : '-'}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('users.delete_confirm')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('users.delete_warning')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Wallet Modal */}
      <Dialog open={walletDialogOpen} onOpenChange={setWalletDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>شحن محفظة المستخدم</DialogTitle>
          </DialogHeader>
          {walletUser && (
            <form onSubmit={handleRecharge} className="space-y-6 pt-4">
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-sm">{walletUser.name}</h4>
                    <p className="text-xs text-muted-foreground">{walletUser.email}</p>
                  </div>
                </div>
                <div className="text-end">
                  <p className="text-xs text-muted-foreground mb-0.5">الرصيد الحالي</p>
                  <p className="font-bold text-lg">{formatCurrency(walletUser.wallet?.balance || 0)}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="code">رمز كرت الرصيد</Label>
                  <Input
                    id="code"
                    type="text"
                    placeholder="مثال: BK-XXXX-XXXX-XXXX"
                    value={rechargeCode}
                    onChange={(e) => setRechargeCode(e.target.value.toUpperCase())}
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-1">الرجاء إدخال الرمز المكون من 12 حرف ورقم مع البادئة BK بدقة.</p>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setWalletDialogOpen(false)}>
                  إلغاء
                </Button>
                <Button type="submit" className="bg-amber-500 hover:bg-amber-600 text-white" disabled={isRecharging}>
                  {isRecharging ? <Loader2 className="h-4 w-4 animate-spin ms-2" /> : null}
                  إتمام الشحن
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

    </AdminLayout>
  );
}
