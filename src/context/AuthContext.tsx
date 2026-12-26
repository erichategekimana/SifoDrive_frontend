import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { User } from '../core/models/User';
import { AuthService } from '../core/services/AuthService';
import { ResponseCache } from '../core/api/ResponseCache';
import { Logger } from '../core/utils/Logger';

const logger = new Logger('AuthContext');

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (phoneNumber: string, password: string) => Promise<User>;
  requestOtp: (phoneNumber: string, purpose?: 'LOGIN' | 'REGISTRATION' | 'PASSWORD_RESET') => Promise<void>;
  verifyOtp: (phoneNumber: string, otpCode: string, purpose?: 'LOGIN' | 'REGISTRATION') => Promise<User>;
  registerGuest: (payload: {
    first_name: string;
    last_name: string;
    phone_number: string;
    password?: string;
    terms_of_service_accepted: boolean;
  }) => Promise<{ phone_number: string }>;
  registerStudent: (payload: {
    first_name: string;
    last_name: string;
    phone_number: string;
    email?: string;
    password?: string;
    terms_of_service_accepted: boolean;
    privacy_policy_accepted: boolean;
    national_id?: string;
  }) => Promise<{ phone_number: string }>;
  updateProfile: (payload: Partial<import('../core/models/User').UserDTO> | FormData) => Promise<User>;
  acceptConsent: (type: 'terms' | 'privacy') => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  needsLegalConsent: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const authService = AuthService.getInstance();
  const [user, setUser] = useState<User | null>(() => authService.getStoredUser());
  // Non-blocking boot: when a stored user exists, render immediately and refresh /auth/me/ in background.
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshUser = useCallback(async () => {
    try {
      const freshUser = await authService.getProfile();
      setUser(freshUser);
    } catch (e) {
      logger.warn('Failed to refresh user profile from server:', e);
    } finally {
      setIsLoading(false);
    }
  }, [authService]);

  useEffect(() => {
    const handleAuthExpired = () => {
      logger.info('Session expired event received');
      ResponseCache.getInstance().clear();
      setUser(null);
    };

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === 'sifo_tokens' && !event.newValue) {
        ResponseCache.getInstance().clear();
        setUser(null);
      }
    };

    window.addEventListener('sifo:auth-expired', handleAuthExpired);
    window.addEventListener('storage', handleStorageSync);

    // If user exists locally, verify token / refresh profile
    if (user) {
      refreshUser();
    } else {
      setIsLoading(false);
    }

    return () => {
      window.removeEventListener('sifo:auth-expired', handleAuthExpired);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  const login = useCallback(async (phoneNumber: string, password: string) => {
    ResponseCache.getInstance().clear();
    const authenticatedUser = await authService.login(phoneNumber, password);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, [authService]);

  const requestOtp = useCallback(async (phoneNumber: string, purpose: 'LOGIN' | 'REGISTRATION' | 'PASSWORD_RESET' = 'LOGIN') => {
    await authService.requestOtp(phoneNumber, purpose);
  }, [authService]);

  const verifyOtp = useCallback(async (phoneNumber: string, otpCode: string, purpose: 'LOGIN' | 'REGISTRATION' = 'LOGIN') => {
    ResponseCache.getInstance().clear();
    const authenticatedUser = await authService.verifyOtp(phoneNumber, otpCode, purpose);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, [authService]);

  const registerGuest = useCallback(async (payload: {
    first_name: string;
    last_name: string;
    phone_number: string;
    password?: string;
    terms_of_service_accepted: boolean;
  }) => {
    return authService.registerGuest(payload);
  }, [authService]);

  const registerStudent = useCallback(async (payload: {
    first_name: string;
    last_name: string;
    phone_number: string;
    email?: string;
    password?: string;
    terms_of_service_accepted: boolean;
    privacy_policy_accepted: boolean;
    national_id?: string;
  }) => {
    return authService.registerStudent(payload);
  }, [authService]);

  const acceptConsent = useCallback(async (type: 'terms' | 'privacy') => {
    let updatedUser: User | null = null;
    if (type === 'terms') {
      updatedUser = await authService.acceptTermsOfService();
    } else {
      updatedUser = await authService.acceptPrivacyPolicy();
    }
    if (updatedUser) {
      setUser(updatedUser);
    } else {
      const stored = authService.getStoredUser();
      if (stored) setUser(stored);
    }
    await refreshUser();
  }, [authService, refreshUser]);


  const updateProfile = useCallback(async (payload: Partial<import('../core/models/User').UserDTO> | FormData): Promise<User> => {
    const updated = await authService.updateProfile(payload);
    setUser(updated);
    return updated;
  }, [authService]);

  const logout = useCallback(() => {
    ResponseCache.getInstance().clear();
    authService.logout();
    setUser(null);
  }, [authService]);

  const needsLegalConsent = Boolean(user && (!user.termsAccepted || (user.isStudent() && !user.privacyAccepted)));

  const contextValue = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      requestOtp,
      verifyOtp,
      registerGuest,
      registerStudent,
      updateProfile,
      acceptConsent,
      logout,
      refreshUser,
      needsLegalConsent,
    }),
    [
      user,
      isLoading,
      login,
      requestOtp,
      verifyOtp,
      registerGuest,
      registerStudent,
      updateProfile,
      acceptConsent,
      logout,
      refreshUser,
      needsLegalConsent,
    ]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
