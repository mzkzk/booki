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
import { Gift, Plus, Copy, Check, Loader2 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useToast } from '@/hooks/useToast';
import type { RedeemCode } from '@/types';
import api from '@/lib/api';

export function CodesPage() {
  const { t } = useTranslation();
  const [codes, setCodes] = useState<RedeemCode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [count, setCount] = useState(1);
  const [amount, setAmount] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchCodes();
  }, []);

  const fetchCodes = async () => {
    try {
      const { data } = await api.get('/redeem/codes');
      setCodes(data);
    } catch (error) {
      toast({ title: t('toast.error'), description: t('toast.failed_load_codes'), variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl md:text-[42px] font-extrabold tracking-tight mb-2">{t('codes.title')}</h1>
            <p className="text-muted-foreground">{t('codes.description')}</p>
          </div>
          <Button onClick={() => { setDialogOpen(true); setGeneratedCodes([]); }}>
            <Plus className="mr-2 h-4 w-4" />
            {t('codes.generate')}
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : codes.length === 0 ? (
              <div className="text-center py-12">
                <Gift className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-20" />
                <p className="text-muted-foreground">{t('codes.no_codes')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('codes.code')}</TableHead>
                      <TableHead className="text-end">{t('codes.value')}</TableHead>
                      <TableHead>{t('codes.status')}</TableHead>
                      <TableHead>{t('codes.used_by')}</TableHead>
                      <TableHead>{t('codes.used_at')}</TableHead>
                      <TableHead>{t('codes.created_at')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {codes.map((code) => (
                      <TableRow key={code.id}>
                        <TableCell className="font-mono text-sm font-medium whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span>{code.code}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => copyToClipboard(code.code)}
                            >
                              {copiedCode === code.code ? (
                                <Check className="h-4 w-4 text-green-500" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="text-end">
                          {formatCurrency(code.amount)}
                        </TableCell>
                        <TableCell>
                          {code.isUsed ? (
                            <Badge variant="secondary">{t('codes.used')}</Badge>
                          ) : code.expiresAt && new Date(code.expiresAt) < new Date() ? (
                            <Badge variant="destructive">{t('codes.expired')}</Badge>
                          ) : (
                            <Badge variant="success">{t('codes.active')}</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {code.transactions?.[0]?.wallet?.user?.name || '-'}
                        </TableCell>
                        <TableCell className="text-sm whitespace-nowrap">
                          {code.usedAt ? formatDate(code.usedAt) : '-'}
                        </TableCell>
                        <TableCell className="text-sm whitespace-nowrap">
                          {formatDate(code.createdAt)}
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
    </AdminLayout>
  );
}
