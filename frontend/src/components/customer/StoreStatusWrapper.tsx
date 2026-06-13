import { useTranslation } from 'react-i18next';
import { useSettings } from '@/context/SettingsContext';
import { Store, Wrench, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

interface StoreStatusWrapperProps {
  children: React.ReactNode;
}

export function StoreStatusWrapper({ children }: StoreStatusWrapperProps) {
  const { t } = useTranslation();
  const { settings, isLoading } = useSettings();
  const { user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (user?.role === 'ADMIN') {
    return <>{children}</>;
  }

  if (settings?.maintenanceMode) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="h-24 w-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <Wrench className="h-12 w-12 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('status.maintenance_title')}</h1>
          <p className="text-muted-foreground">
            {t('status.maintenance_desc')}
          </p>
          <Button variant="outline" onClick={() => window.location.reload()} className="mt-4">
            <RefreshCw className="me-2 h-4 w-4" />
            {t('status.refresh')}
          </Button>
        </div>
      </div>
    );
  }

  if (!settings?.storeActive && settings?.storeActive !== undefined) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="h-24 w-24 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
            <Store className="h-12 w-12 text-destructive" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('status.closed_title')}</h1>
          <p className="text-muted-foreground">
            {t('status.closed_desc')}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
