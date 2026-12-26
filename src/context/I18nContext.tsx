import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { I18nService, type SupportedLanguage } from '../core/services/I18nService';
import { useAuth } from './AuthContext';

interface I18nContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const i18n = I18nService.getInstance();
  const { user } = useAuth();
  const [language, setLanguageState] = useState<SupportedLanguage>(() => i18n.getLanguage());

  // Listen to external service language changes
  useEffect(() => {
    const unsubscribe = i18n.subscribe((newLang) => {
      setLanguageState(newLang);
    });
    return unsubscribe;
  }, [i18n]);

  // System Admin is strictly English. Other roles default to Kinyarwanda on initial setup but Training Admin can toggle.
  useEffect(() => {
    if (user) {
      if (user.role === 'SYSTEM_ADMIN') {
        if (i18n.getLanguage() !== 'en') {
          i18n.setLanguage('en', false);
        }
      }
    }
  }, [user?.role, i18n]);

  const setLanguage = useCallback(
    (newLang: SupportedLanguage) => {
      i18n.setLanguage(newLang, true);
    },
    [i18n]
  );

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      return i18n.t(key, params);
    },
    [i18n, language]
  );

  const contextValue = useMemo<I18nContextType>(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t]
  );

  return (
    <I18nContext.Provider value={contextValue}>
      {children}
    </I18nContext.Provider>
  );
};

export const useTranslation = (): I18nContextType => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }
  return context;
};
