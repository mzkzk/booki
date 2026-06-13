import { useSettings } from '@/context/SettingsContext';
import { Store, Wrench, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

interface StoreStatusWrapperProps {
  children: React.ReactNode;
}

export function StoreStatusWrapper({ children }: StoreStatusWrapperProps) {
  const { settings, isLoading } = useSettings();
  const { user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  // If the user is an admin, they can always bypass the store closure/maintenance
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
          <h1 className="text-3xl font-bold tracking-tight">المتجر تحت الصيانة</h1>
          <p className="text-muted-foreground">
            نحن نقوم ببعض التحديثات الهامة لتحسين تجربتك. سنعود للعمل في أقرب وقت ممكن. شكراً لتفهمكم!
          </p>
          <Button variant="outline" onClick={() => window.location.reload()} className="mt-4">
            تحديث الصفحة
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
          <h1 className="text-3xl font-bold tracking-tight">المتجر مغلق حالياً</h1>
          <p className="text-muted-foreground">
            نعتذر، المتجر لا يستقبل أي زوار في الوقت الحالي. يرجى المحاولة في وقت لاحق.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
