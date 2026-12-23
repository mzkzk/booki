import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BookOpen, Loader2, Mail, ArrowLeft, Globe, Sun, Moon } from 'lucide-react';
import api from '@/lib/api';
import { handleApiError } from '@/lib/api';
import { useTranslation } from 'react-i18next';
import { useThemeLang } from '@/context/ThemeLangContext';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { theme, toggleTheme, language, changeLanguage } = useThemeLang();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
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
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-background p-6 sm:p-12 relative transition-colors">
        <div className="absolute top-6 end-6 z-10 lg:hidden">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => changeLanguage(language === 'en' ? 'ar' : 'en')}
              className="text-muted-foreground hover:text-foreground"
            >
              <Globe className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="text-muted-foreground hover:text-foreground"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        <div className="w-full max-w-md">
          <div className="bg-card border border-border rounded-2xl p-8 shadow-xl transition-colors">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <BookOpen className="h-12 w-12 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">{t('auth.forgot_password_title')}</h2>
              <p className="text-muted-foreground mt-1">{t('auth.forgot_password_subtitle')}</p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {sent ? (
              <div className="text-center space-y-4">
                <div className="rounded-lg bg-primary/10 border border-primary/20 p-4 text-sm text-primary">
                  {t('auth.forgot_password_success')}
                </div>
                <Link to="/reset-password">
                  <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-6">
                    {t('auth.enter_reset_code')}
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="me-2 h-4 w-4" />
                    {t('auth.back_to_login')}
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-foreground/80 text-sm">{t('auth.email')}</Label>
                  <div className="relative">
                    <Mail className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder={t('auth.placeholder_email')}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="ps-10 bg-secondary/40 border-border text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-primary/20"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-6 text-base"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t('common.loading')}
                    </>
                  ) : (
                    t('auth.send_reset_link')
                  )}
                </Button>

                <div className="text-center">
                  <Link to="/login" className="text-sm text-primary hover:opacity-80 inline-flex items-center gap-1">
                    <ArrowLeft className="h-3 w-3" />
                    {t('auth.back_to_login')}
                  </Link>
                </div>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            {t('auth.copyright')}
          </p>
        </div>
      </div>
    </div>
  );
}
