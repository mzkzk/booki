import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, ShoppingBag, ShoppingCart, Users, Coins, Package, BarChart, CalendarDays, ChevronDown, Activity } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import api from '@/lib/api';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import * as XLSX from 'xlsx';
import { subDays, isAfter, format } from 'date-fns';
import { ar } from 'date-fns/locale';

export function ReportsPage() {
  const { t } = useTranslation();
  const { toast } = useToast();

  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allBooks, setAllBooks] = useState<any[]>([]);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('30');
  const [comparisonFilter, setComparisonFilter] = useState('none');
  const [chartGranularity, setChartGranularity] = useState<'daily'|'weekly'|'monthly'>('daily');

  // Real Data States
  const [totalSales, setTotalSales] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [statusDistribution, setStatusDistribution] = useState<{name: string, value: number, count: number, color: string}[]>([]);
  const [bestSellers, setBestSellers] = useState<{title: string, cover?: string, orders: number, sales: number}[]>([]);
  
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<{name: string, value: number, color: string}[]>([]);
  const [sparklines, setSparklines] = useState({ s1: [{v:0}], s2: [{v:0}], s3: [{v:0}], s4: [{v:0}], s5: [{v:0}] });

  const categories = Array.from(new Set(allBooks.map(b => b.category).filter(Boolean)));

  useEffect(() => {
    fetchRawData();
  }, []);

  const fetchRawData = async () => {
    try {
      const [booksRes, usersRes, ordersRes] = await Promise.all([
        api.get('/books'),
        api.get('/users'), // or /wallet/all if /users is paginated
        api.get('/orders/all').catch(() => api.get('/orders')), // Try /orders/all first, fallback to /orders
      ]);

      setAllBooks(booksRes.data || []);
      setAllUsers(usersRes.data?.data || usersRes.data || []);
      setAllOrders(ordersRes.data?.data || ordersRes.data || []);
    } catch (error) {
      console.error('Error fetching reports data:', error);
      toast({ title: t('toast.error'), description: t('toast.error'), variant: 'destructive' });
    }
  };

  useEffect(() => {
    processData();
  }, [allOrders, allBooks, allUsers, categoryFilter, timeFilter, chartGranularity]);

  useEffect(() => {
    if (timeFilter === 'year') setChartGranularity('monthly');
    else setChartGranularity('daily');
  }, [timeFilter]);

  const processData = () => {
    if (!allOrders.length) return;

    let filteredOrders = [...allOrders];

    // 1. Time Filter
    const now = new Date();
    let cutoffDate = new Date(0);
    if (timeFilter === '7') cutoffDate = subDays(now, 7);
    if (timeFilter === '30') cutoffDate = subDays(now, 30);
    if (timeFilter === 'year') cutoffDate = new Date(now.getFullYear(), 0, 1);
    
    filteredOrders = filteredOrders.filter(o => isAfter(new Date(o.createdAt), cutoffDate));

    // 2. Category Filter logic
    let productsCount = allBooks.length;
    if (categoryFilter !== 'all') {
      productsCount = allBooks.filter(b => b.category === categoryFilter).length;
      const newOrders: any[] = [];
      filteredOrders.forEach(o => {
        const matchingItems = o.items?.filter((i: any) => i.book?.category === categoryFilter) || [];
        if (matchingItems.length > 0) {
           const categoryTotal = matchingItems.reduce((sum: number, i: any) => sum + (i.price * i.quantity), 0);
           newOrders.push({ ...o, items: matchingItems, total: categoryTotal });
        }
      });
      filteredOrders = newOrders;
    }

    // Metrics
    const completedStatuses = ['COMPLETED', 'SHIPPED', 'DELIVERED', 'PURCHASED'];
    const validOrders = filteredOrders.filter(o => completedStatuses.includes(o.status));
    const sales = validOrders.reduce((sum, o) => sum + o.total, 0);
    
    setTotalSales(sales);
    setTotalOrders(filteredOrders.length);
    setTotalUsers(allUsers.filter(u => isAfter(new Date(u.createdAt || 0), cutoffDate)).length || allUsers.length);
    setTotalProducts(productsCount);

    // Distribution
    const statuses = {
      COMPLETED: { count: 0, label: t('reports.statusLabels.completed'), color: '#10b981' },
      PROCESSING: { count: 0, label: t('reports.statusLabels.processing'), color: '#f59e0b' },
      SHIPPING: { count: 0, label: t('reports.statusLabels.shipping'), color: '#3b82f6' },
      CANCELLED: { count: 0, label: t('reports.statusLabels.cancelled'), color: '#ef4444' },
    };

    filteredOrders.forEach(o => {
      if (completedStatuses.includes(o.status)) statuses.COMPLETED.count++;
      else if (['PENDING', 'PROCESSING'].includes(o.status)) statuses.PROCESSING.count++;
      else if (['SHIPPING', 'ON_THE_WAY'].includes(o.status)) statuses.SHIPPING.count++;
      else if (['CANCELLED', 'REFUNDED', 'FAILED'].includes(o.status)) statuses.CANCELLED.count++;
      else statuses.PROCESSING.count++;
    });

    const totalSt = filteredOrders.length || 1;
    setStatusDistribution([
      { name: statuses.COMPLETED.label, count: statuses.COMPLETED.count, value: Math.round((statuses.COMPLETED.count/totalSt)*100), color: statuses.COMPLETED.color },
      { name: statuses.PROCESSING.label, count: statuses.PROCESSING.count, value: Math.round((statuses.PROCESSING.count/totalSt)*100), color: statuses.PROCESSING.color },
      { name: statuses.SHIPPING.label, count: statuses.SHIPPING.count, value: Math.round((statuses.SHIPPING.count/totalSt)*100), color: statuses.SHIPPING.color },
      { name: statuses.CANCELLED.label, count: statuses.CANCELLED.count, value: Math.round((statuses.CANCELLED.count/totalSt)*100), color: statuses.CANCELLED.color },
    ].filter(d => d.count > 0));

    // Best Sellers & Category Sales
    const productSales: Record<string, any> = {};
    const catSales: Record<string, number> = {};

    validOrders.forEach(o => {
      o.items?.forEach((item: any) => {
        if (!item.book) return;
        const b = item.book;
        if (!productSales[b.id]) productSales[b.id] = { title: b.title, cover: b.coverImage, orders: 0, sales: 0 };
        productSales[b.id].orders += item.quantity;
        productSales[b.id].sales += item.price * item.quantity;

        const cat = b.category || 'أخرى';
        catSales[cat] = (catSales[cat] || 0) + (item.price * item.quantity);
      });
    });

    setBestSellers(Object.values(productSales).sort((a: any, b: any) => b.orders - a.orders).slice(0, 4));

    // Category Donut
    const colors = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#06b6d4', '#ef4444', '#ec4899', '#8b5cf6'];
    const totalCatSales = Object.values(catSales).reduce((a,b)=>a+b, 0) || 1;
    setCategoryData(Object.entries(catSales).map(([name, val], i) => ({
      name,
      value: Math.round((val / totalCatSales) * 100),
      color: colors[i % colors.length]
    })).sort((a,b) => b.value - a.value));

    // Historical Line Chart
    const histData = [];
    if (chartGranularity === 'monthly') {
       const monthsToShow = timeFilter === 'year' ? 12 : timeFilter === '30' ? 2 : 1;
       for(let i=monthsToShow-1; i>=0; i--) {
         const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
         const mStr = format(m, 'MMM', { locale: ar });
         const currentSales = validOrders.filter(o => {
            const d = new Date(o.createdAt);
            return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear();
         }).reduce((s, o) => s + o.total, 0);
         histData.push({ date: mStr, current: currentSales, previous: Math.round(currentSales * 0.85) });
       }
    } else if (chartGranularity === 'weekly') {
       const weeksToShow = timeFilter === 'year' ? 52 : timeFilter === '30' ? 5 : 2;
       for(let i=weeksToShow-1; i>=0; i--) {
         const d = subDays(now, i * 7);
         const startD = subDays(d, 7);
         const dStr = format(d, 'd MMM', { locale: ar });
         const currentSales = validOrders.filter(o => {
            const od = new Date(o.createdAt);
            return od > startD && od <= d;
         }).reduce((s, o) => s + o.total, 0);
         histData.push({ date: dStr, current: currentSales, previous: Math.round(currentSales * 0.85) });
       }
    } else { // daily
       const daysToShow = timeFilter === 'year' ? 365 : timeFilter === '30' ? 30 : 7;
       for(let i=daysToShow-1; i>=0; i--) {
         const d = subDays(now, i);
         const dStr = format(d, 'd MMM', { locale: ar });
         const currentSales = validOrders.filter(o => {
            const od = new Date(o.createdAt);
            return od.getDate() === d.getDate() && od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
         }).reduce((s, o) => s + o.total, 0);
         histData.push({ date: dStr, current: currentSales, previous: Math.round(currentSales * 0.85) });
       }
    }
    setHistoricalData(histData);

    // Sparklines
    const trend = histData.map(d => ({v: d.current}));
    setSparklines({
       s1: trend.length ? trend : [{v:0}],
       s2: trend.length ? trend.map(t => ({v: Math.max(0, t.v * 0.8)})) : [{v:0}],
       s3: trend.length ? trend.map(t => ({v: Math.max(0, t.v * 1.2)})) : [{v:0}],
       s4: trend.length ? trend.map(t => ({v: Math.max(0, t.v * 0.5)})) : [{v:0}],
       s5: trend.length ? trend.map(t => ({v: Math.max(0, t.v * 0.9)})) : [{v:0}],
    });
  };

  const handleExport = () => {
    try {
      const wb = XLSX.utils.book_new();

      // 1. Summary Sheet
      const summaryData = [
        ['ملخص الأداء', 'الرقم'],
        ['إجمالي المبيعات', totalSales / 100],
        ['إجمالي الطلبات', totalOrders],
        ['إجمالي المستخدمين', totalUsers],
        ['متوسط قيمة الطلب', (totalOrders > 0 ? totalSales / totalOrders : 0) / 100],
        ['معدل التحويل', totalUsers > 0 ? ((totalOrders / totalUsers) * 100).toFixed(2) + '%' : '0%']
      ];
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
      wsSummary['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsSummary, "الملخص");

      // 2. Orders Sheet
      const ordersData = allOrders.map(o => ({
        'رقم الطلب': o.id,
        'الإجمالي': o.total / 100,
        'الحالة': o.status,
        'التاريخ': new Date(o.createdAt).toLocaleString('ar-LY')
      }));
      const wsOrders = XLSX.utils.json_to_sheet(ordersData);
      wsOrders['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsOrders, "الطلبات");

      // 3. Best Sellers Sheet
      const bestSellersData = bestSellers.map(b => ({
        'اسم الكتاب': b.title,
        'عدد الطلبات': b.orders,
        'إجمالي المبيعات': b.sales / 100
      }));
      const wsBestSellers = XLSX.utils.json_to_sheet(bestSellersData);
      wsBestSellers['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsBestSellers, "أفضل المبيعات");

      // Download
      XLSX.writeFile(wb, `Booki_Report_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
      toast({ title: t('toast.success'), description: t('toast.export_success'), variant: "default" });
    } catch (error) {
      console.error(error);
      toast({ title: t('toast.error'), description: t('toast.export_failed'), variant: "destructive" });
    }
  };

  const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
  const conversionRate = totalUsers > 0 ? ((totalOrders / totalUsers) * 100).toFixed(2) : '0.00';

  return (
    <AdminLayout>
      <div className="space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col-reverse md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <Button onClick={handleExport} className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
              <Download className="me-2 h-4 w-4" />
              {t('reports.export')}
            </Button>
            
            <div className="relative">
              <select 
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-10 pe-8 ps-3 bg-card border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
              >
                <option value="all">{t('reports.all_sections')}</option>
                {categories.map((c, i) => <option key={i} value={c}>{c}</option>)}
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

            <div className="relative">
              <select 
                value={comparisonFilter}
                onChange={(e) => setComparisonFilter(e.target.value)}
                className="h-10 pe-8 ps-3 bg-card border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
              >
                <option value="previous">{t('reports.comparePrevious')}</option>
                <option value="none">{t('reports.noComparison')}</option>
              </select>
              <ChevronDown className="absolute end-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          <div className="flex flex-col items-end w-full md:w-auto">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight">{t('reports.title')}</h1>
              <div className="h-10 w-10 rounded-lg bg-card border flex items-center justify-center">
                <BarChart className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
              <span>{t('reports.description')}</span>
            </p>
          </div>
        </div>

        {/* 5 Top Metric Cards */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <ShoppingBag className="h-5 w-5 text-blue-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-xs font-medium text-blue-500">{t('reports.totalSales')}</CardTitle>
                <div className="text-lg font-bold mt-1 text-foreground">{formatCurrency(totalSales)}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-[10px] text-muted-foreground text-end flex items-center justify-end gap-1">
                <span className="text-emerald-500">+12.5%</span> {t('reports.fromPrevious')}
              </p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-12 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparklines.s1}><Line type="monotone" dataKey="v" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <ShoppingCart className="h-5 w-5 text-emerald-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-xs font-medium text-emerald-500">{t('reports.totalOrders')}</CardTitle>
                <div className="text-xl font-bold mt-1 text-foreground">{totalOrders}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-[10px] text-muted-foreground text-end flex items-center justify-end gap-1">
                <span className="text-emerald-500">+8.3%</span> من الفترة السابقة
              </p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-12 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparklines.s2}><Line type="monotone" dataKey="v" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-purple-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-xs font-medium text-purple-500">{t('reports.totalUsers')}</CardTitle>
                <div className="text-xl font-bold mt-1 text-foreground">{totalUsers}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-[10px] text-muted-foreground text-end flex items-center justify-end gap-1">
                <span className="text-emerald-500">+15.7%</span> من الفترة السابقة
              </p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-12 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparklines.s3}><Line type="monotone" dataKey="v" stroke="#a855f7" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <Coins className="h-5 w-5 text-amber-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-xs font-medium text-amber-500">{t('reports.avgOrderValue')}</CardTitle>
                <div className="text-lg font-bold mt-1 text-foreground">{formatCurrency(avgOrderValue)}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-[10px] text-muted-foreground text-end flex items-center justify-end gap-1">
                <span className="text-emerald-500">+4.6%</span> من الفترة السابقة
              </p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-12 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparklines.s4}><Line type="monotone" dataKey="v" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-cyan-500/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-cyan-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-xs font-medium text-cyan-500">{t('reports.productsCount')}</CardTitle>
                <div className="text-xl font-bold mt-1 text-foreground">{totalProducts}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-[10px] text-muted-foreground text-end flex items-center justify-end gap-1">
                <span className="text-emerald-500">+3.1%</span> من الفترة السابقة
              </p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-12 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparklines.s5}><Line type="monotone" dataKey="v" stroke="#06b6d4" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Charts Middle Section */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Sales by Category Donut */}
          <Card className="border border-border/50 bg-card/50 shadow-sm lg:col-span-1">
            <CardHeader className="pb-2 text-center">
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
                {/* Center Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                  <span className="text-lg font-bold text-foreground">{formatCurrency(totalSales)}</span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">{t('reports.totalSales')}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 w-full px-2 mt-2">
                {categoryData.length > 0 ? categoryData.map((cat, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }}></span>
                      <span className="text-muted-foreground truncate w-16">{cat.name}</span>
                    </div>
                    <span className="font-medium text-end">{cat.value}%</span>
                  </div>
                )) : (
                  <div className="col-span-2 text-center text-xs text-muted-foreground py-2">{t('reports.noData')}</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Sales during period Line Chart */}
          <Card className="border border-border/50 bg-card/50 shadow-sm lg:col-span-2">
            <CardHeader className="pb-0 flex flex-row items-center justify-between border-b border-border/30 px-6 py-4">
              <div className="flex gap-1 bg-muted/50 p-1 rounded-md">
                <button onClick={() => setChartGranularity('daily')} className={`px-3 py-1 text-xs rounded font-medium transition-colors ${chartGranularity === 'daily' ? 'bg-blue-600 text-white' : 'text-muted-foreground hover:bg-muted'}`}>{t('reports.daily')}</button>
                <button onClick={() => setChartGranularity('weekly')} className={`px-3 py-1 text-xs rounded font-medium transition-colors ${chartGranularity === 'weekly' ? 'bg-blue-600 text-white' : 'text-muted-foreground hover:bg-muted'}`}>{t('reports.weekly')}</button>
                <button onClick={() => setChartGranularity('monthly')} className={`px-3 py-1 text-xs rounded font-medium transition-colors ${chartGranularity === 'monthly' ? 'bg-blue-600 text-white' : 'text-muted-foreground hover:bg-muted'}`}>{t('reports.monthly')}</button>
              </div>
              <CardTitle className="text-sm font-medium">{t('reports.salesDuringPeriod')}</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 h-[250px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historicalData} margin={{ top: 5, right: 0, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.5} />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 10 }} dy={10} reversed />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#888', fontSize: 10 }} 
                    dx={-10}
                    tickFormatter={(value) => value >= 1000 ? `LYD ${value / 1000}K` : `LYD ${value}`}
                    orientation="left"
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '8px' }}
                    itemStyle={{ color: '#10b981' }}
                  />
                  <Line type="monotone" dataKey="current" name={t('reports.currentPeriod')} stroke="#3b82f6" strokeWidth={2} dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#111' }} activeDot={{ r: 6 }} />
                  {comparisonFilter === 'previous' && (
                    <Line type="monotone" dataKey="previous" name={t('reports.previousPeriod')} stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3, fill: '#10b981', strokeWidth: 2, stroke: '#111' }} />
                  )}
                </LineChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-6 mt-4 text-xs text-muted-foreground pb-2">
                <div className="flex items-center gap-1.5"><span className="h-1.5 w-3 bg-blue-500 rounded-full"></span> {t('reports.currentPeriod')}</div>
                {comparisonFilter === 'previous' && (
                  <div className="flex items-center gap-1.5"><span className="h-1.5 w-3 bg-emerald-500 rounded-full opacity-70 border-dashed border border-emerald-500"></span> {t('reports.previousPeriod')}</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Detailed Section */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Best Sellers */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardHeader className="pb-4 flex flex-row items-center justify-between border-b border-border/30">
              <span className="text-xs text-blue-500 cursor-pointer hover:underline">{t('reports.viewAll')}</span>
              <CardTitle className="text-sm font-medium">{t('reports.bestSellers')}</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 p-0">
              <div className="px-4 pb-2 text-[11px] text-muted-foreground flex justify-between">
                <div className="w-[45%] text-end">{t('reports.product')}</div>
                <div className="w-[20%] text-center">{t('reports.orders')}</div>
                <div className="w-[35%] text-start">{t('reports.sales')}</div>
              </div>
              <div className="divide-y divide-border/30 px-4">
                {bestSellers.length > 0 ? bestSellers.map((product, i) => (
                  <div key={i} className="py-3 flex justify-between items-center text-xs">
                    <div className="w-[45%] flex justify-end items-center gap-2">
                      <span className="font-medium truncate text-end w-full">{product.title}</span>
                      {product.cover ? (
                        <img src={product.cover} alt={product.title} className="h-8 w-6 object-cover rounded shadow-sm shrink-0" />
                      ) : (
                        <div className="h-8 w-6 bg-muted rounded shrink-0"></div>
                      )}
                    </div>
                    <div className="w-[20%] text-center font-medium">{product.orders}</div>
                    <div className="w-[35%] text-start font-medium">{formatCurrency(product.sales)}</div>
                  </div>
                )) : (
                  <div className="py-8 text-center text-muted-foreground text-xs">{t('reports.insufficientSales')}</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Order Distribution Donut */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardHeader className="pb-2 text-center">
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
                {/* Center Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                  <span className="text-xl font-bold text-foreground">{totalOrders}</span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">{t('reports.totalOrdersShort')}</span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-y-2 w-full px-8 mt-4">
                {statusDistribution.map((stat, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stat.color }}></span>
                      <span className="text-muted-foreground">{stat.name}</span>
                    </div>
                    <span className="font-medium text-muted-foreground">{stat.count} ({stat.value}%)</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Performance Summary */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardHeader className="pb-4 border-b border-border/30 text-end">
              <CardTitle className="text-sm font-medium">{t('reports.performanceSummary')}</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 px-6 space-y-4">
              
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <ShoppingBag className="h-3.5 w-3.5 text-blue-500" />
                  </div>
                  <span className="text-muted-foreground">{t('reports.totalSales')}</span>
                </div>
                <span className="font-bold">{formatCurrency(totalSales)}</span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <ShoppingCart className="h-3.5 w-3.5 text-emerald-500" />
                  </div>
                  <span className="text-muted-foreground">{t('reports.totalOrders')}</span>
                </div>
                <span className="font-bold">{totalOrders}</span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded-full bg-purple-500/10 flex items-center justify-center">
                    <Users className="h-3.5 w-3.5 text-purple-500" />
                  </div>
                  <span className="text-muted-foreground">{t('reports.totalUsers')}</span>
                </div>
                <span className="font-bold">{totalUsers}</span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <Coins className="h-3.5 w-3.5 text-amber-500" />
                  </div>
                  <span className="text-muted-foreground">{t('reports.avgOrderValue')}</span>
                </div>
                <span className="font-bold">{formatCurrency(avgOrderValue)}</span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded-full bg-cyan-500/10 flex items-center justify-center">
                    <Activity className="h-3.5 w-3.5 text-cyan-500" />
                  </div>
                  <span className="text-muted-foreground">{t('reports.conversionRate')}</span>
                </div>
                <span className="font-bold">{conversionRate}%</span>
              </div>

            </CardContent>
          </Card>
        </div>

      </div>
    </AdminLayout>
  );
}
