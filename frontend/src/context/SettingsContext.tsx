import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  DEFAULT_STORE_COLOR,
  clearLegacyGlobalAccent,
  readStoredUserAccent,
  resolveActiveAccentColor,
  writeStoredUserAccent,
} from '@/lib/accentColor';

interface SettingsData {
  storeName: string;
  storeEmail: string;
  storePhone: string;
  currency: string;
  timezone: string;
  storeActive: boolean;
  newOrders: boolean;
  showProducts: boolean;
  reviewOrders: boolean;
  maintenanceMode: boolean;
  themeColor: string;
  themeMode: 'light' | 'dark';
  storeLogo?: string;
}

interface SettingsContextType {
  settings: SettingsData | null;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
  applyThemeColor: (hex: string) => void;
  userAccentColor: string | null;
  storeThemeColor: string;
  setUserAccentColor: (hex: string | null) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

// Helper to convert HEX to HSL format suitable for Tailwind variables (e.g., "217 91% 60%")
export function hexToHsl(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  const full = cleaned.length === 3 ? cleaned.split('').map((c) => c + c).join('') : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return '262 83% 58%';
  }

  const r = parseInt(full.substring(0, 2), 16) / 255;
  const g = parseInt(full.substring(2, 4), 16) / 255;
  const b = parseInt(full.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;

  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userAccentColor, setUserAccentColorState] = useState<string | null>(null);

  const applyThemeColor = useCallback((hex: string) => {
    if (!hex) return;
    const root = document.documentElement;
    const hsl = hexToHsl(hex);
    root.style.setProperty('--primary', hsl);
    root.style.setProperty('--ring', hsl);
  }, []);

  const storeThemeColor = settings?.themeColor || DEFAULT_STORE_COLOR;

  const setUserAccentColor = useCallback(
    (hex: string | null) => {
      const saved = writeStoredUserAccent(localStorage, userId, hex);
      setUserAccentColorState(saved);
      applyThemeColor(resolveActiveAccentColor(saved, settings?.themeColor, DEFAULT_STORE_COLOR));
    },
    [userId, settings?.themeColor, applyThemeColor]
  );

  const applyThemeModeFallback = (data: SettingsData) => {
    const root = document.documentElement;
    // Respect the user's explicit localStorage theme choice; only apply server default if none saved
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme !== 'light' && savedTheme !== 'dark') {
      if (data.themeMode === 'dark') {
        root.classList.add('dark');
        root.classList.remove('light');
      } else {
        root.classList.add('light');
        root.classList.remove('dark');
      }
    }
  };

  const fetchSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/settings');
      if (data) {
        const parsedSettings: SettingsData = {
          storeName: data.storeName || 'BookStore',
          storeEmail: data.storeEmail || 'support@bookstore.com',
          storePhone: data.storePhone || '+218 91 234 5678',
          currency: data.currency || 'LYD',
          timezone: data.timezone || 'Africa/Tripoli',
          storeActive: data.storeActive !== 'false',
          newOrders: data.newOrders !== 'false',
          showProducts: data.showProducts !== 'false',
          reviewOrders: data.reviewOrders === 'true',
          maintenanceMode: data.maintenanceMode === 'true',
          themeColor: data.themeColor || DEFAULT_STORE_COLOR,
          themeMode: (data.themeMode as 'light' | 'dark') || 'dark',
          storeLogo: data.storeLogo || '',
        };
        setSettings(parsedSettings);
        applyThemeModeFallback(parsedSettings);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Remove legacy global accent key once so it can never leak across user accounts
  useEffect(() => {
    clearLegacyGlobalAccent(localStorage);
    fetchSettings();
  }, [fetchSettings]);

  // Reload the active user's own accent palette whenever the signed-in user changes
  useEffect(() => {
    if (isAuthLoading) return;
    const savedForUser = readStoredUserAccent(localStorage, userId);
    setUserAccentColorState(savedForUser);
    applyThemeColor(resolveActiveAccentColor(savedForUser, storeThemeColor, DEFAULT_STORE_COLOR));
  }, [userId, isAuthLoading, storeThemeColor, applyThemeColor]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        isLoading,
        refreshSettings: fetchSettings,
        applyThemeColor,
        userAccentColor,
        storeThemeColor,
        setUserAccentColor,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
