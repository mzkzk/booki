import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navbar } from '@/components/customer/Navbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Wallet, Gift, ArrowDownLeft, ArrowUpRight, Loader2, CheckCircle, CalendarIcon } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import type { Wallet as WalletType, TransactionHistory } from '@/types';
import api from '@/lib/api';

export function WalletPage() {
  const { t, i18n } = useTranslation();
  const [wallet, setWallet] = useState<WalletType | null>(null);
  const [redeemCode, setRedeemCode] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [fromDate, setFromDate] = useState<Date>();
  const [toDate, setToDate] = useState<Date>();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchWallet();
  }, []);

  const fetchWallet = async () => {
    try {
      const { data } = await api.get('/wallet/me');
      setWallet(data);
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_wallet'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!redeemCode.trim()) return;

    setIsRedeeming(true);
    try {
      const { data } = await api.post('/redeem/redeem', { code: redeemCode.trim() });
      toast({
        title: t('toast.success'),
        description: t('toast.wallet_updated'),
        variant: 'success',
      });
      setRedeemCode('');
      fetchWallet();
      refreshUser();
    } catch (error: any) {
      toast({
        title: t('toast.error'),
        description: error.response?.data?.error || t('toast.failed_load_wallet'),
        variant: 'destructive',
      });
    } finally {
      setIsRedeeming(false);
    }
  };

  const getTransactionIcon = (type: string) => {
    return type === 'CREDIT' ? (
      <ArrowDownLeft className="h-4 w-4 text-green-500" />
    ) : (
      <ArrowUpRight className="h-4 w-4 text-red-500" />
    );
  };

  const getTransactionBadge = (type: string) => {
    return type === 'CREDIT' ? (
      <Badge variant="success">{t('wallet.credit')}</Badge>
    ) : (
      <Badge variant="destructive">{t('wallet.debit')}</Badge>
    );
  };

  const filteredTransactions = wallet?.transactions.filter((tx) => {
    if (fromDate && new Date(tx.createdAt) < fromDate) return false;
    if (toDate) {
      const endOfToDate = new Date(toDate);
      endOfToDate.setHours(23, 59, 59, 999);
      if (new Date(tx.createdAt) > endOfToDate) return false;
    }
    return true;
  }) || [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight mb-6">{t('wallet.title')}</h1>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Balance Card */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-primary" />
                  {t('wallet.current_balance')}
                </CardTitle>
                <CardDescription>{t('wallet.available_funds')}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-primary">
                  {formatCurrency(wallet?.balance || 0)}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  {t('wallet.balance_description')}
                </p>
              </CardContent>
            </Card>

            {/* Redeem Code Card */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gift className="h-5 w-5 text-primary" />
                  {t('wallet.redeem_code')}
                </CardTitle>
                <CardDescription>{t('wallet.redeem_description')}</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRedeem} className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder={t('wallet.enter_code')}
                      value={redeemCode}
                      onChange={(e) => setRedeemCode(e.target.value)}
                      className="uppercase"
                    />
                  </div>
                  <Button type="submit" disabled={isRedeeming || !redeemCode.trim()}>
                    {isRedeeming ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        {t('wallet.redeem')}
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Transaction History */}
            <Card className="lg:col-span-3">
              <CardHeader>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <CardTitle>{t('wallet.transaction_history')}</CardTitle>
                    <CardDescription>{t('wallet.history_description')}</CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Label className="text-muted-foreground whitespace-nowrap">{t('wallet.from_date')}</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant={"outline"}
                            className={`w-[140px] justify-start text-left font-normal ${!fromDate ? "text-muted-foreground" : ""}`}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {fromDate ? format(fromDate, "P", { locale: i18n.language === 'ar' ? ar : undefined }) : <span>{t('wallet.from_date')}</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={fromDate}
                            onSelect={setFromDate}
                            initialFocus
                            locale={i18n.language === 'ar' ? ar : undefined}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label className="text-muted-foreground whitespace-nowrap">{t('wallet.to_date')}</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant={"outline"}
                            className={`w-[140px] justify-start text-left font-normal ${!toDate ? "text-muted-foreground" : ""}`}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {toDate ? format(toDate, "P", { locale: i18n.language === 'ar' ? ar : undefined }) : <span>{t('wallet.to_date')}</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={toDate}
                            onSelect={setToDate}
                            initialFocus
                            locale={i18n.language === 'ar' ? ar : undefined}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    {(fromDate || toDate) && (
                      <Button variant="ghost" size="sm" onClick={() => { setFromDate(undefined); setToDate(undefined); }}>
                        {t('wallet.clear_filters')}
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {filteredTransactions.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('wallet.date')}</TableHead>
                          <TableHead>{t('wallet.type')}</TableHead>
                          <TableHead>{t('wallet.reason')}</TableHead>
                          <TableHead>{t('wallet.description_col')}</TableHead>
                          <TableHead>{t('wallet.amount')}</TableHead>
                          <TableHead>{t('wallet.balance_after')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredTransactions.map((tx) => (
                          <TableRow key={tx.id}>
                            <TableCell className="text-sm whitespace-nowrap">
                              {formatDate(tx.createdAt)}
                            </TableCell>
                            <TableCell>
                              <Badge variant={tx.type === 'CREDIT' ? 'success' : 'destructive'}>
                                {t(`wallet.${tx.type.toLowerCase()}`)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm font-medium">
                              {t(`wallet.reasons.${tx.reason}`, { defaultValue: tx.reason.toLowerCase().replace('_', ' ') })}
                            </TableCell>
                            <TableCell className="text-sm max-w-xs truncate">
                              <span dir="auto">{tx.description || '-'}</span>
                              {tx.redeemCode && (
                                <span className="text-xs text-muted-foreground ml-1" dir="ltr">
                                  ({tx.redeemCode.code})
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="font-bold">
                              <span className={tx.type === 'CREDIT' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                                {tx.type === 'CREDIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                              </span>
                            </TableCell>
                            <TableCell className="font-bold text-muted-foreground">
                              {formatCurrency(tx.balanceAfter)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Wallet className="h-12 w-12 mx-auto mb-2 opacity-20" />
                    <p>{t('wallet.no_transactions')}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
