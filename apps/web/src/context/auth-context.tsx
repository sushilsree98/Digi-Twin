'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, ApiError } from '@/lib/api';
import { setAuthToken, getAuthToken, clearAuthToken } from '@/lib/auth';
import type { LoginInput, RegisterInput } from '@digi-twin/shared';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (data: LoginInput) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          if (payload.exp && payload.exp * 1000 > Date.now()) {
            setUser({ id: payload.userId, email: payload.email, name: payload.name || payload.email.split('@')[0] });
          } else {
            clearAuthToken();
          }
        }
      } catch {
        clearAuthToken();
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (data: LoginInput) => {
    const result = await authApi.login(data);
    setAuthToken(result.token);
    setUser(result.user);
    router.push('/');
  }, [router]);

  const register = useCallback(async (data: RegisterInput) => {
    const result = await authApi.register(data);
    setAuthToken(result.token);
    setUser(result.user);
    router.push('/');
  }, [router]);

  const logout = useCallback(() => {
    clearAuthToken();
    setUser(null);
    router.push('/login');
  }, [router]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
