import { useState, useRef, type KeyboardEvent, type ClipboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BookOpen, Loader2, Lock, Eye, EyeOff, CheckCircle, ArrowLeft, Globe, Sun, Moon } from 'lucide-react';
import api from '@/lib/api';
import { handleApiError } from '@/lib/api';
import { useTranslation } from 'react-i18next';
import { useThemeLang } from '@/context/ThemeLangContext';

const CODE_LENGTH = 6;

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { theme, toggleTheme, language, changeLanguage } = useThemeLang();
  const navigate = useNavigate();

  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const code = digits.join('');

  const focusInput = (index: number) => {
    inputRefs.current[index]?.focus();
    inputRefs.current[index]?.select();
  };

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newDigits = [...digits];
    newDigits[index] = value.slice(-1);
    setDigits(newDigits);

    if (value && index < CODE_LENGTH - 1) {
      focusInput(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        setDigits(newDigits);
        focusInput(index - 1);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusInput(index - 1);
    } else if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      e.preventDefault();
      focusInput(index + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (!pasted) return;

    const newDigits = [...digits];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setDigits(newDigits);

    const nextEmpty = newDigits.findIndex((d) => !d);
    focusInput(nextEmpty === -1 ? CODE_LENGTH - 1 : nextEmpty);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (code.length !== CODE_LENGTH) {
      setError(t('auth.code_required'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('auth.passwords_do_not_match'));
      return;
    }

    if (password.length < 8) {
      setError(t('auth.password_length'));
      return;
    }

    setIsLoading(true);

    try {
      await api.post('/auth/reset-password', { code, password });
      setSuccess(true);
      setTimeout(() => navigate('/login', { replace: true }), 3000);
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
          <p className="text-white/60 text-lg">
            {t('auth.hero_subtitle')}
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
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
              <h2 className="text-2xl font-bold text-white">{t('auth.reset_password_title')}</h2>
              <p className="text-white/50 mt-1">{t('auth.reset_password_subtitle')}</p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            {success ? (
              <div className="text-center space-y-4">
                <CheckCircle className="h-12 w-12 text-green-400 mx-auto" />
                <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-4 text-sm text-green-300">
                  {t('auth.reset_password_success')}
                </div>
                <p className="text-white/40 text-sm">{t('auth.redirecting_to_login')}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-white/70 text-sm">{t('auth.reset_code')}</Label>
                  <div className="flex justify-center gap-2 sm:gap-3">
                    {digits.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => { inputRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleChange(i, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(i, e)}
                        onPaste={i === 0 ? handlePaste : undefined}
                        onFocus={(e) => e.target.select()}
                        className="w-11 h-14 sm:w-12 sm:h-16 text-center text-xl font-mono font-bold bg-white/5 border border-white/10 text-white rounded-xl focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 outline-none transition-all"
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-white/70 text-sm">{t('auth.new_password')}</Label>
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

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-white/70 text-sm">{t('auth.confirmPassword')}</Label>
                  <div className="relative">
                    <Lock className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" />
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder={t('auth.placeholder_password')}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="px-10 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-violet-500 focus:ring-violet-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 end-0 pe-3 flex items-center text-white/30 hover:text-white/60"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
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
                    t('auth.reset_password')
                  )}
                </Button>

                <div className="text-center">
                  <Link to="/forgot-password" className="text-sm text-violet-400 hover:text-violet-300 inline-flex items-center gap-1">
                    <ArrowLeft className="h-3 w-3" />
                    {t('auth.request_new_code')}
                  </Link>
                </div>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-white/30 mt-6">
            {t('auth.copyright')}
          </p>
        </div>
      </div>
    </div>
  );
}
