'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { TOKEN_STORAGE_KEY, setUnauthorizedHandler } from '@/api/client';
import type { User } from '@/types/api';

const USER_STORAGE_KEY = 'blog:user';

interface AuthState {
  user: User | null;
  token: string | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  hydrated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({ user: null, token: null });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
      const userRaw = window.localStorage.getItem(USER_STORAGE_KEY);
      if (token && userRaw) {
        const user = JSON.parse(userRaw) as User;
        setState({ user, token });
      }
    } catch {
      // ignore corrupted/unavailable storage
    }
    setHydrated(true);
  }, []);

  const login = useCallback((token: string, user: User) => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    setState({ token, user });
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
    setState({ token: null, user: null });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      isAuthenticated: state.token !== null && state.user !== null,
      hydrated,
      login,
      logout,
    }),
    [state, hydrated, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
