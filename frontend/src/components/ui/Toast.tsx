import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import type { Toast } from '@/hooks/useToast';
import { cn } from '@/lib/utils';

interface ToastProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

export function ToastItem({ toast, onDismiss }: ToastProps) {
  const icon =
    toast.variant === 'destructive' ? (
      <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
    ) : toast.variant === 'success' ? (
      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
    ) : (
      <Info className="h-5 w-5 shrink-0 text-blue-400" />
    );

  return (
    <div
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border p-4 shadow-2xl backdrop-blur-sm animate-in slide-in-from-bottom-5 fade-in duration-300',
        toast.variant === 'destructive'
          ? 'border-red-500/30 bg-red-950/90 text-red-50'
          : toast.variant === 'success'
          ? 'border-emerald-500/30 bg-emerald-950/90 text-emerald-50'
          : 'border-border bg-background/95 text-foreground'
      )}
    >
      {icon}
      <div className="flex-1 min-w-0">
        {toast.title && <p className="font-semibold text-[15px]">{toast.title}</p>}
        {toast.description && (
          <p className={cn('text-sm opacity-90', toast.title && 'mt-0.5')}>{toast.description}</p>
        )}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="rounded-md p-1 opacity-50 hover:opacity-100 transition-opacity"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
