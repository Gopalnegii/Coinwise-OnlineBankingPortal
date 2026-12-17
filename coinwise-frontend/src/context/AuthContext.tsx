import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/services';
import { setUnauthorizedHandler, TOKEN_KEY, USER_KEY } from '../api/client';
import type { AuthResponse, LoginRequest, RoleType } from '../types/api';

interface AuthContextValue {
  user: AuthResponse | null;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<AuthResponse>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function loadStoredUser(): AuthResponse | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) return null;
  try {
    return JSON.parse(rawUser) as AuthResponse;
  } catch {
    return null;
  }
}

export function getDashboardPath(role?: RoleType): string {
  switch (role) {
    case 'CUSTOMER':
      return '/customer/dashboard';
    case 'BANK_OFFICER':
      return '/officer/dashboard';
    case 'SUPER_ADMIN':
      return '/admin/dashboard';
    default:
      return '/login';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthResponse | null>(() => loadStoredUser());

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  const login = useCallback(async (credentials: LoginRequest): Promise<AuthResponse> => {
    const res = await authApi.login(credentials);
    if (!res.success || !res.data) {
      throw new Error(res.message || 'Login failed');
    }
    localStorage.setItem(TOKEN_KEY, res.data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.data));
    setUser(res.data);
    return res.data;
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
