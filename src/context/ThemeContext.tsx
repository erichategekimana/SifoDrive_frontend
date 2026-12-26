import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { LocalStorageService } from '../core/storage/LocalStorageService';

type Theme = 'dark' | 'light';

const PUBLIC_THEME_KEY = 'sifo_public_theme';
const ADMIN_THEME_KEY = 'sifo_admin_theme';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const storage = LocalStorageService.getInstance();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const [publicTheme, setPublicTheme] = useState<Theme>(() => {
    return storage.getItem<Theme>(PUBLIC_THEME_KEY) || 'light';
  });

  const [adminTheme, setAdminTheme] = useState<Theme>(() => {
    return storage.getItem<Theme>(ADMIN_THEME_KEY) || 'dark';
  });

  const theme: Theme = isAdminRoute ? adminTheme : publicTheme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    storage.setItem(PUBLIC_THEME_KEY, publicTheme);
  }, [publicTheme, storage]);

  useEffect(() => {
    storage.setItem(ADMIN_THEME_KEY, adminTheme);
  }, [adminTheme, storage]);

  const toggleTheme = useCallback(() => {
    if (isAdminRoute) {
      setAdminTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
    } else {
      setPublicTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
    }
  }, [isAdminRoute]);

  const setTheme = useCallback((newTheme: Theme) => {
    if (isAdminRoute) {
      setAdminTheme(newTheme);
    } else {
      setPublicTheme(newTheme);
    }
  }, [isAdminRoute]);

  const contextValue = useMemo<ThemeContextType>(
    () => ({ theme, toggleTheme, setTheme }),
    [theme, toggleTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
