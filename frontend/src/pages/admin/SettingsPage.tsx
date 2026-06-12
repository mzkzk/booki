import { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings, Store, Shield, Upload, Trash2, Download, Database, HardDrive, Sun, Moon, ChevronLeft, Loader2, Save } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { useSettings } from '@/context/SettingsContext';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

type TabId = 'store' | 'security';

const THEME_COLORS = [
  { name: 'blue', value: '#3b82f6' },
  { name: 'emerald', value: '#10b981' },
  { name: 'purple', value: '#8b5cf6' },
  { name: 'cyan', value: '#06b6d4' },
  { name: 'amber', value: '#f59e0b' },
  { name: 'red', value: '#ef4444' },
];

export function SettingsPage() {
  const { toast } = useToast();
  const { refreshSettings } = useSettings();
  const [activeTab, setActiveTab] = useState<TabId>('store');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  // Security State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Settings State
  const [storeName, setStoreName] = useState('BookStore');
  const [storeEmail, setStoreEmail] = useState('support@bookstore.com');
  const [storePhone, setStorePhone] = useState('+218 91 234 5678');
  const [currency, setCurrency] = useState('LYD');
  const [timezone, setTimezone] = useState('Africa/Tripoli');

  // Toggle States
  const [storeActive, setStoreActive] = useState(true);
  const [newOrders, setNewOrders] = useState(true);
  const [showProducts, setShowProducts] = useState(true);
  const [reviewOrders, setReviewOrders] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Appearance
  const [themeColor, setThemeColor] = useState('#3b82f6');
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');
  const [storeLogo, setStoreLogo] = useState('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  // Backup & Cache
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      if (data) {
        setStoreName(data.storeName || 'BookStore');
        setStoreEmail(data.storeEmail || 'support@bookstore.com');
        setStorePhone(data.storePhone || '+218 91 234 5678');
        setCurrency(data.currency || 'LYD');
        setTimezone(data.timezone || 'Africa/Tripoli');
        setStoreActive(data.storeActive === 'true' || data.storeActive === undefined);
        setNewOrders(data.newOrders === 'true' || data.newOrders === undefined);
        setShowProducts(data.showProducts === 'true' || data.showProducts === undefined);
        setReviewOrders(data.reviewOrders === 'true');
        setMaintenanceMode(data.maintenanceMode === 'true');
        setThemeColor(data.themeColor || '#3b82f6');
        setThemeMode((data.themeMode as 'light' | 'dark') || 'dark');
        setStoreLogo(data.storeLogo || '');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await api.put('/settings', {
        storeName,
        storeEmail,
        storePhone,
        currency,
        timezone,
        storeActive: String(storeActive),
        newOrders: String(newOrders),
        showProducts: String(showProducts),
        reviewOrders: String(reviewOrders),
        maintenanceMode: String(maintenanceMode),
        themeColor,
        themeMode,
        storeLogo,
      });
      await refreshSettings();
      toast({ title: 'تم الحفظ', description: 'تم حفظ التغييرات بنجاح', variant: 'success' });
    } catch (error) {
      toast({ title: 'خطأ', description: 'فشل في حفظ الإعدادات', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setIsUploadingLogo(true);
    try {
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.imageUrl) {
        setStoreLogo(data.imageUrl);
        toast({ title: 'نجاح', description: 'تم رفع الشعار بنجاح، لا تنس حفظ التغييرات', variant: 'success' });
      }
    } catch (error) {
      toast({ title: 'خطأ', description: 'فشل في رفع الشعار', variant: 'destructive' });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast({ title: 'خطأ', description: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'خطأ', description: 'كلمة المرور الجديدة غير متطابقة', variant: 'destructive' });
      return;
    }
    
    setIsChangingPassword(true);
    try {
      await api.put(`/users/${user?.id}`, { password: newPassword });
      toast({ title: 'نجاح', description: 'تم تغيير كلمة المرور بنجاح', variant: 'success' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast({ title: 'خطأ', description: 'فشل في تغيير كلمة المرور', variant: 'destructive' });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      const response = await api.get('/settings/backup', { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bookstore_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast({ title: 'نجاح', description: 'تم تحميل النسخة الاحتياطية بنجاح', variant: 'success' });
    } catch (error) {
      toast({ title: 'خطأ', description: 'فشل في إنشاء النسخة الاحتياطية', variant: 'destructive' });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleClearCache = async () => {
    setIsClearingCache(true);
    try {
      // Clear browser caches
      localStorage.removeItem('settings_cache');
      sessionStorage.clear();

      // Clear service worker caches if available
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
      }

      // Refresh settings from server
      await refreshSettings();

      toast({ title: 'نجاح', description: 'تم مسح الكاش بنجاح وتحديث البيانات', variant: 'success' });
    } catch (error) {
      toast({ title: 'خطأ', description: 'فشل في مسح الكاش', variant: 'destructive' });
    } finally {
      setIsClearingCache(false);
    }
  };

  const tabs = [
    { id: 'store' as TabId, label: 'إعدادات المتجر', desc: 'معلومات المتجر والتصميم', icon: Store },
    { id: 'security' as TabId, label: 'الأمان', desc: 'إعدادات الأمان وتغيير كلمة المرور', icon: Shield },
  ];

  const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${checked ? 'bg-green-500' : 'bg-slate-700'}`}
    >
      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0'}`} />
    </button>
  );

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* Header Section */}
        <div className="flex flex-col items-end w-full">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight">الإعدادات</h1>
            <div className="h-10 w-10 rounded-lg bg-card border flex items-center justify-center">
              <Settings className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-1">إدارة إعدادات المتجر والتطبيق</p>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 p-4 rounded-xl border text-start transition-all duration-200 cursor-pointer ${isActive ? 'bg-blue-600/10 border-blue-500/40 text-blue-500' : 'bg-card/50 border-border/50 hover:bg-muted/30 text-muted-foreground'}`}
              >
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${isActive ? 'bg-blue-600/20' : 'bg-muted/50'}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-semibold truncate ${isActive ? 'text-blue-500' : 'text-foreground'}`}>{tab.label}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{tab.desc}</div>
                </div>
                <ChevronLeft className="h-4 w-4 shrink-0 opacity-50 rtl:rotate-180" />
              </button>
            );
          })}
        </div>

        {/* Main Content */}
        {activeTab === 'store' && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left Column - Store Info */}
            <Card className="border border-border/50 bg-card/50 shadow-sm">
              <CardHeader className="pb-4 border-b border-border/30 flex flex-row items-center gap-2">
                <Store className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-sm font-medium m-0">معلومات المتجر</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-5">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">اسم المتجر</Label>
                  <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} className="bg-muted/30" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">رقم الهاتف</Label>
                  <Input value={storePhone} onChange={(e) => setStorePhone(e.target.value)} className="bg-muted/30 text-left rtl:text-right" dir="ltr" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">البريد الإلكتروني</Label>
                  <Input value={storeEmail} onChange={(e) => setStoreEmail(e.target.value)} className="bg-muted/30 text-left rtl:text-right" dir="ltr" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">العملة الأساسية</Label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full h-10 px-3 bg-muted/30 border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
                  >
                    <option value="LYD">LYD - الدينار الليبي</option>
                    <option value="USD">USD - الدولار الأمريكي</option>
                    <option value="EUR">EUR - اليورو</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">المنطقة الزمنية</Label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full h-10 px-3 bg-muted/30 border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
                  >
                    <option value="Africa/Tripoli">(GMT+02:00) طرابلس, ليبيا (LYT)</option>
                    <option value="Africa/Cairo">(GMT+02:00) القاهرة, مصر</option>
                    <option value="Asia/Riyadh">(GMT+03:00) الرياض</option>
                  </select>
                </div>
                <Button className="w-full bg-blue-600 hover:bg-blue-700 mt-4" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Save className="me-2 h-4 w-4" />}
                  حفظ التغييرات
                </Button>
              </CardContent>
            </Card>

            {/* Middle Column - General Settings */}
            <Card className="border border-border/50 bg-card/50 shadow-sm">
              <CardHeader className="pb-4 border-b border-border/30">
                <CardTitle className="text-sm font-medium">إعدادات عامة</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">وضع المتجر</p>
                    <p className="text-[11px] text-muted-foreground">تشغيل أو إيقاف المتجر</p>
                  </div>
                  <ToggleSwitch checked={storeActive} onChange={setStoreActive} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">الطلبات الجديدة</p>
                    <p className="text-[11px] text-muted-foreground">استقبال الطلبات الجديدة</p>
                  </div>
                  <ToggleSwitch checked={newOrders} onChange={setNewOrders} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">المنتجات</p>
                    <p className="text-[11px] text-muted-foreground">عرض المنتجات في المتجر</p>
                  </div>
                  <ToggleSwitch checked={showProducts} onChange={setShowProducts} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">مراجعة الطلبات</p>
                    <p className="text-[11px] text-muted-foreground">مراجعة الطلبات قبل تأكيدها</p>
                  </div>
                  <ToggleSwitch checked={reviewOrders} onChange={setReviewOrders} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">صيانة المتجر</p>
                    <p className="text-[11px] text-muted-foreground">وضع المتجر في وضع الصيانة</p>
                  </div>
                  <ToggleSwitch checked={maintenanceMode} onChange={setMaintenanceMode} />
                </div>
              </CardContent>
            </Card>

            {/* Right Column - Appearance */}
            <Card className="border border-border/50 bg-card/50 shadow-sm">
              <CardHeader className="pb-4 border-b border-border/30">
                <CardTitle className="text-sm font-medium">المظهر والشعار</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {/* Logo Preview */}
                <div className="flex flex-col items-center gap-4">
                  <div className="h-24 w-48 bg-muted/30 rounded-xl border border-dashed border-border flex items-center justify-center gap-2 overflow-hidden relative">
                    {storeLogo ? (
                      <img src={storeLogo.startsWith('http') ? storeLogo : `http://localhost:3001${storeLogo}`} alt="Store Logo" className="h-full w-full object-contain" />
                    ) : (
                      <>
                        <span className="text-xl font-bold">BookStore</span>
                        <div className="flex gap-0.5">
                          <div className="h-6 w-2 bg-blue-500 rounded-sm"></div>
                          <div className="h-6 w-2 bg-blue-700 rounded-sm"></div>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                      onChange={handleLogoUpload}
                      disabled={isUploadingLogo}
                    />
                    <Button variant="outline" className="text-xs" disabled={isUploadingLogo}>
                      {isUploadingLogo ? <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" /> : <Upload className="me-2 h-3.5 w-3.5" />}
                      {isUploadingLogo ? 'جاري الرفع...' : 'تغيير الشعار'}
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground">PNG, JPG, SVG الحد الأقصى 2MB</p>
                </div>

                {/* Theme Color */}
                <div className="space-y-3">
                  <Label className="text-xs text-muted-foreground">اللون الرئيسي</Label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {THEME_COLORS.map((color) => (
                      <button
                        key={color.name}
                        onClick={() => setThemeColor(color.value)}
                        className={`h-8 w-8 rounded-full transition-all duration-200 border-2 ${themeColor === color.value ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'}`}
                        style={{ backgroundColor: color.value }}
                      />
                    ))}
                    <button className="h-8 w-8 rounded-full border-2 border-dashed border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:border-foreground transition-colors">
                      <span className="text-lg leading-none">+</span>
                    </button>
                  </div>
                </div>

                {/* Theme Mode */}
                <div className="space-y-3">
                  <Label className="text-xs text-muted-foreground">الوضع</Label>
                  <div className="flex gap-1 bg-muted/50 p-1 rounded-lg">
                    <button
                      onClick={() => setThemeMode('dark')}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium transition-all ${themeMode === 'dark' ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      <Moon className="h-3.5 w-3.5" />
                      داكن
                    </button>
                    <button
                      onClick={() => setThemeMode('light')}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium transition-all ${themeMode === 'light' ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      فاتح
                      <Sun className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'security' && (
          <Card className="border border-border/50 bg-card/50 shadow-sm max-w-2xl mx-auto">
            <CardHeader className="border-b border-border/30">
              <CardTitle className="text-lg font-medium">تغيير كلمة المرور</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">كلمة المرور الحالية</Label>
                  <Input 
                    type="password" 
                    value={currentPassword} 
                    onChange={(e) => setCurrentPassword(e.target.value)} 
                    className="bg-muted/30 text-left rtl:text-right" 
                    dir="ltr" 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">كلمة المرور الجديدة</Label>
                  <Input 
                    type="password" 
                    value={newPassword} 
                    onChange={(e) => setNewPassword(e.target.value)} 
                    className="bg-muted/30 text-left rtl:text-right" 
                    dir="ltr" 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">تأكيد كلمة المرور الجديدة</Label>
                  <Input 
                    type="password" 
                    value={confirmPassword} 
                    onChange={(e) => setConfirmPassword(e.target.value)} 
                    className="bg-muted/30 text-left rtl:text-right" 
                    dir="ltr" 
                  />
                </div>
                <div className="pt-4">
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={isChangingPassword}>
                    {isChangingPassword ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Shield className="me-2 h-4 w-4" />}
                    تحديث كلمة المرور
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Bottom Action Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {/* System Version */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <span className="text-sm font-medium">نسخة النظام</span>
              </div>
              <div className="text-end">
                <div className="text-2xl font-bold">1.0.0</div>
                <p className="text-[10px] text-muted-foreground mt-1">أنت تستخدم أحدث إصدار</p>
              </div>
            </CardContent>
          </Card>

          {/* Backup */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium">نسخ احتياطي</span>
                <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center">
                  <Database className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mb-4">قم بإنشاء نسخة احتياطية من بيانات متجرك</p>
              <Button variant="outline" className="w-full text-xs" size="sm" onClick={handleBackup} disabled={isBackingUp}>
                {isBackingUp ? <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" /> : <Download className="me-2 h-3.5 w-3.5" />}
                {isBackingUp ? 'جاري التحميل...' : 'إنشاء نسخة احتياطية'}
              </Button>
            </CardContent>
          </Card>

          {/* Clear Cache */}
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium">مسح الكاش</span>
                <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center">
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mb-4">قم بمسح الكاش لتحسين أداء المتجر</p>
              <Button variant="outline" className="w-full text-xs border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400" size="sm" onClick={handleClearCache} disabled={isClearingCache}>
                {isClearingCache ? <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" /> : <Trash2 className="me-2 h-3.5 w-3.5" />}
                {isClearingCache ? 'جاري المسح...' : 'مسح الكاش الآن'}
              </Button>
            </CardContent>
          </Card>
        </div>

      </div>
    </AdminLayout>
  );
}
