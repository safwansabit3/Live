'use client';

import { FluentProvider } from '@fluentui/react-components';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AppUser } from '@/lib/contracts/types';
import { api } from '@/lib/api';
import { darkTheme, lightTheme } from '@/lib/theme';

interface AppContextValue {
  user: AppUser | null;
  setUser: (user: AppUser | null) => void;
  themeMode: 'light' | 'dark' | 'system';
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within Providers.');
  return context;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'system'>('system');
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem('app-theme');
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemTheme = () => setSystemDark(media.matches);
    updateSystemTheme();
    const nextMode = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    setThemeMode(nextMode);
    media.addEventListener('change', updateSystemTheme);
    let active = true;
    api.getCurrentUser().then((currentUser) => { if (active) setUser(currentUser); }).catch(() => { if (active) setUser(null); });
    return () => { active = false; media.removeEventListener('change', updateSystemTheme); };
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode((current) => {
      const next = current === 'light' ? 'dark' : current === 'dark' ? 'system' : 'light';
      window.localStorage.setItem('app-theme', next);
      return next;
    });
  }, []);
  const effectiveTheme = themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;
  const value = useMemo(() => ({ user, setUser, themeMode, toggleTheme }), [user, themeMode, toggleTheme]);

  return (
    <AppContext.Provider value={value}>
      <FluentProvider theme={effectiveTheme === 'dark' ? darkTheme : lightTheme} className="app-provider" data-theme={effectiveTheme}>
        {children}
      </FluentProvider>
    </AppContext.Provider>
  );
}
