import { useState, useEffect, useMemo } from 'react';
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
import {
  Search,
  Loader2,
  Edit,
  Trash2,
  Shield,
  User,
  UserCog,
  Eye,
  Users,
  Download,
  FileSpreadsheet,
  Filter,
  Wallet,
  Plus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { useThemeLang } from '@/context/ThemeLangContext';
import { formatCurrency, formatDate } from '@/lib/utils';
import { exportWorkbook, type ExportFormat } from '@/lib/export';
import { ALL_PERMISSIONS, type User as UserType, type UserRole } from '@/types';

export default function UsersPage() {
  const { t } = useTranslation();
  const { user: currentUser, hasPermission } = useAuth();
  const { language } = useThemeLang();
  const isRtl = language === 'ar';
  const isAdmin = currentUser?.role === 'ADMIN';
  const canExport = hasPermission('export_data');

  const [users, setUsers] = useState<UserType[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Add Modal
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addForm, setAddForm] = useState<{
    name: string;
    email: string;
    password: string;
    role: UserRole;
    permissions: string[];
  }>({ name: '', email: '', password: '', role: 'CUSTOMER', permissions: [] });
  const [isAdding, setIsAdding] = useState(false);

  // Edit Modal
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    email: string;
    password: string;
    role: UserRole;
    permissions: string[];
  }>({ name: '', email: '', password: '', role: 'CUSTOMER', permissions: [] });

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
      const { data } = await api.get('/users', { params: { search: search || undefined } });
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      toast({
        title: t('toast.error'),
        description: t('toast.error'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && u.isActive) ||
        (statusFilter === 'INACTIVE' && !u.isActive);
      return matchesRole && matchesStatus;
    });
  }, [users, roleFilter, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [roleFilter, statusFilter, search]);

  // Metrics
  const totalUsers = users.length;
  const activeCount = users.filter((u) => u.isActive).length;
  const adminsCount = users.filter((u) => u.role === 'ADMIN').length;
  const employeesCount = users.filter((u) => u.role === 'EMPLOYEE').length;
  const customersCount = users.filter((u) => u.role === 'CUSTOMER').length;

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / itemsPerPage));
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getRoleLabel = (role: string) => {
    if (role === 'ADMIN') return t('users.admin');
    if (role === 'EMPLOYEE') return t('users.employee');
    return t('users.customer');
  };

  const getPermissionLabel = (perm: string) =>
    t(`permissions.${perm}`, { defaultValue: perm });

  const togglePermission = (list: string[], perm: string): string[] =>
    list.includes(perm) ? list.filter((p) => p !== perm) : [...list, perm];

  const handleToggleStatus = async (target: UserType) => {
    if (!isAdmin) return;
    try {
      await api.put(`/users/${target.id}/status`, { isActive: !target.isActive });
      toast({ title: t('toast.success'), description: t('toast.updated'), variant: 'success' });
      fetchUsers();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async () => {
    if (!userToDelete) return;
    try {
      await api.delete(`/users/${userToDelete.id}`);
      toast({ title: t('toast.success'), description: t('toast.deleted'), variant: 'success' });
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
      const payload: Record<string, unknown> = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
        permissions: editForm.role === 'EMPLOYEE' ? editForm.permissions : [],
      };
      if (editForm.password) payload.password = editForm.password;

      await api.put(`/users/${editingUser.id}`, payload);
      toast({ title: t('toast.success'), description: t('toast.updated'), variant: 'success' });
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

  const openEditModal = (u: UserType) => {
    setEditingUser(u);
    setEditForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      permissions: u.permissions ? [...u.permissions] : [],
    });
    setEditDialogOpen(true);
  };

  const openViewModal = (u: UserType) => {
    setViewingUser(u);
    setViewDialogOpen(true);
  };

  const openWalletModal = (u: UserType) => {
    setWalletUser(u);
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
        code: rechargeCode,
      });
      toast({ title: t('toast.success'), description: t('toast.recharge_success'), variant: 'success' });
      setWalletDialogOpen(false);
      fetchUsers();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.recharge_failed'),
        variant: 'destructive',
      });
    } finally {
      setIsRecharging(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdding(true);
    try {
      await api.post('/users', {
        ...addForm,
        permissions: addForm.role === 'EMPLOYEE' ? addForm.permissions : [],
      });
      toast({ title: t('toast.success'), description: t('toast.success'), variant: 'success' });
      setAddDialogOpen(false);
      setAddForm({ name: '', email: '', password: '', role: 'CUSTOMER', permissions: [] });
      fetchUsers();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.error'),
        variant: 'destructive',
      });
    } finally {
      setIsAdding(false);
    }
  };

  const handleExport = (format: ExportFormat) => {
    if (!canExport) {
      toast({ title: t('toast.error'), description: t('export.no_permission'), variant: 'destructive' });
      return;
    }

    const headers = [
      t('users.name'),
      t('users.email'),
      t('users.role'),
      t('users.status'),
      t('users.permissions'),
      t('users.num_orders'),
      t('users.total_purchases'),
      t('users.balance'),
      t('users.registration_date'),
    ];

    const rows = filteredUsers.map((u) => [
      u.name,
      u.email,
      getRoleLabel(u.role),
      u.isActive ? t('users.active') : t('users.inactive'),
      u.role === 'ADMIN'
        ? t('users.admin')
        : (u.permissions || []).map(getPermissionLabel).join(', '),
      u._count?.orders || 0,
      Number(((u.totalSpent || 0) / 100).toFixed(2)),
      Number(((u.wallet?.balance || 0) / 100).toFixed(2)),
      u.createdAt ? formatDate(u.createdAt) : '',
    ]);

    exportWorkbook({
      filenameBase: 'users',
      format,
      isRtl,
      sheets: [
        { name: t('export.users_sheet'), headers, rows },
        {
          name: t('export.summary_sheet'),
          headers: [t('export.metric'), t('export.value')],
          rows: [
            [t('users.total_users'), totalUsers],
            [t('users.active_users'), activeCount],
            [t('users.admins'), adminsCount],
            [t('users.employees'), employeesCount],
            [t('users.customers'), customersCount],
          ],
        },
      ],
    });
    toast({ title: t('toast.success'), description: t('toast.export_success'), variant: 'success' });
  };

  const renderRoleBadge = (role: string) => {
    if (role === 'ADMIN') {
      return (
        <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30">
          {t('users.admin')}
        </Badge>
      );
    }
    if (role === 'EMPLOYEE') {
      return (
        <Badge variant="outline" className="bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30">
          {t('users.employee')}
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30">
        {t('users.customer')}
      </Badge>
    );
  };

  const renderPermissionsPicker = (
    selected: string[],
    onChange: (next: string[]) => void
  ) => (
    <div className="space-y-2 rounded-lg border p-3 bg-muted/20">
      <div>
        <Label className="text-sm font-semibold">{t('users.permissions')}</Label>
        <p className="text-xs text-muted-foreground">{t('users.permissions_hint')}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        {ALL_PERMISSIONS.map((perm) => {
          const checked = selected.includes(perm);
          return (
            <label
              key={perm}
              className={`flex items-center gap-2 text-xs p-2 rounded-md border cursor-pointer transition-colors ${
                checked ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border hover:bg-muted/40'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onChange(togglePermission(selected, perm))}
                className="accent-primary"
              />
              <span>{getPermissionLabel(perm)}</span>
            </label>
          );
        })}
      </div>
    </div>
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-card border flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">{t('users.title')}</h1>
              <p className="text-sm text-muted-foreground">{t('users.description')}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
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
            {isAdmin && (
              <Button onClick={() => setAddDialogOpen(true)}>
                <Plus className="me-2 h-4 w-4" />
                {t('users.add_user')}
              </Button>
            )}
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
          <Card className="border-s-4 border-s-blue-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-blue-500">{t('users.total_users')}</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalUsers}</div>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-emerald-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-emerald-500">{t('users.active_users')}</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeCount}</div>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-purple-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-purple-500">{t('users.admins')}</CardTitle>
              <Shield className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminsCount}</div>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-sky-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-sky-500">{t('users.employees')}</CardTitle>
              <UserCog className="h-4 w-4 text-sky-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{employeesCount}</div>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-amber-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-amber-500">{t('users.customers')}</CardTitle>
              <User className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{customersCount}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row gap-3 bg-card/50 p-2 rounded-lg border shadow-sm items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder={t('users.search_placeholder')}
              className="ps-10 w-full bg-transparent border-0 focus-visible:ring-0 shadow-none h-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex gap-2 flex-wrap w-full lg:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <Filter className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-10 w-full sm:w-[150px] pe-9 ps-3 bg-background border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
              >
                <option value="ALL">{t('users.all_roles')}</option>
                <option value="ADMIN">{t('users.admin')}</option>
                <option value="EMPLOYEE">{t('users.employee')}</option>
                <option value="CUSTOMER">{t('users.customer')}</option>
              </select>
            </div>

            <div className="relative flex-1 sm:flex-none">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 w-full sm:w-[140px] px-3 bg-background border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ALL">{t('users.all_statuses')}</option>
                <option value="ACTIVE">{t('users.active')}</option>
                <option value="INACTIVE">{t('users.inactive')}</option>
              </select>
            </div>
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
                <p className="text-muted-foreground">{t('users.no_users')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-start">
                  <thead className="text-muted-foreground border-b border-border/50 bg-muted/30">
                    <tr>
                      <th className="py-4 px-4 font-medium text-start">{t('users.user')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.role')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.status')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.registration_date')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.total_purchases')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('users.balance')}</th>
                      <th className="py-4 px-4 font-medium text-end">{t('users.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {paginatedUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                                u.role === 'ADMIN'
                                  ? 'bg-purple-600/20 text-purple-500 border border-purple-500/30'
                                  : u.role === 'EMPLOYEE'
                                    ? 'bg-sky-500/20 text-sky-500 border border-sky-500/30'
                                    : 'bg-primary/15 text-primary'
                              }`}
                            >
                              {u.role === 'ADMIN' ? (
                                <Shield className="h-5 w-5" />
                              ) : u.role === 'EMPLOYEE' ? (
                                <UserCog className="h-5 w-5" />
                              ) : (
                                <User className="h-5 w-5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-semibold text-sm truncate">{u.name}</h3>
                              <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                              {u.role === 'EMPLOYEE' && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {(u.permissions || []).slice(0, 3).map((perm) => (
                                    <span
                                      key={perm}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400"
                                    >
                                      {getPermissionLabel(perm)}
                                    </span>
                                  ))}
                                  {(u.permissions || []).length > 3 && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                      +{(u.permissions || []).length - 3}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">{renderRoleBadge(u.role)}</td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            disabled={!isAdmin || u.role === 'ADMIN'}
                            onClick={() => handleToggleStatus(u)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                              u.isActive
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                : 'bg-muted text-muted-foreground border-border/50'
                            } ${isAdmin && u.role !== 'ADMIN' ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                u.isActive ? 'bg-emerald-500' : 'bg-muted-foreground'
                              }`}
                            />
                            {u.isActive ? t('users.active') : t('users.inactive')}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-center text-xs text-muted-foreground whitespace-nowrap">
                          {u.createdAt ? formatDate(u.createdAt) : '-'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-bold text-sm">{formatCurrency(u.totalSpent || 0)}</span>
                            <span className="text-[11px] text-muted-foreground">
                              {u._count?.orders || 0} {t('users.num_orders')}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center font-medium text-sm">
                          {formatCurrency(u.wallet?.balance || 0)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            {hasPermission('manage_codes') && (
                              <Button
                                variant="ghost"
                                size="icon"
                                title={t('wallets.charge_balance')}
                                className="h-8 w-8 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 rounded"
                                onClick={() => openWalletModal(u)}
                              >
                                <Wallet className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              title={t('users.view_details')}
                              className="h-8 w-8 bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 rounded"
                              onClick={() => openViewModal(u)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            {isAdmin && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title={t('common.edit')}
                                  className="h-8 w-8 bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 rounded"
                                  onClick={() => openEditModal(u)}
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                                {u.role !== 'ADMIN' && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title={t('common.delete')}
                                    className="h-8 w-8 bg-red-600/10 text-red-500 hover:bg-red-600/20 rounded"
                                    onClick={() => {
                                      setUserToDelete(u);
                                      setDeleteDialogOpen(true);
                                    }}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </>
                            )}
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
            <div className="flex flex-wrap items-center justify-between px-4 py-3 border-t bg-muted/20 gap-3">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 bg-card"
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
                  className="h-8 w-8 bg-card"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  {isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </Button>
              </div>
              <span className="text-sm text-muted-foreground">
                {t('common.showing')} {(currentPage - 1) * itemsPerPage + 1} -{' '}
                {Math.min(currentPage * itemsPerPage, filteredUsers.length)} {t('common.of')}{' '}
                {filteredUsers.length}
              </span>
            </div>
          )}
        </Card>
      </div>

      {/* Add User Modal */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('users.add_user')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddUser} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="add-name">{t('users.name')}</Label>
              <Input
                id="add-name"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-email">{t('users.email')}</Label>
              <Input
                id="add-email"
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-password">{t('users.password')}</Label>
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
              <Label htmlFor="add-role">{t('users.role')}</Label>
              <select
                id="add-role"
                value={addForm.role}
                onChange={(e) =>
                  setAddForm({ ...addForm, role: e.target.value as UserRole })
                }
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="CUSTOMER">{t('users.customer')}</option>
                <option value="EMPLOYEE">{t('users.employee')}</option>
                <option value="ADMIN">{t('users.admin')}</option>
              </select>
            </div>

            {addForm.role === 'EMPLOYEE' &&
              renderPermissionsPicker(addForm.permissions, (next) =>
                setAddForm({ ...addForm, permissions: next })
              )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isAdding}>
                {isAdding && <Loader2 className="h-4 w-4 animate-spin me-2" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('users.edit_user')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="edit-name">{t('users.name')}</Label>
              <Input
                id="edit-name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">{t('users.email')}</Label>
              <Input
                id="edit-email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-password">{t('users.new_password')}</Label>
              <Input
                id="edit-password"
                type="password"
                placeholder={t('users.leave_blank')}
                value={editForm.password}
                onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-role">{t('users.role')}</Label>
              <select
                id="edit-role"
                value={editForm.role}
                onChange={(e) =>
                  setEditForm({ ...editForm, role: e.target.value as UserRole })
                }
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="CUSTOMER">{t('users.customer')}</option>
                <option value="EMPLOYEE">{t('users.employee')}</option>
                <option value="ADMIN">{t('users.admin')}</option>
              </select>
            </div>

            {editForm.role === 'EMPLOYEE' &&
              renderPermissionsPicker(editForm.permissions, (next) =>
                setEditForm({ ...editForm, permissions: next })
              )}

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
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  {viewingUser.role === 'ADMIN' ? (
                    <Shield className="h-7 w-7" />
                  ) : viewingUser.role === 'EMPLOYEE' ? (
                    <UserCog className="h-7 w-7" />
                  ) : (
                    <User className="h-7 w-7" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold">{viewingUser.name}</h3>
                  <p className="text-muted-foreground text-sm">{viewingUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-muted/40 p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">{t('users.role')}</p>
                  <p className="font-semibold">{getRoleLabel(viewingUser.role)}</p>
                </div>
                <div className="bg-muted/40 p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">{t('users.status')}</p>
                  <p className="font-semibold">
                    {viewingUser.isActive ? t('users.active') : t('users.inactive')}
                  </p>
                </div>
                <div className="bg-muted/40 p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">{t('users.balance')}</p>
                  <p className="font-semibold">{formatCurrency(viewingUser.wallet?.balance || 0)}</p>
                </div>
                <div className="bg-muted/40 p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">{t('users.total_purchases')}</p>
                  <p className="font-semibold">
                    {formatCurrency(viewingUser.totalSpent || 0)} ({viewingUser._count?.orders || 0})
                  </p>
                </div>
              </div>
              {viewingUser.role === 'EMPLOYEE' && (
                <div className="bg-muted/40 p-3 rounded-lg space-y-2">
                  <p className="text-xs text-muted-foreground">{t('users.permissions')}</p>
                  {(viewingUser.permissions || []).length === 0 ? (
                    <p className="text-xs italic text-muted-foreground">{t('users.no_permissions')}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(viewingUser.permissions || []).map((perm) => (
                        <Badge key={perm} variant="secondary" className="text-xs">
                          {getPermissionLabel(perm)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('users.delete_confirm')}</AlertDialogTitle>
            <AlertDialogDescription>{t('users.delete_warning')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Wallet Modal */}
      <Dialog open={walletDialogOpen} onOpenChange={setWalletDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('wallets.recharge_title')}</DialogTitle>
          </DialogHeader>
          {walletUser && (
            <form onSubmit={handleRecharge} className="space-y-4 pt-2">
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border">
                <div>
                  <h4 className="font-medium text-sm">{walletUser.name}</h4>
                  <p className="text-xs text-muted-foreground">{walletUser.email}</p>
                </div>
                <div className="text-end">
                  <p className="text-xs text-muted-foreground">{t('wallets.current_balance')}</p>
                  <p className="font-bold text-lg">{formatCurrency(walletUser.wallet?.balance || 0)}</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="code">{t('wallets.recharge_code_label')}</Label>
                <Input
                  id="code"
                  type="text"
                  placeholder={t('wallets.recharge_code_placeholder')}
                  value={rechargeCode}
                  onChange={(e) => setRechargeCode(e.target.value.toUpperCase())}
                  required
                />
                <p className="text-xs text-muted-foreground">{t('wallets.recharge_code_description')}</p>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setWalletDialogOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={isRecharging}>
                  {isRecharging && <Loader2 className="h-4 w-4 animate-spin me-2" />}
                  {t('wallets.complete_charge')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
