import { Moon, Sun, Globe } from "lucide-react";
import { useThemeLang } from "@/context/ThemeLangContext";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

export function ThemeLangToggle() {
  const { theme, toggleTheme, language, changeLanguage } = useThemeLang();
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" title={t('common.language')}>
            <Globe className="h-[1.2rem] w-[1.2rem]" />
            <span className="sr-only">{t('common.toggle_language')}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => changeLanguage('en')} disabled={language === 'en'}>
            English
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => changeLanguage('ar')} disabled={language === 'ar'}>
            العربية
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button variant="ghost" size="icon" onClick={toggleTheme} title={t('common.theme')}>
        {theme === 'light' ? (
          <Moon className="h-[1.2rem] w-[1.2rem] transition-all" />
        ) : (
          <Sun className="h-[1.2rem] w-[1.2rem] transition-all" />
        )}
        <span className="sr-only">{t('common.toggle_theme')}</span>
      </Button>
    </div>
  );
}
