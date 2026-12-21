import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { ExportFormat } from '@/lib/export';

interface ExportButtonProps {
  onExport: (format: ExportFormat) => void;
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
  label?: string;
}

export function ExportButton({
  onExport,
  variant = 'outline',
  size = 'sm',
  className,
  label,
}: ExportButtonProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('xlsx');

  const handleConfirm = () => {
    setOpen(false);
    onExport(format);
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        <Download className="me-2 h-4 w-4" />
        {label || t('common.export')}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('export.dialog_title')}</DialogTitle>
            <DialogDescription>{t('export.dialog_desc')}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
            <button
              type="button"
              onClick={() => setFormat('xlsx')}
              className={cn(
                'flex flex-col items-start gap-2 rounded-lg border p-4 text-start transition-colors',
                format === 'xlsx'
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-border hover:bg-muted/50'
              )}
            >
              <div className="h-9 w-9 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-sm">Excel (.xlsx)</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t('export.excel_desc')}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFormat('csv')}
              className={cn(
                'flex flex-col items-start gap-2 rounded-lg border p-4 text-start transition-colors',
                format === 'csv'
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-border hover:bg-muted/50'
              )}
            >
              <div className="h-9 w-9 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-sm">CSV (.csv)</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t('export.csv_desc')}
                </p>
              </div>
            </button>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleConfirm}>
              <Download className="me-2 h-4 w-4" />
              {t('export.download')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
