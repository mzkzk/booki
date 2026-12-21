import { useState, useEffect } from 'react';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { Gift, Plus, Copy, Check, Loader2, Download, RefreshCcw, FilterX, CalendarDays, Tag, MapPin, Search, CheckCircle2, Clock, XCircle, MoreVertical, Edit, Files, FileSpreadsheet, Eye, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { useThemeLang } from '@/context/ThemeLangContext';
import { exportWorkbook, type ExportFormat } from '@/lib/export';
import type { RedeemCode } from '@/types';
import api from '@/lib/api';
import { LineChart, Line, ResponsiveContainer } from 'recharts';

export function CodesPage() {
  const { t } = useTranslation();
  const { hasPermission } = useAuth();
  const { language } = useThemeLang();
  const isRtl = language === 'ar';
  const canExport = hasPermission('export_data');
  const [codes, setCodes] = useState<RedeemCode[]>([]);
  const [filteredCodes, setFilteredCodes] = useState<RedeemCode[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [count, setCount] = useState(1);
  const [amount, setAmount] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('all');
  const { toast } = useToast();

  // Action dialogs state
  const [selectedCode, setSelectedCode] = useState<RedeemCode | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editAmount, setEditAmount] = useState('');
  const [editExpiresAt, setEditExpiresAt] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
    fetchCodes({ status: statusFilter, period: periodFilter, search: searchQuery });
  }, [statusFilter, periodFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchCodes({ status: statusFilter, period: periodFilter, search: searchQuery });
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchCodes = async (filters?: { status?: string; period?: string; search?: string }) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
      if (filters?.period && filters.period !== 'all') params.set('period', filters.period);
      if (filters?.search) params.set('search', filters.search);

      const { data } = await api.get(`/redeem/codes/filter?${params.toString()}`);
      setCodes(data);
      setFilteredCodes(data);
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_codes'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const clearFilters = () => {
    setStatusFilter('all');
    setPeriodFilter('all');
    setSearchQuery('');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    try {
      const payload: any = {
        count: parseInt(count.toString()),
        amount: Math.round(parseFloat(amount) * 100),
      };
      if (expiresAt) {
        payload.expiresAt = new Date(expiresAt).toISOString();
      }

      const { data } = await api.post('/redeem/codes', payload);
      setGeneratedCodes(data.codes);
      toast({ title: t('toast.success'), description: t('toast.generated_codes', { count: data.count }), variant: 'success' });
      fetchCodes();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_load_codes'),
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast({ title: t('toast.copied'), description: t('toast.copied_clipboard'), variant: 'success' });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const toDatetimeLocalValue = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const openDetailsDialog = (code: RedeemCode) => {
    setSelectedCode(code);
    setDetailsDialogOpen(true);
  };

  const openEditDialog = (code: RedeemCode) => {
    if (code.isUsed) {
      toast({ title: t('toast.error'), description: t('codes.used_code_locked'), variant: 'destructive' });
      return;
    }
    setSelectedCode(code);
    setEditAmount((code.amount / 100).toFixed(2));
    setEditExpiresAt(toDatetimeLocalValue(code.expiresAt));
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (code: RedeemCode) => {
    if (code.isUsed) {
      toast({ title: t('toast.error'), description: t('codes.used_code_locked'), variant: 'destructive' });
      return;
    }
    setSelectedCode(code);
    setDeleteDialogOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCode) return;
    const parsedAmount = Math.round(parseFloat(editAmount) * 100);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_codes'), variant: 'destructive' });
      return;
    }

    setIsSavingEdit(true);
    try {
      const payload: { amount: number; expiresAt: string | null } = {
        amount: parsedAmount,
        expiresAt: editExpiresAt ? new Date(editExpiresAt).toISOString() : null,
      };
      await api.put(`/redeem/codes/${selectedCode.id}`, payload);
      toast({ title: t('toast.success'), description: t('codes.code_updated'), variant: 'success' });
      setEditDialogOpen(false);
      fetchCodes({ status: statusFilter, period: periodFilter, search: searchQuery });
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_load_codes'),
        variant: 'destructive',
      });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedCode) return;
    setIsDeleting(true);
    try {
      await api.delete(`/redeem/codes/${selectedCode.id}`);
      toast({ title: t('toast.success'), description: t('codes.code_deleted'), variant: 'success' });
      setDeleteDialogOpen(false);
      setSelectedCode(null);
      fetchCodes({ status: statusFilter, period: periodFilter, search: searchQuery });
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_load_codes'),
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExport = (format: ExportFormat) => {
    if (!canExport) {
      toast({ title: t('toast.error'), description: t('export.no_permission'), variant: 'destructive' });
      return;
    }

    const totalValue = filteredCodes.reduce((sum, code) => sum + (code.amount || 0), 0) / 100;
    const activeCount = filteredCodes.filter((c) => !c.isUsed && (!c.expiresAt || new Date(c.expiresAt) >= new Date())).length;
    const usedCount = filteredCodes.filter((c) => c.isUsed).length;
    const expiredCount = filteredCodes.filter((c) => !c.isUsed && c.expiresAt && new Date(c.expiresAt) < new Date()).length;

    const getCodeStatusLabel = (code: RedeemCode) => {
      if (code.isUsed) return t('codes.used');
      if (code.expiresAt && new Date(code.expiresAt) < new Date()) return t('codes.expired');
      return t('codes.active');
    };

    try {
      exportWorkbook({
        filenameBase: 'codes',
        format,
        isRtl,
        sheets: [
          {
            name: t('export.codes_sheet'),
            headers: [
              t('codes.code'),
              t('codes.value'),
              t('codes.status'),
              t('codes.created_at'),
              t('codes.used_at'),
              t('codes.used_by'),
            ],
            rows: filteredCodes.map((code) => [
              code.code,
              Number((code.amount / 100).toFixed(2)),
              getCodeStatusLabel(code),
              formatDate(code.createdAt),
              code.usedAt ? formatDate(code.usedAt) : '-',
              (code as RedeemCode & { usedBy?: { name?: string }; transactions?: Array<{ wallet?: { user?: { name?: string } } }> }).usedBy?.name ||
                (code as RedeemCode & { transactions?: Array<{ wallet?: { user?: { name?: string } } }> }).transactions?.[0]?.wallet?.user?.name ||
                '-',
            ]),
          },
          {
            name: t('export.summary_sheet'),
            headers: [t('export.metric'), t('export.value')],
            rows: [
              [t('codes.total_codes'), filteredCodes.length],
              [t('codes.active_codes'), activeCount],
              [t('codes.used_codes'), usedCount],
              [t('codes.expired_codes'), expiredCount],
              [t('codes.value'), Number(totalValue.toFixed(2))],
            ],
          },
        ],
      });
      toast({ title: t('toast.success'), description: t('toast.codes_exported'), variant: 'success' });
    } catch {
      toast({ title: t('toast.error'), description: t('toast.export_failed'), variant: 'destructive' });
    }
  };

  // Metrics Calculations
  const activeCodes = codes.filter(c => !c.isUsed && (!c.expiresAt || new Date(c.expiresAt) >= new Date()));
  const usedCodes = codes.filter(c => c.isUsed);
  const expiredCodes = codes.filter(c => !c.isUsed && c.expiresAt && new Date(c.expiresAt) < new Date());
  
  const activePercentage = codes.length > 0 ? Math.round((activeCodes.length / codes.length) * 100) : 0;
  const usedPercentage = codes.length > 0 ? Math.round((usedCodes.length / codes.length) * 100) : 0;
  const expiredPercentage = codes.length > 0 ? Math.round((expiredCodes.length / codes.length) * 100) : 0;

  // Pagination Logic
  const totalPages = Math.ceil(filteredCodes.length / itemsPerPage);
  const paginatedCodes = filteredCodes.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Sparkline series derived from real redeem code records
  const buildSparkline = (items: RedeemCode[]) => {
    const now = new Date();
    const buckets: { v: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const endOfDay = new Date(now);
      endOfDay.setDate(now.getDate() - i);
      endOfDay.setHours(23, 59, 59, 999);
      const count = items.filter((c) => new Date(c.createdAt) <= endOfDay).length;
      buckets.push({ v: count });
    }
    return buckets;
  };
  const totalSparkline = buildSparkline(codes);
  const activeSparkline = buildSparkline(activeCodes);
  const usedSparkline = buildSparkline(usedCodes);
  const expiredSparkline = buildSparkline(expiredCodes);

  const getStatusBadge = (code: RedeemCode) => {
    if (code.isUsed) {
      return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20"><div className="h-1.5 w-1.5 rounded-full bg-amber-500"></div>{t('codes.used')}</span>;
    } else if (code.expiresAt && new Date(code.expiresAt) < new Date()) {
      return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20"><div className="h-1.5 w-1.5 rounded-full bg-red-500"></div>{t('codes.expired')}</span>;
    } else {
      return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"><div className="h-1.5 w-1.5 rounded-full bg-emerald-500"></div>{t('codes.active')}</span>;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col-reverse md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto" onClick={() => { setDialogOpen(true); setGeneratedCodes([]); }}>
              <Plus className="me-2 h-4 w-4" />
              {t('codes.generate')}
            </Button>
            {canExport && (
              <>
                <Button variant="outline" className="flex-1 sm:flex-none border-dashed hover:bg-muted/50 text-foreground border-border" onClick={() => handleExport('xlsx')}>
                  <FileSpreadsheet className="me-2 h-4 w-4" />
                  {t('export.excel_short')}
                </Button>
                <Button variant="outline" className="flex-1 sm:flex-none border-dashed hover:bg-muted/50 text-foreground border-border" onClick={() => handleExport('csv')}>
                  <Download className="me-2 h-4 w-4" />
                  {t('export.csv_short')}
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => fetchCodes()} className="flex-1 sm:flex-none hover:bg-muted/50 text-foreground border-border">
              <RefreshCcw className="me-2 h-4 w-4" />
              {t('common.refresh')}
            </Button>
          </div>
          <div className="flex flex-col items-end w-full md:w-auto">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight">{t('codes.title')}</h1>
              <div className="h-10 w-10 rounded-lg bg-card border flex items-center justify-center">
                <Gift className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
              <span>{t('codes.description')}</span>
            </p>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Gift className="h-5 w-5 text-blue-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-blue-500">{t('codes.total_codes')}</CardTitle>
                <div className="text-2xl font-bold mt-1">{codes.length}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end">{t('codes.all_codes')}</p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={totalSparkline}>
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
                <CardTitle className="text-sm font-medium text-emerald-500">{t('codes.active_codes')}</CardTitle>
                <div className="text-2xl font-bold mt-1">{activeCodes.length}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end">{activePercentage}% {t('codes.of_total')}</p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeSparkline}>
                  <Line type="monotone" dataKey="v" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <Clock className="h-5 w-5 text-amber-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-amber-500">{t('codes.used_codes')}</CardTitle>
                <div className="text-2xl font-bold mt-1">{usedCodes.length}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end">{usedPercentage}% {t('codes.of_total')}</p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={usedSparkline}>
                  <Line type="monotone" dataKey="v" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-red-500/10 flex items-center justify-center">
                <XCircle className="h-5 w-5 text-red-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-red-500">{t('codes.expired_codes')}</CardTitle>
                <div className="text-2xl font-bold mt-1 text-red-500">{expiredCodes.length}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end">{expiredPercentage}% {t('codes.of_total')}</p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={expiredSparkline}>
                  <Line type="monotone" dataKey="v" stroke="#ef4444" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row gap-3 bg-card/50 p-2 rounded-lg border shadow-sm items-center">
          <Button variant="outline" className="hidden lg:flex px-4 gap-2 border-dashed bg-transparent w-full lg:w-auto shrink-0 text-foreground border-border hover:bg-muted/50" onClick={clearFilters}>
            <FilterX className="h-4 w-4" />
            {t('codes.clear_filters')}
          </Button>
          
          <div className="w-[1px] bg-border h-8 hidden lg:block mx-1"></div>
          
          <div className="flex gap-2 flex-wrap sm:flex-nowrap w-full lg:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <MapPin className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select className="h-10 w-full sm:w-[150px] pe-9 ps-3 bg-background border rounded-md text-sm text-foreground outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer">
                <option value="all">{t('codes.all_governorates')}</option>
              </select>
            </div>

            <div className="relative flex-1 sm:flex-none">
              <Tag className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select
                className="h-10 w-full sm:w-[130px] pe-9 ps-3 bg-background border rounded-md text-sm text-foreground outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">{t('codes.all_statuses')}</option>
                <option value="active">{t('codes.active')}</option>
                <option value="used">{t('codes.used')}</option>
                <option value="expired">{t('codes.expired')}</option>
              </select>
            </div>

            <div className="relative flex-1 sm:flex-none">
              <CalendarDays className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select
                className="h-10 w-full sm:w-[130px] pe-9 ps-3 bg-background border rounded-md text-sm text-foreground outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
              >
                <option value="all">{t('codes.all_periods')}</option>
                <option value="today">{t('common.today')}</option>
                <option value="week">{t('common.this_week')}</option>
                <option value="month">{t('common.this_month')}</option>
              </select>
            </div>
          </div>

          <div className="w-[1px] bg-border h-8 hidden lg:block mx-1"></div>

          <div className="relative flex-1 w-full lg:w-auto">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder={t('codes.search_placeholder')}
              className="pe-10 w-full bg-transparent border-0 focus-visible:ring-0 shadow-none h-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
            ) : filteredCodes.length === 0 ? (
              <div className="text-center py-12">
                <Gift className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-20" />
                <p className="text-muted-foreground">{t('codes.no_codes')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-start">
                  <thead className="text-muted-foreground border-b border-border/50 bg-muted/30">
                    <tr>
                      <th className="py-4 px-4 font-medium text-end">{t('codes.actions')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('codes.created_at')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('codes.used_at')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('codes.used_by')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('codes.status')}</th>
                      <th className="py-4 px-4 font-medium text-center">{t('codes.value')}</th>
                      <th className="py-4 px-4 font-medium text-start">{t('codes.code')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {paginatedCodes.map((code) => (
                      <tr key={code.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 bg-muted hover:bg-muted/80 text-muted-foreground rounded"
                                  title={t('codes.actions')}
                                  aria-label={t('codes.actions')}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align={isRtl ? 'end' : 'start'}>
                                <DropdownMenuItem onClick={() => openDetailsDialog(code)}>
                                  <Eye className="me-2 h-4 w-4" />
                                  {t('codes.view_details')}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => copyToClipboard(code.code)}>
                                  <Copy className="me-2 h-4 w-4" />
                                  {t('codes.copy_code')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => openEditDialog(code)}
                                  disabled={code.isUsed}
                                >
                                  <Edit className="me-2 h-4 w-4" />
                                  {t('codes.edit_code')}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => openDeleteDialog(code)}
                                  disabled={code.isUsed}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="me-2 h-4 w-4" />
                                  {t('codes.delete_code')}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 rounded disabled:opacity-40"
                              title={code.isUsed ? t('codes.used_code_locked') : t('codes.edit_code')}
                              aria-label={t('codes.edit_code')}
                              disabled={code.isUsed}
                              onClick={() => openEditDialog(code)}
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 bg-muted hover:bg-muted/80 text-foreground rounded"
                              title={t('codes.copy_code')}
                              aria-label={t('codes.copy_code')}
                              onClick={() => copyToClipboard(code.code)}
                            >
                              {copiedCode === code.code ? (
                                <Check className="h-3.5 w-3.5 text-green-500" />
                              ) : (
                                <Files className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center text-muted-foreground text-[12px]">
                          {formatDate(code.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-center text-muted-foreground text-[12px]">
                          {code.usedAt ? formatDate(code.usedAt) : '-'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-[13px]">{(code as any).transactions?.[0]?.wallet?.user?.name || '-'}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {getStatusBadge(code)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-bold text-[14px]">{formatCurrency(code.amount)}</span>
                        </td>
                        <td className="py-3 px-4 text-start">
                          <div className="flex items-center justify-start gap-2 border bg-muted/30 rounded px-3 py-1.5 w-fit">
                            <span className="font-mono font-medium text-[13px]">{code.code}</span>
                            <button 
                              className="text-muted-foreground hover:text-foreground transition-colors" 
                              title={t('common.copy')}
                              onClick={() => copyToClipboard(code.code)}
                            >
                              {copiedCode === code.code ? (
                                <Check className="h-3.5 w-3.5 text-green-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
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
          {!isLoading && filteredCodes.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 border-t bg-muted/20 gap-4">
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-8 w-8 bg-card"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  {isRtl ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </Button>
                <div className="h-8 w-8 flex items-center justify-center bg-blue-600 text-white rounded font-medium text-sm">
                  {currentPage}
                </div>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-8 w-8 bg-card"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  {isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </Button>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span>{t('common.show')}</span>
                  <select
                    className="h-8 px-2 bg-transparent border rounded text-xs outline-none focus:ring-1 focus:ring-primary"
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    <option value="10">10</option>
                    <option value="20">20</option>
                    <option value="50">50</option>
                  </select>
                </div>
                <span>
                  {t('common.showing')} {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredCodes.length)} {t('common.of')} {filteredCodes.length}
                </span>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Generate Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('codes.generate_title')}</DialogTitle>
            <DialogDescription>{t('codes.generate_desc')}</DialogDescription>
          </DialogHeader>

          {generatedCodes.length > 0 ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted p-4 space-y-2">
                <p className="font-medium">{t('codes.generated_codes')}</p>
                {generatedCodes.map((code) => (
                  <div key={code} className="flex items-center justify-between bg-background rounded px-3 py-2">
                    <code className="font-mono text-sm">{code}</code>
                    <Button variant="ghost" size="sm" onClick={() => copyToClipboard(code)}>
                      {copiedCode === code ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                ))}
              </div>
              <DialogFooter>
                <Button onClick={() => { setDialogOpen(false); setGeneratedCodes([]); }}>
                  {t('codes.done')}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleGenerate}>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="count">{t('codes.num_codes')}</Label>
                  <Input
                    id="count"
                    type="number"
                    min={1}
                    max={100}
                    value={count}
                    onChange={(e) => setCount(parseInt(e.target.value) || 1)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">{t('codes.amount_per_code')}</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expiresAt">{t('codes.expiration_date')}</Label>
                  <Input
                    id="expiresAt"
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={isGenerating}>
                  {isGenerating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t('codes.generating')}
                    </>
                  ) : (
                    t('codes.generate')
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Details Dialog */}
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('codes.details_title')}</DialogTitle>
          </DialogHeader>
          {selectedCode && (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-between gap-2 bg-muted/50 rounded-lg px-3 py-2.5 border">
                <code className="font-mono text-sm font-semibold">{selectedCode.code}</code>
                <Button variant="ghost" size="sm" onClick={() => copyToClipboard(selectedCode.code)}>
                  {copiedCode === selectedCode.code ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">{t('codes.value')}</p>
                  <p className="font-semibold mt-0.5">{formatCurrency(selectedCode.amount)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">{t('codes.status')}</p>
                  <div className="mt-0.5">{getStatusBadge(selectedCode)}</div>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">{t('codes.created_at')}</p>
                  <p className="mt-0.5">{formatDate(selectedCode.createdAt)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">{t('codes.expires_at')}</p>
                  <p className="mt-0.5">{selectedCode.expiresAt ? formatDate(selectedCode.expiresAt) : t('codes.no_expiration')}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">{t('codes.used_at')}</p>
                  <p className="mt-0.5">{selectedCode.usedAt ? formatDate(selectedCode.usedAt) : '-'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">{t('codes.used_by')}</p>
                  <p className="mt-0.5">{(selectedCode as any).transactions?.[0]?.wallet?.user?.name || '-'}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailsDialogOpen(false)}>
              {t('codes.done')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('codes.edit_title')}</DialogTitle>
            <DialogDescription>{t('codes.edit_desc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit}>
            <div className="grid gap-4 py-4">
              {selectedCode && (
                <div className="bg-muted/50 rounded px-3 py-2 font-mono text-sm border">
                  {selectedCode.code}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="editAmount">{t('codes.amount_per_code')}</Label>
                <Input
                  id="editAmount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editExpiresAt">{t('codes.expiration_date')}</Label>
                <Input
                  id="editExpiresAt"
                  type="datetime-local"
                  value={editExpiresAt}
                  onChange={(e) => setEditExpiresAt(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isSavingEdit}>
                {isSavingEdit ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    {t('codes.generating')}
                  </>
                ) : (
                  t('codes.save_changes')
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('codes.delete_title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('codes.delete_desc')}
              {selectedCode && (
                <span className="block mt-2 font-mono font-semibold text-foreground">{selectedCode.code}</span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : null}
              {t('codes.delete_confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
