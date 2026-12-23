import { Moon, Sun, Globe, Palette, RotateCcw, Check } from "lucide-react";
import { useThemeLang } from "@/context/ThemeLangContext";
import { useSettings } from "@/context/SettingsContext";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

const ACCENT_PRESETS = [
  "#7c3aed", // Violet
  "#2563eb", // Blue
  "#059669", // Emerald
  "#e11d48", // Rose
  "#d97706", // Amber
  "#475569", // Slate
];

interface ThemeLangToggleProps {
  showColorPicker?: boolean;
  buttonClassName?: string;
}

export function ThemeLangToggle({ showColorPicker = true, buttonClassName }: ThemeLangToggleProps = {}) {
  const { theme, toggleTheme, language, changeLanguage } = useThemeLang();
  const { userAccentColor, storeThemeColor, setUserAccentColor } = useSettings();
  const { t } = useTranslation();

  const activeColor = userAccentColor || storeThemeColor;

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className={buttonClassName} title={t('common.language')}>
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

      {showColorPicker && (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className={`relative ${buttonClassName || ''}`} title={t('common.accent_color')}>
            <Palette className="h-[1.2rem] w-[1.2rem]" />
            <span
              className="absolute bottom-1.5 end-1.5 h-2 w-2 rounded-full ring-2 ring-background"
              style={{ backgroundColor: activeColor }}
            />
            <span className="sr-only">{t('common.accent_color')}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-60 p-3 space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-medium leading-none">{t('common.accent_color')}</p>
            <p className="text-xs text-muted-foreground">{t('common.custom_accent_desc')}</p>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {ACCENT_PRESETS.map((hex) => {
              const isActive = activeColor.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setUserAccentColor(hex)}
                  className={`h-7 w-7 rounded-full flex items-center justify-center border transition-transform hover:scale-110 ${
                    isActive ? 'ring-2 ring-offset-2 ring-ring border-transparent' : 'border-border'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={hex}
                >
                  {isActive && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium">
              <input
                type="color"
                value={activeColor}
                onChange={(e) => setUserAccentColor(e.target.value)}
                className="h-7 w-8 rounded border border-border bg-transparent cursor-pointer p-0.5"
              />
              <span className="font-mono uppercase text-muted-foreground">{activeColor}</span>
            </label>

            {userAccentColor && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs gap-1"
                onClick={() => setUserAccentColor(null)}
              >
                <RotateCcw className="h-3 w-3" />
                {t('common.reset_default')}
              </Button>
            )}
          </div>
        </PopoverContent>
      </Popover>
      )}

      <Button variant="ghost" size="icon" className={buttonClassName} onClick={toggleTheme} title={t('common.theme')}>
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
