import { useState, useEffect } from 'react';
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
import { Wallet, Gift, ArrowDownLeft, ArrowUpRight, Loader2, CheckCircle } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import type { Wallet as WalletType, TransactionHistory } from '@/types';
import api from '@/lib/api';

export function WalletPage() {
  const [wallet, setWallet] = useState<WalletType | null>(null);
  const [redeemCode, setRedeemCode] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRedeeming, setIsRedeeming] = useState(false);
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
      toast({ title: 'Error', description: 'Failed to load wallet', variant: 'destructive' });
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
        title: 'Success!',
        description: `Added ${formatCurrency(data.amount)} to your wallet`,
      });
      setRedeemCode('');
      fetchWallet();
      refreshUser();
    } catch (error: any) {
      toast({
        title: 'Redemption Failed',
        description: error.response?.data?.error || 'Failed to redeem code',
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
      <Badge variant="success">Credit</Badge>
    ) : (
      <Badge variant="destructive">Debit</Badge>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">My Wallet</h1>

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
                  Current Balance
                </CardTitle>
                <CardDescription>Your available funds</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-primary">
                  {formatCurrency(wallet?.balance || 0)}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Use your balance to purchase books from the store
                </p>
              </CardContent>
            </Card>

            {/* Redeem Code Card */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gift className="h-5 w-5 text-primary" />
                  Redeem Code
                </CardTitle>
                <CardDescription>Enter a redeem code to add funds to your wallet</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRedeem} className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder="Enter code (e.g., BK-XXXX-XXXX-XXXX)"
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
                        Redeem
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Transaction History */}
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>Transaction History</CardTitle>
                <CardDescription>All your wallet transactions</CardDescription>
              </CardHeader>
              <CardContent>
                {wallet?.transactions && wallet.transactions.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Reason</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead className="text-right">Balance After</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {wallet.transactions.map((tx) => (
                          <TableRow key={tx.id}>
                            <TableCell className="text-sm whitespace-nowrap">
                              {formatDate(tx.createdAt)}
                            </TableCell>
                            <TableCell>{getTransactionBadge(tx.type)}</TableCell>
                            <TableCell className="capitalize text-sm">{tx.reason.toLowerCase().replace('_', ' ')}</TableCell>
                            <TableCell className="text-sm max-w-xs truncate">
                              {tx.description || '-'}
                              {tx.redeemCode && (
                                <span className="text-xs text-muted-foreground ml-1">
                                  ({tx.redeemCode.code})
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              <span className={tx.type === 'CREDIT' ? 'text-green-600' : 'text-red-600'}>
                                {tx.type === 'CREDIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                              </span>
                            </TableCell>
                            <TableCell className="text-right font-medium">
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
                    <p>No transactions yet</p>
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
