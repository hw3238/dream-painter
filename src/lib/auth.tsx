import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api';
import type { Profile } from './types';

interface AuthValue {
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<Profile>;
  signUp: (email: string, password: string, nickname: string) => Promise<Profile>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const p = await api.restore();
        if (alive) setProfile(p);
      } catch {
        if (alive) setProfile(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const p = await api.signIn(email, password);
    setProfile(p);
    return p;
  }, []);

  const signUp = useCallback(async (email: string, password: string, nickname: string) => {
    const p = await api.signUp({ email, password, nickname });
    setProfile(p);
    return p;
  }, []);

  const signOut = useCallback(async () => {
    await api.signOut();
    setProfile(null);
  }, []);

  const refresh = useCallback(async () => {
    const p = await api.restore();
    setProfile(p);
  }, []);

  const value = useMemo(
    () => ({ profile, loading, signIn, signUp, signOut, refresh }),
    [profile, loading, signIn, signUp, signOut, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
