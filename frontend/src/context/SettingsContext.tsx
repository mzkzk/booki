import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '@/lib/api';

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
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

// Helper to convert HEX to HSL format suitable for Tailwind variables (e.g., "217 91% 60%")
function hexToHsl(hex: string): string {
  // Remove #
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;
  
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSettings = async () => {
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
          themeColor: data.themeColor || '#3b82f6',
          themeMode: (data.themeMode as 'light' | 'dark') || 'dark',
          storeLogo: data.storeLogo || '',
        };
        setSettings(parsedSettings);
        applySettingsToDom(parsedSettings);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applySettingsToDom = (data: SettingsData) => {
    const root = document.documentElement;
    
    // Apply Theme Mode (Dark/Light)
    if (data.themeMode === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }

    // Apply Theme Color (Primary)
    if (data.themeColor) {
      const hsl = hexToHsl(data.themeColor);
      root.style.setProperty('--primary', hsl);
      // We also update ring color to match primary
      root.style.setProperty('--ring', hsl);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, isLoading, refreshSettings: fetchSettings }}>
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
