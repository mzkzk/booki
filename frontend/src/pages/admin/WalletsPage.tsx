import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Wallet, Plus, Minus, Loader2, Search } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import api from '@/lib/api';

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
}

export function WalletsPage() {
  const { t } = useTranslation();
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
      toast({ title: 'Error', description: 'Failed to load wallets', variant: 'destructive' });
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
      toast({
        title: 'Success',
        description: `${rechargeData.type === 'CREDIT' ? 'Credited' : 'Debited'} ${formatCurrency(Math.round(parseFloat(rechargeData.amount) * 100))} successfully`,
      });
      setDialogOpen(false);
      setRechargeData({ userIdentifier: '', amount: '', type: 'CREDIT', reason: '' });
      fetchWallets();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to process recharge',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight mb-2">{t('wallets.title')}</h1>
            <p className="text-muted-foreground">{t('wallets.description')}</p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            {t('wallets.add_funds')}
          </Button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('wallets.search_placeholder')}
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
            ) : filteredWallets.length === 0 ? (
              <div className="text-center py-12">
                <Wallet className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-20" />
                <p className="text-muted-foreground">{t('wallets.no_wallets')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('wallets.user')}</TableHead>
                      <TableHead>{t('wallets.role')}</TableHead>
                      <TableHead className="text-right">{t('wallets.balance')}</TableHead>
                      <TableHead className="text-right">{t('wallets.transactions')}</TableHead>
                      <TableHead className="text-right">{t('wallets.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredWallets.map((wallet) => (
                      <TableRow key={wallet.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{wallet.user.name}</p>
                            <p className="text-xs text-muted-foreground">{wallet.user.email}</p>
                            <p className="text-xs text-muted-foreground font-mono">{wallet.user.id.slice(0, 8)}...</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={wallet.user.role === 'ADMIN' ? 'default' : 'secondary'}>
                            {wallet.user.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-bold text-lg">
                          {formatCurrency(wallet.balance)}
                        </TableCell>
                        <TableCell className="text-right">
                          {wallet._count.transactions}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setRechargeData({ ...rechargeData, userIdentifier: wallet.user.email });
                              setDialogOpen(true);
                            }}
                          >
                            <Plus className="mr-1 h-3 w-3" />
                            {t('wallets.recharge')}
                          </Button>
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

      {/* Recharge Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('wallets.recharge_title')}</DialogTitle>
            <DialogDescription>{t('wallets.recharge_desc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecharge}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="userIdentifier">{t('wallets.user_id_or_email')}</Label>
                <Input
                  id="userIdentifier"
                  placeholder={t('wallets.recharge_user_id')}
                  value={rechargeData.userIdentifier}
                  onChange={(e) => setRechargeData({ ...rechargeData, userIdentifier: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">{t('wallets.transaction_type')}</Label>
                  <Select
                    value={rechargeData.type}
                    onValueChange={(value) => setRechargeData({ ...rechargeData, type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CREDIT">
                        <span className="flex items-center gap-2">
                          <Plus className="h-3 w-3 text-green-500" />
                          {t('wallets.credit')}
                        </span>
                      </SelectItem>
                      <SelectItem value="DEBIT">
                        <span className="flex items-center gap-2">
                          <Minus className="h-3 w-3 text-red-500" />
                          {t('wallets.debit')}
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">{t('wallets.amount')}</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={rechargeData.amount}
                    onChange={(e) => setRechargeData({ ...rechargeData, amount: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">{t('wallets.reason')}</Label>
                <Input
                  id="reason"
                  placeholder={t('wallets.recharge_reason')}
                  value={rechargeData.reason}
                  onChange={(e) => setRechargeData({ ...rechargeData, reason: e.target.value })}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isProcessing}>
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('wallets.processing')}
                  </>
                ) : (
                  t('wallets.process')
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
