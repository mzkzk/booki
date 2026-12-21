import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Settings,
  Store,
  Shield,
  Upload,
  Trash2,
  Download,
  Database,
  HardDrive,
  Sun,
  Moon,
  ChevronLeft,
  Loader2,
  Save,
  RotateCcw,
  Languages,
} from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { useSettings } from '@/context/SettingsContext';
import { useThemeLang } from '@/context/ThemeLangContext';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';

type TabId = 'store' | 'security';

const DEFAULT_PRIMARY_COLOR = '#7c3aed';
const THEME_COLORS = [
  { name: 'purple', value: '#7c3aed' },
  { name: 'blue', value: '#3b82f6' },
  { name: 'emerald', value: '#10b981' },
  { name: 'cyan', value: '#06b6d4' },
  { name: 'amber', value: '#f59e0b' },
  { name: 'red', value: '#ef4444' },
];

export function SettingsPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { refreshSettings, applyThemeColor } = useSettings();
  const { theme, setThemeMode, language, changeLanguage } = useThemeLang();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<TabId>('store');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [storeName, setStoreName] = useState('BookStore');
  const [storeEmail, setStoreEmail] = useState('support@bookstore.com');
  const [storePhone, setStorePhone] = useState('+218 91 234 5678');
  const [currency, setCurrency] = useState('LYD');
  const [timezone, setTimezone] = useState('Africa/Tripoli');

  const [storeActive, setStoreActive] = useState(true);
  const [newOrders, setNewOrders] = useState(true);
  const [showProducts, setShowProducts] = useState(true);
  const [reviewOrders, setReviewOrders] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const [themeColor, setThemeColor] = useState(DEFAULT_PRIMARY_COLOR);
  const [hexInput, setHexInput] = useState(DEFAULT_PRIMARY_COLOR);
  const [themeModeState, setThemeModeState] = useState<'dark' | 'light'>(theme);
  const [storeLogo, setStoreLogo] = useState('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);

  useEffect(() => {
    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setThemeModeState(theme);
  }, [theme]);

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
        const loadedColor = data.themeColor || DEFAULT_PRIMARY_COLOR;
        setThemeColor(loadedColor);
        setHexInput(loadedColor);
        const savedLocalTheme = localStorage.getItem('theme');
        if (savedLocalTheme === 'light' || savedLocalTheme === 'dark') {
          setThemeModeState(savedLocalTheme);
        } else {
          setThemeModeState((data.themeMode as 'light' | 'dark') || 'dark');
        }
        setStoreLogo(data.storeLogo || '');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectColor = (color: string) => {
    setThemeColor(color);
    setHexInput(color);
    if (/^#[0-9a-fA-F]{6}$/.test(color)) {
      applyThemeColor(color);
    }
  };

  const handleHexInputChange = (value: string) => {
    const normalized = value.startsWith('#') ? value : `#${value}`;
    setHexInput(normalized);
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setThemeColor(normalized);
      applyThemeColor(normalized);
    }
  };

  const handleThemeSwitch = (mode: 'dark' | 'light') => {
    setThemeModeState(mode);
    setThemeMode(mode);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const validHex = /^#[0-9a-fA-F]{6}$/.test(themeColor) ? themeColor : DEFAULT_PRIMARY_COLOR;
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
        themeColor: validHex,
        themeMode: themeModeState,
        storeLogo,
      });
      applyThemeColor(validHex);
      await refreshSettings();
      toast({ title: t('toast.success'), description: t('toast.settings_saved'), variant: 'success' });
    } catch {
      toast({ title: t('toast.error'), description: t('toast.settings_save_failed'), variant: 'destructive' });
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
      const uploadedUrl = data.url || data.imageUrl;
      if (uploadedUrl) {
        setStoreLogo(uploadedUrl);
        toast({ title: t('toast.success'), description: t('toast.logo_uploaded'), variant: 'success' });
      }
    } catch {
      toast({ title: t('toast.error'), description: t('toast.logo_upload_failed'), variant: 'destructive' });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 8) {
      toast({ title: t('toast.error'), description: t('auth.password_length'), variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: t('toast.error'), description: t('toast.password_mismatch'), variant: 'destructive' });
      return;
    }

    setIsChangingPassword(true);
    try {
      await api.put(`/users/${user?.id}`, { password: newPassword });
      toast({ title: t('toast.success'), description: t('toast.password_changed'), variant: 'success' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      toast({ title: t('toast.error'), description: t('toast.password_change_failed'), variant: 'destructive' });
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
      toast({ title: t('toast.success'), description: t('toast.backup_created'), variant: 'success' });
    } catch {
      toast({ title: t('toast.error'), description: t('toast.backup_failed'), variant: 'destructive' });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleClearCache = async () => {
    setIsClearingCache(true);
    try {
      localStorage.removeItem('settings_cache');
      sessionStorage.clear();

      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      }

      await refreshSettings();
      toast({ title: t('toast.success'), description: t('toast.cache_cleared'), variant: 'success' });
    } catch {
      toast({ title: t('toast.error'), description: t('toast.cache_clear_failed'), variant: 'destructive' });
    } finally {
      setIsClearingCache(false);
    }
  };

  const tabs = [
    { id: 'store' as TabId, label: t('settings.store_tab_label'), desc: t('settings.store_tab_desc'), icon: Store },
    { id: 'security' as TabId, label: t('settings.security_tab_label'), desc: t('settings.security_tab_desc'), icon: Shield },
  ];

  const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
        checked ? 'bg-green-500' : 'bg-slate-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
          checked ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
        }`}
      />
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
        <div className="flex flex-col items-start w-full">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-card border flex items-center justify-center">
              <Settings className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">{t('settings.title')}</h1>
              <p className="text-sm text-muted-foreground">{t('settings.description')}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 p-4 rounded-xl border text-start transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-primary/10 border-primary/40 text-primary'
                    : 'bg-card/50 border-border/50 hover:bg-muted/30 text-muted-foreground'
                }`}
              >
                <div
                  className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-primary/20' : 'bg-muted/50'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-semibold truncate ${isActive ? 'text-primary' : 'text-foreground'}`}>
                    {tab.label}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">{tab.desc}</div>
                </div>
                <ChevronLeft className="h-4 w-4 shrink-0 opacity-50 ltr:rotate-180" />
              </button>
            );
          })}
        </div>

        {activeTab === 'store' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="border border-border/50 bg-card/50 shadow-sm">
              <CardHeader className="pb-4 border-b border-border/30 flex flex-row items-center gap-2">
                <Store className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-sm font-medium m-0">{t('settings.store_info')}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-5">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.store_name')}</Label>
                  <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} className="bg-muted/30" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.phone')}</Label>
                  <Input value={storePhone} onChange={(e) => setStorePhone(e.target.value)} className="bg-muted/30 text-left" dir="ltr" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.email')}</Label>
                  <Input value={storeEmail} onChange={(e) => setStoreEmail(e.target.value)} className="bg-muted/30 text-left" dir="ltr" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.currency')}</Label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full h-10 px-3 bg-muted/30 border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                  >
                    <option value="LYD">LYD - Libyan Dinar</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.timezone')}</Label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full h-10 px-3 bg-muted/30 border rounded-md text-sm outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                  >
                    <option value="Africa/Tripoli">(GMT+02:00) Tripoli, Libya (LYT)</option>
                    <option value="Africa/Cairo">(GMT+02:00) Cairo, Egypt</option>
                    <option value="Asia/Riyadh">(GMT+03:00) Riyadh</option>
                  </select>
                </div>
                <Button className="w-full mt-4" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Save className="me-2 h-4 w-4" />}
                  {t('settings.save_changes')}
                </Button>
              </CardContent>
            </Card>

            <Card className="border border-border/50 bg-card/50 shadow-sm">
              <CardHeader className="pb-4 border-b border-border/30">
                <CardTitle className="text-sm font-medium">{t('settings.general')}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">{t('settings.store_active')}</p>
                    <p className="text-[11px] text-muted-foreground">{t('settings.store_active_desc')}</p>
                  </div>
                  <ToggleSwitch checked={storeActive} onChange={setStoreActive} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">{t('settings.new_orders')}</p>
                    <p className="text-[11px] text-muted-foreground">{t('settings.new_orders_desc')}</p>
                  </div>
                  <ToggleSwitch checked={newOrders} onChange={setNewOrders} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">{t('settings.show_products')}</p>
                    <p className="text-[11px] text-muted-foreground">{t('settings.show_products_desc')}</p>
                  </div>
                  <ToggleSwitch checked={showProducts} onChange={setShowProducts} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">{t('settings.review_orders')}</p>
                    <p className="text-[11px] text-muted-foreground">{t('settings.review_orders_desc')}</p>
                  </div>
                  <ToggleSwitch checked={reviewOrders} onChange={setReviewOrders} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-start">
                    <p className="text-sm font-medium">{t('settings.maintenance')}</p>
                    <p className="text-[11px] text-muted-foreground">{t('settings.maintenance_desc')}</p>
                  </div>
                  <ToggleSwitch checked={maintenanceMode} onChange={setMaintenanceMode} />
                </div>
              </CardContent>
            </Card>

            <Card className="border border-border/50 bg-card/50 shadow-sm">
              <CardHeader className="pb-4 border-b border-border/30">
                <CardTitle className="text-sm font-medium">{t('settings.appearance')}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {/* Logo upload */}
                <div className="flex flex-col items-center gap-3">
                  <div className="h-24 w-48 bg-muted/30 rounded-xl border border-dashed border-border flex items-center justify-center gap-2 overflow-hidden relative">
                    {storeLogo ? (
                      <img src={storeLogo} alt={t('settings.store_logo_alt')} className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-xl font-bold">{storeName || t('common.app_name')}</span>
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
                    <Button variant="outline" size="sm" className="text-xs" disabled={isUploadingLogo}>
                      {isUploadingLogo ? <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" /> : <Upload className="me-2 h-3.5 w-3.5" />}
                      {isUploadingLogo ? t('settings.uploading') : t('settings.change_logo')}
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground">{t('settings.logo_hint')}</p>
                </div>

                {/* Custom Color Picker + Hex + Live Preview + Presets */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground">{t('settings.custom_color')}</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[11px]"
                      onClick={() => handleSelectColor(DEFAULT_PRIMARY_COLOR)}
                    >
                      <RotateCcw className="h-3 w-3 me-1" />
                      {t('settings.reset_color')}
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={t('settings.custom_color')}
                      value={/^#[0-9a-fA-F]{6}$/.test(themeColor) ? themeColor : DEFAULT_PRIMARY_COLOR}
                      onChange={(e) => handleSelectColor(e.target.value)}
                      className="h-10 w-12 rounded-md border border-border bg-transparent cursor-pointer p-0.5 shrink-0"
                    />
                    <Input
                      value={hexInput}
                      onChange={(e) => handleHexInputChange(e.target.value)}
                      placeholder="#7c3aed"
                      maxLength={7}
                      className="font-mono text-sm h-10"
                      dir="ltr"
                    />
                    <div
                      className="h-10 px-3 rounded-md text-white text-xs font-semibold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: themeColor }}
                    >
                      {t('settings.color_preview')}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] text-muted-foreground">{t('settings.quick_colors')}</span>
                    <div className="flex items-center gap-2 flex-wrap">
                      {THEME_COLORS.map((color) => (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => handleSelectColor(color.value)}
                          title={color.value}
                          className={`h-7 w-7 rounded-full transition-all duration-200 border-2 ${
                            themeColor.toLowerCase() === color.value.toLowerCase()
                              ? 'border-foreground scale-110 shadow-md'
                              : 'border-transparent hover:scale-105'
                          }`}
                          style={{ backgroundColor: color.value }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Light / Dark Mode Switcher (syncs immediately with ThemeLangContext + localStorage) */}
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.mode')}</Label>
                  <div className="flex gap-1 bg-muted/50 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => handleThemeSwitch('dark')}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium transition-all ${
                        themeModeState === 'dark' ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Moon className="h-3.5 w-3.5" />
                      {t('common.dark')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleThemeSwitch('light')}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium transition-all ${
                        themeModeState === 'light' ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" />
                      {t('common.light')}
                    </button>
                  </div>
                </div>

                {/* Display Language Switcher (English / العربية) */}
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Languages className="h-3.5 w-3.5" />
                    {t('settings.language')}
                  </Label>
                  <p className="text-[11px] text-muted-foreground">{t('settings.language_desc')}</p>
                  <div className="flex gap-1 bg-muted/50 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => changeLanguage('en')}
                      className={`flex-1 py-2 rounded-md text-xs font-medium transition-all ${
                        language === 'en' ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      English (LTR)
                    </button>
                    <button
                      type="button"
                      onClick={() => changeLanguage('ar')}
                      className={`flex-1 py-2 rounded-md text-xs font-medium transition-all ${
                        language === 'ar' ? 'bg-card shadow text-foreground' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      العربية (RTL)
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
              <CardTitle className="text-lg font-medium">{t('settings.change_password')}</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.current_password')}</Label>
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="bg-muted/30"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.new_password')}</Label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-muted/30"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">{t('settings.confirm_password')}</Label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-muted/30"
                    dir="ltr"
                  />
                </div>
                <div className="pt-4">
                  <Button type="submit" className="w-full" disabled={isChangingPassword}>
                    {isChangingPassword ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Shield className="me-2 h-4 w-4" />}
                    {t('settings.update_password')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardContent className="p-5 flex items-center justify-between">
              <span className="text-sm font-medium">{t('settings.system_version')}</span>
              <div className="text-end">
                <div className="text-2xl font-bold">{t('settings.version_value')}</div>
                <p className="text-[10px] text-muted-foreground mt-1">{t('settings.latest_version')}</p>
              </div>
            </CardContent>
          </Card>

          {user?.role === 'ADMIN' && (
            <Card className="border border-border/50 bg-card/50 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium">{t('settings.backup')}</span>
                  <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center">
                    <Database className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground mb-4">{t('settings.backup_desc')}</p>
                <Button variant="outline" className="w-full text-xs" size="sm" onClick={handleBackup} disabled={isBackingUp}>
                  {isBackingUp ? <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" /> : <Download className="me-2 h-3.5 w-3.5" />}
                  {isBackingUp ? t('settings.downloading') : t('settings.create_backup')}
                </Button>
              </CardContent>
            </Card>
          )}

          <Card className="border border-border/50 bg-card/50 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium">{t('settings.clear_cache')}</span>
                <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center">
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mb-4">{t('settings.clear_cache_desc')}</p>
              <Button
                variant="outline"
                className="w-full text-xs border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400"
                size="sm"
                onClick={handleClearCache}
                disabled={isClearingCache}
              >
                {isClearingCache ? <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" /> : <Trash2 className="me-2 h-3.5 w-3.5" />}
                {isClearingCache ? t('settings.clearing') : t('settings.clear_cache_now')}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
