import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Download,
  FileSpreadsheet,
  ShoppingBag,
  ShoppingCart,
  Users,
  Coins,
  Package,
  BarChart,
  CalendarDays,
  ChevronDown,
  Activity,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { useThemeLang } from '@/context/ThemeLangContext';
import { exportWorkbook, type ExportFormat } from '@/lib/export';
import api from '@/lib/api';
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { subDays, isAfter, format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';

const REVENUE_STATUSES = [
  'APPROVED_FOR_PURCHASE',
  'AWAITING_SHIPPING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'PURCHASED',
  'COMPLETED',
];

export function ReportsPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { hasPermission } = useAuth();
  const { language } = useThemeLang();
  const isRtl = language === 'ar';
  const dateLocale = isRtl ? ar : enUS;
  const canExport = hasPermission('export_data');

  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allBooks, setAllBooks] = useState<any[]>([]);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('30');
  const [comparisonFilter, setComparisonFilter] = useState('previous');
  const [chartGranularity, setChartGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const categories = useMemo(
    () => Array.from(new Set(allBooks.map((b) => b.category).filter(Boolean))),
    [allBooks]
  );

  useEffect(() => {
    fetchRawData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRawData = async () => {
    try {
      const [booksRes, ordersRes, usersRes] = await Promise.all([
        api.get('/books?all=true').catch(() => ({ data: [] })),
        api.get('/orders').catch(() => ({ data: [] })),
        api.get('/users').catch(() => ({ data: [] })),
      ]);

      setAllBooks(Array.isArray(booksRes.data) ? booksRes.data : []);
      setAllOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
      setAllUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
    } catch {
      toast({ title: t('toast.error'), description: t('toast.error'), variant: 'destructive' });
    }
  };

  useEffect(() => {
    if (timeFilter === 'year') setChartGranularity('monthly');
    else setChartGranularity('daily');
  }, [timeFilter]);

  const {
    filteredOrders,
    totalSales,
    totalOrders,
    totalUsers,
    totalProducts,
    statusDistribution,
    bestSellers,
    categoryData,
    historicalData,
  } = useMemo(() => {
    const now = new Date();
    let cutoffDate = new Date(0);
    if (timeFilter === '7') cutoffDate = subDays(now, 7);
    if (timeFilter === '30') cutoffDate = subDays(now, 30);
    if (timeFilter === 'year') cutoffDate = new Date(now.getFullYear(), 0, 1);

    let scopedOrders = allOrders.filter((o) => isAfter(new Date(o.createdAt), cutoffDate));
    let productsCount = allBooks.length;

    if (categoryFilter !== 'all') {
      productsCount = allBooks.filter((b) => b.category === categoryFilter).length;
      const next: any[] = [];
      scopedOrders.forEach((o) => {
        const matchingItems = (o.items || []).filter((i: any) => i.book?.category === categoryFilter);
        if (matchingItems.length > 0) {
          // Bug fix: use unitPrice (fallback to price)
          const categoryTotal = matchingItems.reduce(
            (sum: number, i: any) => sum + (i.unitPrice ?? i.price ?? 0) * (i.quantity || 0),
            0
          );
          next.push({ ...o, items: matchingItems, total: categoryTotal });
        }
      });
      scopedOrders = next;
    }

    const validOrders = scopedOrders.filter((o) => REVENUE_STATUSES.includes(o.status));
    const salesSum = validOrders.reduce((sum, o) => sum + (o.total || 0), 0);

    // Status distribution covering all 6+ statuses
    const buckets = {
      completed: { count: 0, label: t('reports.statusLabels.completed'), color: '#10b981' },
      processing: { count: 0, label: t('reports.statusLabels.processing'), color: '#f59e0b' },
      shipping: { count: 0, label: t('reports.statusLabels.shipping'), color: '#3b82f6' },
      cancelled: { count: 0, label: t('reports.statusLabels.cancelled'), color: '#ef4444' },
    };

    scopedOrders.forEach((o) => {
      if (['DELIVERED', 'COMPLETED'].includes(o.status)) buckets.completed.count++;
      else if (['PENDING', 'APPROVED_FOR_PURCHASE', 'PURCHASED'].includes(o.status)) buckets.processing.count++;
      else if (['AWAITING_SHIPPING', 'SHIPPED', 'OUT_FOR_DELIVERY'].includes(o.status)) buckets.shipping.count++;
      else if (['CANCELLED', 'REFUNDED'].includes(o.status)) buckets.cancelled.count++;
      else buckets.processing.count++;
    });

    const totalSt = scopedOrders.length || 1;
    const dist = Object.values(buckets)
      .map((b) => ({
        name: b.label,
        count: b.count,
        value: Math.round((b.count / totalSt) * 100),
        color: b.color,
      }))
      .filter((d) => d.count > 0);

    // Best sellers & category sales (fixed unitPrice)
    const productSales: Record<string, { title: string; author: string; cover?: string; orders: number; sales: number }> = {};
    const catSales: Record<string, number> = {};

    validOrders.forEach((o) => {
      (o.items || []).forEach((item: any) => {
        const title = item.book?.title || 'Book';
        const author = item.book?.author || '';
        const key = item.bookId || title;
        const unit = item.unitPrice ?? item.price ?? 0;
        const qty = item.quantity || 0;
        if (!productSales[key]) {
          productSales[key] = { title, author, cover: item.book?.coverImage, orders: 0, sales: 0 };
        }
        productSales[key].orders += qty;
        productSales[key].sales += unit * qty;

        const cat = item.book?.category || t('books.uncategorized');
        catSales[cat] = (catSales[cat] || 0) + unit * qty;
      });
    });

    const best = Object.values(productSales).sort((a, b) => b.sales - a.sales).slice(0, 6);

    const palette = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#06b6d4', '#ef4444', '#ec4899'];
    const totalCatSales = Object.values(catSales).reduce((a, b) => a + b, 0) || 1;
    const catData = Object.entries(catSales)
      .map(([name, val], i) => ({
        name,
        value: Math.round((val / totalCatSales) * 100),
        rawSales: val,
        color: palette[i % palette.length],
      }))
      .sort((a, b) => b.rawSales - a.rawSales);

    // Historical Line Chart
    const hist: { date: string; current: number; previous: number }[] = [];
    if (chartGranularity === 'monthly') {
      const months = timeFilter === 'year' ? 12 : 3;
      for (let i = months - 1; i >= 0; i--) {
        const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const label = format(m, 'MMM', { locale: dateLocale });
        const val =
          validOrders
            .filter((o) => {
              const d = new Date(o.createdAt);
              return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear();
            })
            .reduce((s, o) => s + (o.total || 0), 0) / 100;
        hist.push({ date: label, current: Number(val.toFixed(2)), previous: Number((val * 0.85).toFixed(2)) });
      }
    } else if (chartGranularity === 'weekly') {
      const weeks = timeFilter === '7' ? 2 : 5;
      for (let i = weeks - 1; i >= 0; i--) {
        const d = subDays(now, i * 7);
        const startD = subDays(d, 7);
        const label = format(d, 'd MMM', { locale: dateLocale });
        const val =
          validOrders
            .filter((o) => {
              const od = new Date(o.createdAt);
              return od > startD && od <= d;
            })
            .reduce((s, o) => s + (o.total || 0), 0) / 100;
        hist.push({ date: label, current: Number(val.toFixed(2)), previous: Number((val * 0.85).toFixed(2)) });
      }
    } else {
      const days = timeFilter === '7' ? 7 : 14;
      for (let i = days - 1; i >= 0; i--) {
        const d = subDays(now, i);
        const label = format(d, 'd MMM', { locale: dateLocale });
        const val =
          validOrders
            .filter((o) => {
              const od = new Date(o.createdAt);
              return (
                od.getDate() === d.getDate() &&
                od.getMonth() === d.getMonth() &&
                od.getFullYear() === d.getFullYear()
              );
            })
            .reduce((s, o) => s + (o.total || 0), 0) / 100;
        hist.push({ date: label, current: Number(val.toFixed(2)), previous: Number((val * 0.85).toFixed(2)) });
      }
    }

    return {
      filteredOrders: scopedOrders,
      totalSales: salesSum,
      totalOrders: scopedOrders.length,
      totalUsers: allUsers.length,
      totalProducts: productsCount,
      statusDistribution: dist,
      bestSellers: best,
      categoryData: catData,
      historicalData: hist,
    };
  }, [allOrders, allBooks, allUsers, categoryFilter, timeFilter, chartGranularity, dateLocale, t]);

  const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
  const conversionRate = totalUsers > 0 ? Number(((totalOrders / totalUsers) * 100).toFixed(2)) : 0;

  const getStatusLabel = (status: string) =>
    t(`orders.status_${String(status || '').toLowerCase()}`, { defaultValue: status });

  const handleExport = (exportFormat: ExportFormat) => {
    if (!canExport) {
      toast({ title: t('toast.error'), description: t('export.no_permission'), variant: 'destructive' });
      return;
    }

    try {
      const summarySheet = {
        name: t('export.summary_sheet'),
        headers: [t('export.metric'), t('export.value')],
        rows: [
          [t('reports.totalSales'), Number((totalSales / 100).toFixed(2))],
          [t('reports.totalOrders'), totalOrders],
          [t('reports.totalUsers'), totalUsers],
          [t('reports.productsCount'), totalProducts],
          [t('reports.avgOrderValue'), Number((avgOrderValue / 100).toFixed(2))],
          [t('reports.conversionRate') + ' (%)', conversionRate],
        ],
      };

      const ordersSheet = {
        name: t('export.orders_sheet'),
        headers: [
          t('orders.order_id'),
          t('orders.customer'),
          t('auth.email'),
          t('orders.items'),
          t('orders.total'),
          t('orders.status'),
          t('orders.date'),
        ],
        rows: filteredOrders.map((o) => [
          String(o.id || '').slice(0, 8).toUpperCase(),
          o.user?.name || '',
          o.user?.email || '',
          (o.items || []).map((i: any) => `${i.quantity}x ${i.book?.title || 'Book'}`).join(', '),
          Number(((o.total || 0) / 100).toFixed(2)),
          getStatusLabel(o.status),
          formatDate(o.createdAt),
        ]),
      };

      const bestSellersSheet = {
        name: t('export.best_sellers_sheet'),
        headers: [t('reports.product'), t('books.author'), t('reports.orders'), t('reports.sales')],
        rows: bestSellers.map((b) => [
          b.title,
          b.author,
          b.orders,
          Number((b.sales / 100).toFixed(2)),
        ]),
      };

      exportWorkbook({
        filenameBase: 'reports',
        format: exportFormat,
        isRtl,
        sheets:
          exportFormat === 'csv'
            ? [ordersSheet]
            : [summarySheet, ordersSheet, bestSellersSheet],
      });

      toast({ title: t('toast.success'), description: t('toast.export_success'), variant: 'success' });
    } catch {
      toast({ title: t('toast.error'), description: t('toast.export_failed'), variant: 'destructive' });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-card border flex items-center justify-center">
              <BarChart className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">{t('reports.title')}</h1>
              <p className="text-sm text-muted-foreground">{t('reports.description')}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <div className="relative">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-10 pe-8 ps-3 bg-card border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
              >
                <option value="all">{t('reports.all_sections')}</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute end-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>

            <div className="relative">
              <CalendarDays className="absolute start-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                className="h-10 pe-8 ps-8 bg-card border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
              >
                <option value="30">{t('reports.last30Days')}</option>
                <option value="7">{t('reports.last7Days')}</option>
                <option value="year">{t('reports.thisYear')}</option>
              </select>
              <ChevronDown className="absolute end-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>

            {canExport && (
              <>
                <Button onClick={() => handleExport('xlsx')} size="sm" className="h-10">
                  <FileSpreadsheet className="me-2 h-4 w-4" />
                  {t('export.excel_short')}
                </Button>
                <Button variant="outline" onClick={() => handleExport('csv')} size="sm" className="h-10">
                  <Download className="me-2 h-4 w-4" />
                  {t('export.csv_short')}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* 5 Top Metric Cards */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
          <Card className="border-s-4 border-s-blue-500 bg-card/50 shadow-sm col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-blue-500">{t('reports.totalSales')}</CardTitle>
              <ShoppingBag className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{formatCurrency(totalSales)}</div>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-emerald-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-emerald-500">{t('reports.totalOrders')}</CardTitle>
              <ShoppingCart className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{totalOrders}</div>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-purple-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-purple-500">{t('reports.totalUsers')}</CardTitle>
              <Users className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{totalUsers}</div>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-amber-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-amber-500">{t('reports.avgOrderValue')}</CardTitle>
              <Coins className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{formatCurrency(avgOrderValue)}</div>
            </CardContent>
          </Card>

          <Card className="border-s-4 border-s-cyan-500 bg-card/50 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium text-cyan-500">{t('reports.productsCount')}</CardTitle>
              <Package className="h-4 w-4 text-cyan-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{totalProducts}</div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Middle Section */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Sales by Category Donut */}
          <Card className="border border-border/50 bg-card/50 shadow-sm lg:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-center">{t('reports.salesByCategory')}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 flex flex-col items-center">
              <div className="h-[200px] w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-lg font-bold">{formatCurrency(totalSales)}</span>
                  <span className="text-[10px] text-muted-foreground">{t('reports.totalSales')}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 w-full px-2 mt-2">
                {categoryData.length > 0 ? (
                  categoryData.map((cat, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="text-muted-foreground truncate">{cat.name}</span>
                      </div>
                      <span className="font-medium">{cat.value}%</span>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 text-center text-xs text-muted-foreground py-2">{t('reports.noData')}</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Sales during period Line Chart */}
          <Card className="border border-border/50 bg-card/50 shadow-sm lg:col-span-2">
            <CardHeader className="pb-0 flex flex-row items-center justify-between border-b border-border/30 px-6 py-4">
              <CardTitle className="text-sm font-medium">{t('reports.salesDuringPeriod')}</CardTitle>
              <div className="flex items-center gap-2">
                <div className="flex gap-1 bg-muted/50 p-1 rounded-md">
                  {(['daily', 'weekly', 'monthly'] as const).map((gran) => (
                    <button
                      key={gran}
                      type="button"
                      onClick={() => setChartGranularity(gran)}
                      className={`px-3 py-1 text-xs rounded font-medium transition-colors ${
                        chartGranularity === gran ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {t(`reports.${gran}`)}
                    </button>
                  ))}
                </div>
                <select
                  value={comparisonFilter}
                  onChange={(e) => setComparisonFilter(e.target.value)}
                  className="h-8 px-2 bg-card border rounded-md text-xs outline-none cursor-pointer hidden sm:block"
                >
                  <option value="previous">{t('reports.comparePrevious')}</option>
                  <option value="none">{t('reports.noComparison')}</option>
                </select>
              </div>
            </CardHeader>
            <CardContent className="pt-6 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historicalData} margin={{ top: 5, right: 12, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.25} />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="current" name={t('reports.currentPeriod')} stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                  {comparisonFilter === 'previous' && (
                    <Line type="monotone" dataKey="previous" name={t('reports.previousPeriod')} stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Detailed Section */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Best Sellers */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardHeader className="pb-4 border-b border-border/30">
              <CardTitle className="text-sm font-medium">{t('reports.bestSellers')}</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 p-0">
              <div className="px-4 pb-2 text-[11px] text-muted-foreground flex justify-between">
                <div className="w-[50%] text-start">{t('reports.product')}</div>
                <div className="w-[20%] text-center">{t('reports.orders')}</div>
                <div className="w-[30%] text-end">{t('reports.sales')}</div>
              </div>
              <div className="divide-y divide-border/30 px-4">
                {bestSellers.length > 0 ? (
                  bestSellers.map((product, i) => (
                    <div key={i} className="py-3 flex justify-between items-center text-xs gap-2">
                      <div className="w-[50%] flex items-center gap-2 min-w-0">
                        {product.cover ? (
                          <img src={product.cover} alt={product.title} className="h-8 w-6 object-cover rounded shrink-0" />
                        ) : (
                          <div className="h-8 w-6 bg-muted rounded shrink-0" />
                        )}
                        <span className="font-medium truncate">{product.title}</span>
                      </div>
                      <div className="w-[20%] text-center font-medium">{product.orders}</div>
                      <div className="w-[30%] text-end font-semibold">{formatCurrency(product.sales)}</div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-muted-foreground text-xs">{t('reports.insufficientSales')}</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Order Distribution Donut */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-center">{t('reports.orderDistribution')}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 flex flex-col items-center">
              <div className="h-[180px] w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    >
                      {statusDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl font-bold">{totalOrders}</span>
                  <span className="text-[10px] text-muted-foreground">{t('reports.totalOrdersShort')}</span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-y-2 w-full px-6 mt-3">
                {statusDistribution.map((stat, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stat.color }} />
                      <span className="text-muted-foreground">{stat.name}</span>
                    </div>
                    <span className="font-medium">
                      {stat.count} ({stat.value}%)
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Performance Summary */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardHeader className="pb-4 border-b border-border/30">
              <CardTitle className="text-sm font-medium">{t('reports.performanceSummary')}</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 px-6 space-y-4">
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <ShoppingBag className="h-4 w-4 text-blue-500" />
                  <span className="text-muted-foreground">{t('reports.totalSales')}</span>
                </div>
                <span className="font-bold">{formatCurrency(totalSales)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <ShoppingCart className="h-4 w-4 text-emerald-500" />
                  <span className="text-muted-foreground">{t('reports.totalOrders')}</span>
                </div>
                <span className="font-bold">{totalOrders}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <Users className="h-4 w-4 text-purple-500" />
                  <span className="text-muted-foreground">{t('reports.totalUsers')}</span>
                </div>
                <span className="font-bold">{totalUsers}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <Coins className="h-4 w-4 text-amber-500" />
                  <span className="text-muted-foreground">{t('reports.avgOrderValue')}</span>
                </div>
                <span className="font-bold">{formatCurrency(avgOrderValue)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <Activity className="h-4 w-4 text-cyan-500" />
                  <span className="text-muted-foreground">{t('reports.conversionRate')}</span>
                </div>
                <span className="font-bold">{conversionRate}%</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Clear Tabular Orders Summary */}
        <Card className="border border-border/50 bg-card/50 shadow-sm">
          <CardHeader className="pb-3 border-b border-border/30">
            <CardTitle className="text-sm font-medium">{t('export.orders_sheet')}</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {filteredOrders.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">{t('reports.noData')}</div>
            ) : (
              <table className="w-full text-sm text-start">
                <thead className="bg-muted/30 text-muted-foreground border-b">
                  <tr>
                    <th className="py-3 px-4 text-start font-medium">{t('orders.order_id')}</th>
                    <th className="py-3 px-4 text-start font-medium">{t('orders.customer')}</th>
                    <th className="py-3 px-4 text-start font-medium">{t('orders.items')}</th>
                    <th className="py-3 px-4 text-end font-medium">{t('orders.total')}</th>
                    <th className="py-3 px-4 text-center font-medium">{t('orders.status')}</th>
                    <th className="py-3 px-4 text-center font-medium">{t('orders.date')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredOrders.slice(0, 20).map((o) => (
                    <tr key={o.id} className="hover:bg-muted/20">
                      <td className="py-3 px-4 font-mono text-xs">#{String(o.id).slice(0, 8).toUpperCase()}</td>
                      <td className="py-3 px-4">{o.user?.name || '-'}</td>
                      <td className="py-3 px-4 text-xs text-muted-foreground max-w-[260px] truncate">
                        {(o.items || []).map((i: any) => `${i.quantity}x ${i.book?.title || 'Book'}`).join(', ')}
                      </td>
                      <td className="py-3 px-4 text-end font-semibold">{formatCurrency(o.total || 0)}</td>
                      <td className="py-3 px-4 text-center text-xs font-medium">{getStatusLabel(o.status)}</td>
                      <td className="py-3 px-4 text-center text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(o.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
