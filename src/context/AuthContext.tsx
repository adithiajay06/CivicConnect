import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserProfile } from '../types/civic';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  getToken: () => string | null;
  isLoading: boolean;
  isSupabaseMode: boolean;
  login: (params: {
    email: string;
    password: string;
    expectedRole?: 'citizen' | 'admin';
  }) => Promise<UserProfile>;
  register: (params: {
    name: string;
    email: string;
    password: string;
    neighborhood: string;
    phone?: string;
  }) => Promise<UserProfile>;
  demoLogin: (role: 'citizen' | 'admin') => Promise<{ user: UserProfile; token: string }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<UserProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const getToken = useCallback(() => tokenRef.current, []);

  const login = useCallback(
    async (params: { email: string; password: string; expectedRole?: 'citizen' | 'admin' }) => {
      setIsLoading(true);
      try {
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: params.email,
            password: params.password,
          });
          if (!error && data.user) {
            const { data: profileRow } = await supabase
              .from('users')
              .select('*')
              .eq('id', data.user.id)
              .single();
            if (profileRow) {
              const profile: UserProfile = {
                id: profileRow.id,
                email: profileRow.email,
                name: profileRow.full_name,
                role: profileRow.role,
                neighborhood: profileRow.neighborhood || 'Civic Center',
                phone: profileRow.phone || '',
                department: profileRow.department || undefined,
                joinedAt: profileRow.created_at,
                notificationsEnabled: true,
                emailAlertsEnabled: true,
              };
              tokenRef.current = data.session?.access_token ?? null;
              setUser(profile);
              setToken(tokenRef.current);
              return profile;
            }
          }
        }

        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const payload = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
        if (!res.ok || !payload.user || !payload.token) {
          throw new Error(payload.error || 'Unable to sign in.');
        }
        tokenRef.current = payload.token;
        setUser(payload.user);
        setToken(payload.token);
        return payload.user;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const register = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
      neighborhood: string;
      phone?: string;
    }) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const payload = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
        if (!res.ok || !payload.user || !payload.token) {
          throw new Error(payload.error || 'Registration failed.');
        }
        tokenRef.current = payload.token;
        setUser(payload.user);
        setToken(payload.token);
        return payload.user;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const demoLogin = useCallback(async (role: 'citizen' | 'admin') => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const payload = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
      if (!res.ok || !payload.user || !payload.token) {
        throw new Error(payload.error || 'Demo sign-in unavailable.');
      }
      tokenRef.current = payload.token;
      setUser(payload.user);
      setToken(payload.token);
      return { user: payload.user, token: payload.token };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!token) throw new Error('Authentication required.');
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const payload = (await res.json()) as { user?: UserProfile; error?: string };
      if (!res.ok || !payload.user) {
        throw new Error(payload.error || 'Failed to save profile.');
      }
      setUser(payload.user);
      return payload.user;
    },
    [token]
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    tokenRef.current = null;
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        getToken,
        isLoading,
        isSupabaseMode: isSupabaseConfigured,
        login,
        register,
        demoLogin,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
