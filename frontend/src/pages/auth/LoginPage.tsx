import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BookOpen, Loader2, Eye, EyeOff, Mail, Lock, Globe, Sun, Moon, Zap, Shield, Cloud } from 'lucide-react';
import { handleApiError } from '@/lib/api';
import { useTranslation } from 'react-i18next';
import { useThemeLang } from '@/context/ThemeLangContext';

export function LoginPage() {
  const { t } = useTranslation();
  const { theme, toggleTheme, language, changeLanguage } = useThemeLang();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Left Hero Panel */}
      <div className="hidden lg:flex lg:w-1/2 hero-gradient relative overflow-hidden items-center justify-center p-12">
        <div className="absolute top-6 start-8 z-10 flex items-center gap-3">
          <BookOpen className="h-8 w-8 text-violet-400" />
          <span className="text-xl font-bold text-white">BookStore</span>
        </div>

        <div className="absolute top-6 end-8 z-10">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => changeLanguage(language === 'en' ? 'ar' : 'en')}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              <Globe className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        <div className="relative z-10 max-w-lg text-center">
          <h1 className="text-4xl font-bold text-white leading-tight mb-2">
            {t('auth.hero_title_line1')}
          </h1>
          <h1 className="text-4xl font-bold text-violet-400 leading-tight mb-6">
            {t('auth.hero_title_line2')}
          </h1>
          <p className="text-white/60 text-lg mb-16">
            {t('auth.hero_subtitle')}
          </p>

          <div className="grid grid-cols-3 gap-8 mt-12">
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
                <Zap className="h-6 w-6 text-violet-400" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">{t('auth.feature_speed')}</p>
                <p className="text-white/50 text-xs">{t('auth.feature_speed_desc')}</p>
              </div>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
                <Shield className="h-6 w-6 text-violet-400" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">{t('auth.feature_security')}</p>
                <p className="text-white/50 text-xs">{t('auth.feature_security_desc')}</p>
              </div>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
                <Cloud className="h-6 w-6 text-violet-400" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">{t('auth.feature_uptime')}</p>
                <p className="text-white/50 text-xs">{t('auth.feature_uptime_desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-[#0a0a1a] p-6 sm:p-12 relative">
        <div className="absolute top-6 end-6 z-10 lg:hidden">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => changeLanguage(language === 'en' ? 'ar' : 'en')}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              <Globe className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        <div className="w-full max-w-md">
          <div className="bg-[#111127] border border-white/10 rounded-2xl p-8 shadow-2xl">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <BookOpen className="h-12 w-12 text-violet-500" />
              </div>
              <h2 className="text-2xl font-bold text-white">{t('common.app_name')}</h2>
              <p className="text-white/50 mt-1">{t('auth.login_subtitle')}</p>
            </div>

            {/* Error */}
            {error && (
              <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white/70 text-sm">{t('auth.email')}</Label>
                <div className="relative">
                  <Mail className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" />
                  <Input
                    id="email"
                    type="email"
                    placeholder={t('auth.placeholder_email')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="ps-10 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white/70 text-sm">{t('auth.password')}</Label>
                <div className="relative">
                  <Lock className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('auth.placeholder_password')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="px-10 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 end-0 pe-3 flex items-center text-white/30 hover:text-white/60"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-white/20 bg-white/5 text-violet-500 focus:ring-violet-500/20"
                  />
                  <span className="text-sm text-white/60">{t('auth.remember_me')}</span>
                </label>
                <Link to="/forgot-password" className="text-sm text-violet-400 hover:text-violet-300">
                  {t('auth.forgot_password')}
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold py-6 text-base"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('auth.submit_login')
                )}
              </Button>
            </form>

            {/* Register Link */}
            <p className="mt-6 text-center text-sm text-white/50">
              {t('auth.no_account')}{' '}
              <Link to="/register" className="text-violet-400 hover:text-violet-300 font-medium">
                {t('auth.create_account')}
              </Link>
            </p>
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-white/30 mt-6">
            {t('auth.copyright')}
          </p>
        </div>
      </div>
    </div>
  );
}
