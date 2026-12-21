import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Wallet, Plus, Loader2, Download, Search, Users, Activity, PieChart, User, TrendingUp, ArrowUpCircle, ArrowDownCircle, Clock, FileText, MoreVertical, FileSpreadsheet } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { useThemeLang } from '@/context/ThemeLangContext';
import { exportWorkbook, type ExportFormat } from '@/lib/export';
import api from '@/lib/api';
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';

interface WalletData {
  id: string;
  balance: number;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  _count: { transactions: number };
  lastTransactionAt?: string | null;
}

export function WalletsPage() {
  const { t } = useTranslation();
  const { hasPermission } = useAuth();
  const { language } = useThemeLang();
  const isRtl = language === 'ar';
  const canExport = hasPermission('export_data');
  const [wallets, setWallets] = useState<WalletData[]>([]);
  const [filteredWallets, setFilteredWallets] = useState<WalletData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [rechargeData, setRechargeData] = useState({
    userIdentifier: '',
    amount: '',
    type: 'CREDIT',
    reason: '',
  });
  const { toast } = useToast();

  // Details Dialog
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [detailsWallet, setDetailsWallet] = useState<any>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  useEffect(() => {
    fetchWallets();
  }, []);

  useEffect(() => {
    const filtered = wallets.filter(
      (w) =>
        w.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.user.id.includes(searchQuery)
    );
    setFilteredWallets(filtered);
  }, [searchQuery, wallets]);

  const fetchWallets = async () => {
    try {
      const { data } = await api.get('/wallet/all');
      setWallets(data);
      setFilteredWallets(data);
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_wallets'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      await api.post('/wallet/admin-recharge', {
        userIdentifier: rechargeData.userIdentifier,
        amount: Math.round(parseFloat(rechargeData.amount) * 100),
        type: rechargeData.type,
        reason: rechargeData.reason,
      });
      toast({ title: t('toast.success'), description: t('toast.recharge_success'), variant: 'success' });
      setDialogOpen(false);
      setRechargeData({ userIdentifier: '', amount: '', type: 'CREDIT', reason: '' });
      fetchWallets();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.recharge_failed'),
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const openRechargeDialog = (email?: string) => {
    setRechargeData({ ...rechargeData, userIdentifier: email || '' });
    setDialogOpen(true);
  };

  const openDetailsDialog = async (wallet: WalletData) => {
    setDetailsDialogOpen(true);
    setIsLoadingDetails(true);
    try {
      const { data } = await api.get(`/wallet/user/${wallet.user.id}`);
      setDetailsWallet({ ...data, user: wallet.user });
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_wallet'), variant: 'destructive' });
      setDetailsDialogOpen(false);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const getRoleLabel = (role: string) => {
    if (role === 'ADMIN') return t('users.admin');
    if (role === 'EMPLOYEE') return t('users.employee');
    return t('users.customer');
  };

  const getRoleBadgeClass = (role: string) => {
    if (role === 'ADMIN') return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
    if (role === 'EMPLOYEE') return 'bg-sky-500/10 text-sky-500 border-sky-500/20';
    return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
  };

  const getRoleAvatarClass = (role?: string) => {
    if (role === 'ADMIN') return 'bg-purple-600';
    if (role === 'EMPLOYEE') return 'bg-sky-600';
    return 'bg-blue-600';
  };

  const handleExport = (format: ExportFormat) => {
    if (!canExport) {
      toast({ title: t('toast.error'), description: t('export.no_permission'), variant: 'destructive' });
      return;
    }

    const totalSum = filteredWallets.reduce((acc, w) => acc + (w.balance || 0), 0) / 100;
    const totalTx = filteredWallets.reduce((acc, w) => acc + (w._count?.transactions || 0), 0);

    try {
      exportWorkbook({
        filenameBase: 'wallets',
        format,
        isRtl,
        sheets: [
          {
            name: t('export.wallets_sheet'),
            headers: [
              t('users.name'),
              t('users.email'),
              t('wallets.role'),
              t('wallets.balance'),
              t('wallets.transactions'),
            ],
            rows: filteredWallets.map((w) => [
              w.user.name,
              w.user.email,
              getRoleLabel(w.user.role),
              Number((w.balance / 100).toFixed(2)),
              w._count.transactions,
            ]),
          },
          {
            name: t('export.summary_sheet'),
            headers: [t('export.metric'), t('export.value')],
            rows: [
              [t('wallets.num_wallets'), filteredWallets.length],
              [t('wallets.total_balances'), Number(totalSum.toFixed(2))],
              [t('wallets.total_transactions'), totalTx],
              [t('wallets.avg_balance'), filteredWallets.length > 0 ? Number((totalSum / filteredWallets.length).toFixed(2)) : 0],
            ],
          },
        ],
      });
      toast({ title: t('toast.success'), description: t('toast.export_success'), variant: 'success' });
    } catch {
      toast({ title: t('toast.error'), description: t('toast.export_failed'), variant: 'destructive' });
    }
  };

  // Metrics Calculations (Real Data)
  const totalBalances = wallets.reduce((acc, w) => acc + w.balance, 0);
  const totalWallets = wallets.length;
  const totalTransactions = wallets.reduce((acc, w) => acc + w._count.transactions, 0);
  const avgBalance = totalWallets > 0 ? totalBalances / totalWallets : 0;
  
  let largestWallet: WalletData | null = null;
  if (wallets.length > 0) {
    largestWallet = wallets.reduce((prev, current) => (prev.balance > current.balance) ? prev : current);
  }

  // Sparkline & chart series derived from real PostgreSQL wallet records
  const sortedByBalance = [...wallets].sort((a, b) => a.balance - b.balance);
  const sparkline1 = sortedByBalance.length > 0 ? sortedByBalance.map((w) => ({ v: w.balance / 100 })) : [{ v: 0 }];
  const sparkline2 = sortedByBalance.length > 0 ? sortedByBalance.map((_, idx) => ({ v: idx + 1 })) : [{ v: 0 }];
  const sparkline3 = sortedByBalance.length > 0 ? sortedByBalance.map((w) => ({ v: w._count.transactions })) : [{ v: 0 }];
  const sparkline4 = sortedByBalance.length > 0 ? sortedByBalance.map((_, idx) => ({ v: avgBalance / 100 + idx * 0 })) : [{ v: 0 }];

  const evolutionData = sortedByBalance.map((w) => ({
    date: w.user.name,
    value: Number((w.balance / 100).toFixed(2)),
  }));

  return (
    <AdminLayout>
      <div className="space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col-reverse md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto" onClick={() => openRechargeDialog()}>
              <Plus className="me-2 h-4 w-4" />
              {t('wallets.add_balance')}
            </Button>
            {canExport && (
              <>
                <Button variant="outline" className="flex-1 sm:flex-none hover:bg-muted/50 text-foreground border-dashed" onClick={() => handleExport('xlsx')}>
                  <FileSpreadsheet className="me-2 h-4 w-4" />
                  {t('export.excel_short')}
                </Button>
                <Button variant="outline" className="flex-1 sm:flex-none hover:bg-muted/50 text-foreground border-dashed" onClick={() => handleExport('csv')}>
                  <Download className="me-2 h-4 w-4" />
                  {t('export.csv_short')}
                </Button>
              </>
            )}
          </div>
          <div className="flex flex-col items-end w-full md:w-auto">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight">{t('wallets.title')}</h1>
              <div className="h-10 w-10 rounded-lg bg-card border flex items-center justify-center">
                <Wallet className="h-5 w-5 text-emerald-500" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
              <span>{t('wallets.description')}</span>
            </p>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <Wallet className="h-5 w-5 text-emerald-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-emerald-500">{t('wallets.total_balances')}</CardTitle>
                <div className="text-2xl font-bold mt-1 text-emerald-500">{formatCurrency(totalBalances)}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end flex items-center justify-end gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                <span>{t('wallets.current_balance')}</span>
              </p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkline1}>
                  <Line type="monotone" dataKey="v" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-blue-500">{t('wallets.num_wallets')}</CardTitle>
                <div className="text-2xl font-bold mt-1">{totalWallets}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end flex items-center justify-end gap-1">
                <Users className="h-3 w-3 text-blue-500" />
                <span>{t('wallets.list')}</span>
              </p>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 group-hover:opacity-60 transition-opacity">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkline2}>
                  <Line type="monotone" dataKey="v" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border border-border/50 bg-card/50 shadow-sm relative overflow-hidden group">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 z-10 relative">
              <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                <Activity className="h-5 w-5 text-purple-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-purple-500">{t('wallets.total_transactions')}</CardTitle>
                <div className="text-2xl font-bold mt-1">{totalTransactions}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end flex items-center justify-end gap-1">
                <Activity className="h-3 w-3 text-purple-500" />
                <span>{t('wallets.transactions')}</span>
              </p>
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
                <PieChart className="h-5 w-5 text-amber-500" />
              </div>
              <div className="text-end">
                <CardTitle className="text-sm font-medium text-amber-500">{t('wallets.avg_balance')}</CardTitle>
                <div className="text-2xl font-bold mt-1 text-amber-500">{formatCurrency(avgBalance)}</div>
              </div>
            </CardHeader>
            <CardContent className="pb-4 z-10 relative">
              <p className="text-xs text-muted-foreground text-end flex items-center justify-end gap-1">
                <PieChart className="h-3 w-3 text-amber-500" />
                <span>{t('wallets.avg_balance')}</span>
              </p>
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

        {/* Main Content: Left Column (Charts) & Right Column (List) */}
        <div className="flex flex-col xl:flex-row gap-6">
          
          {/* Left Column - Evolution & Small Cards */}
          <div className="xl:w-[45%] flex flex-col gap-4 order-2 xl:order-1">
            
            {/* Balance Evolution Chart */}
            <Card className="border border-border/50 bg-card/50 shadow-sm flex-1">
              <CardHeader className="pb-2 border-b border-border/30 flex flex-row items-center justify-between">
                <select className="h-8 px-2 bg-muted/50 border rounded text-xs outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer">
                  <option value="7days">{t('wallets.last_7_days')}</option>
                  <option value="30days">{t('wallets.last_30_days')}</option>
                </select>
                <CardTitle className="text-sm font-medium">{t('wallets.balances_evolution')}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 h-[250px] sm:h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={evolutionData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.5} />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 12 }} dy={10} reversed />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#888', fontSize: 12 }} 
                      dx={-10}
                      tickFormatter={(value) => value >= 1000 ? `LYD ${value / 1000}K` : `LYD ${value}`}
                      orientation="left"
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#111', borderColor: '#333', borderRadius: '8px' }}
                      itemStyle={{ color: '#10b981' }}
                    />
                    <Line type="linear" dataKey="value" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#111' }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Small Stat Cards Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border border-border/50 bg-card/50 shadow-sm">
                <CardContent className="p-4 flex flex-col items-center justify-center text-center h-full gap-2 relative">
                  <div className="absolute top-2 right-2 h-8 w-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <User className="h-4 w-4 text-emerald-500" />
                  </div>
                  <p className="text-xs text-muted-foreground w-full text-end mt-4">{t('wallets.largest_wallet')}</p>
                  <div className="text-lg font-bold w-full text-end">{largestWallet ? formatCurrency(largestWallet.balance) : '-'}</div>
                  <p className="text-xs text-muted-foreground w-full text-end">{largestWallet?.user?.name || '-'}</p>
                </CardContent>
              </Card>

              <Card className="border border-border/50 bg-card/50 shadow-sm">
                <CardContent className="p-4 flex flex-col items-center justify-center text-center h-full gap-2 relative">
                  <div className="absolute top-2 right-2 h-8 w-8 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <Plus className="h-4 w-4 text-blue-500" />
                  </div>
                  <p className="text-xs text-muted-foreground w-full text-end mt-4">{t('wallets.balance_added_today')}</p>
                  <div className="text-lg font-bold w-full text-end">{formatCurrency(0)}</div>
                </CardContent>
              </Card>

              <Card className="border border-border/50 bg-card/50 shadow-sm">
                <CardContent className="p-4 flex flex-col items-center justify-center text-center h-full gap-2 relative">
                  <div className="absolute top-2 right-2 h-8 w-8 rounded-full bg-purple-500/10 flex items-center justify-center">
                    <Activity className="h-4 w-4 text-purple-500" />
                  </div>
                  <p className="text-xs text-muted-foreground w-full text-end mt-4">{t('wallets.operations_today')}</p>
                  <div className="text-lg font-bold w-full text-end">0</div>
                </CardContent>
              </Card>
            </div>
            
          </div>

          {/* Right Column - Wallets List */}
          <Card className="xl:w-[55%] border border-border/50 bg-card/50 shadow-sm order-1 xl:order-2 flex flex-col">
            <CardHeader className="pb-4 border-b border-border/30">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="relative flex-1 w-full">
                  <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    placeholder={t('wallets.search_placeholder')}
                    className="pe-10 w-full bg-muted/50 border-0 focus-visible:ring-1 focus-visible:ring-border h-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <CardTitle className="text-lg font-medium whitespace-nowrap">{t('wallets.list')}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-4 flex-1 overflow-y-auto max-h-[600px]">
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : filteredWallets.length === 0 ? (
                <div className="text-center py-12">
                  <Wallet className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-20" />
                  <p className="text-muted-foreground">{t('wallets.no_wallets')}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredWallets.map((wallet) => (
                    <div key={wallet.id} className="border border-border/40 rounded-xl p-4 bg-background/40 hover:bg-muted/20 transition-colors">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="text-end">
                            <h3 className="font-semibold">{wallet.user.name}</h3>
                            <p className="text-xs text-muted-foreground">{wallet.user.email}</p>
                            <div className="flex items-center justify-end gap-2 mt-1">
                              <Badge variant="outline" className={`text-[10px] uppercase ${getRoleBadgeClass(wallet.user.role)}`}>
                                {getRoleLabel(wallet.user.role)}
                              </Badge>
                              <span className="text-[10px] text-muted-foreground">...{wallet.user.id.slice(0, 8)}</span>
                            </div>
                          </div>
                          <div className={`h-12 w-12 rounded-full flex items-center justify-center shrink-0 ${getRoleAvatarClass(wallet.user.role)}`}>
                            <User className="h-6 w-6 text-white" />
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 -mt-2 -me-2 text-muted-foreground hover:text-foreground">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex items-center justify-between border-t border-border/30 pt-4 mt-2">
                        <div className="flex items-center gap-6 text-sm text-muted-foreground">
                          <div className="text-center">
                            <p className="text-foreground font-medium mb-1">
                              {wallet.lastTransactionAt ? formatDate(wallet.lastTransactionAt) : '-'}
                            </p>
                            <span className="text-[11px]">{t('wallets.last_transaction')}</span>
                          </div>
                          <div className="text-center">
                            <p className="text-foreground font-medium mb-1">{wallet._count.transactions}</p>
                            <span className="text-[11px]">{t('wallets.num_transactions')}</span>
                          </div>
                        </div>

                        <div className="text-end">
                          <div className="text-emerald-500 font-bold text-lg">{formatCurrency(wallet.balance)}</div>
                          <div className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse"></span>
                            {t('wallets.current_balance')}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-4 pt-4 border-t border-border/30">
                        <Button 
                          variant="outline" 
                          className="flex-1 bg-transparent border-border/50 text-xs h-9"
                          onClick={() => openDetailsDialog(wallet)}
                        >
                          <FileText className="me-1 h-3.5 w-3.5" />
                          {t('wallets.view_details')}
                        </Button>
                        <Button 
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-xs h-9"
                          onClick={() => openRechargeDialog(wallet.user.email)}
                        >
                          <Plus className="me-1 h-3.5 w-3.5" />
                          {t('wallets.charge_balance')}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

        </div>
      </div>

      {/* Recharge Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('wallets.add_balance')}</DialogTitle>
            <DialogDescription>{t('wallets.add_balance_desc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecharge} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="userIdentifier">{t('wallets.user_email_id')}</Label>
              <Input
                id="userIdentifier"
                placeholder="user@example.com"
                value={rechargeData.userIdentifier}
                onChange={(e) => setRechargeData({ ...rechargeData, userIdentifier: e.target.value })}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="type">{t('wallets.transaction_type')}</Label>
              <Select 
                value={rechargeData.type} 
                onValueChange={(value) => setRechargeData({ ...rechargeData, type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('wallets.select_type')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CREDIT">{t('wallets.credit_add')}</SelectItem>
                  <SelectItem value="DEBIT">{t('wallets.debit_deduct')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">{t('wallets.amount')}</Label>
              <div className="relative">
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={rechargeData.amount}
                  onChange={(e) => setRechargeData({ ...rechargeData, amount: e.target.value })}
                  required
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                  LYD
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">{t('wallets.reason')}</Label>
              <Input
                id="reason"
                placeholder={t('wallets.reason_placeholder')}
                value={rechargeData.reason}
                onChange={(e) => setRechargeData({ ...rechargeData, reason: e.target.value })}
                required
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isProcessing}>
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('common.processing')}
                  </>
                ) : (
                  t('common.confirm')
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Wallet Details Dialog */}
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('wallets.view_details')}</DialogTitle>
          </DialogHeader>
          {isLoadingDetails ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : detailsWallet ? (
            <div className="space-y-5 pt-2">
              {/* User Info */}
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border">
                <div className="flex items-center gap-3">
                  <div className={`h-12 w-12 rounded-full flex items-center justify-center ${getRoleAvatarClass(detailsWallet.user?.role)}`}>
                    <User className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold">{detailsWallet.user?.name}</h4>
                    <p className="text-xs text-muted-foreground">{detailsWallet.user?.email}</p>
                  </div>
                </div>
                <div className="text-end">
                  <p className="text-xs text-muted-foreground mb-0.5">{t('wallets.current_balance')}</p>
                  <p className="font-bold text-xl text-emerald-500">{formatCurrency(detailsWallet.balance)}</p>
                </div>
              </div>

              {/* Transactions */}
              <div>
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  {t('wallet.transaction_history')} ({detailsWallet.transactions?.length || 0})
                </h4>
                {detailsWallet.transactions?.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground text-sm">
                    {t('wallet.no_transactions')}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[350px] overflow-y-auto pe-1">
                    {detailsWallet.transactions?.map((tx: any) => (
                      <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-background/40 hover:bg-muted/20 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                            tx.type === 'CREDIT' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                          }`}>
                            {tx.type === 'CREDIT' ? <ArrowUpCircle className="h-5 w-5" /> : <ArrowDownCircle className="h-5 w-5" />}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
{tx.reason === 'PURCHASE' ? t('wallet.reasons.PURCHASE') :
 tx.reason === 'REDEEM' ? t('wallet.reasons.REDEEM') :
 tx.reason === 'ADMIN_RECHARGE' ? t('wallet.reasons.ADMIN_RECHARGE') :
 tx.reason === 'REFUND' ? t('wallet.reasons.REFUND') :
 tx.reason === 'REVIEW_REVERSAL' ? t('wallet.reasons.REVIEW_REVERSAL') : tx.reason}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {tx.description || (tx.redeemCode?.code ? `كرت: ${tx.redeemCode.code}` : '')}
                            </p>
                          </div>
                        </div>
                        <div className="text-end">
                          <p className={`text-sm font-bold ${tx.type === 'CREDIT' ? 'text-emerald-500' : 'text-red-500'}`}>
                            {tx.type === 'CREDIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {tx.createdAt ? formatDate(tx.createdAt) : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

    </AdminLayout>
  );
}
