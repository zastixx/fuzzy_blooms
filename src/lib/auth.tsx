import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from './supabase';
import type { AuthUser } from './types';
import { isLocalMode } from './api';

const LOCAL_SESSION_KEY = 'fuzzy_blooms_admin_session_v1';
const demoEmail = (import.meta.env.VITE_DEMO_ADMIN_EMAIL as string | undefined)?.trim() ||
  'admin@fuzzyblooms.local';
const demoPassword = (import.meta.env.VITE_DEMO_ADMIN_PASSWORD as string | undefined) ||
  'fuzzyblooms';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  demoCredentials: { email: string; password: string } | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadSupabaseAdmin(userId: string, email: string): Promise<AuthUser | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, role, display_name')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || data.role !== 'admin') return null;
  return {
    id: data.id,
    email: data.email || email,
    role: 'admin',
    display_name: data.display_name,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function boot() {
      try {
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.auth.getSession();
          const session = data.session;
          if (session?.user) {
            const admin = await loadSupabaseAdmin(session.user.id, session.user.email ?? '');
            if (mounted) setUser(admin);
          }
          const { data: listener } = supabase.auth.onAuthStateChange(async (_event, next) => {
            if (!next?.user) {
              setUser(null);
              return;
            }
            try {
              const admin = await loadSupabaseAdmin(next.user.id, next.user.email ?? '');
              setUser(admin);
            } catch {
              setUser(null);
            }
          });
          return () => listener.subscription.unsubscribe();
        }

        const raw = localStorage.getItem(LOCAL_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AuthUser;
          if (parsed.role === 'admin' && mounted) setUser(parsed);
        }
      } catch {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
      return undefined;
    }
    const cleanup = boot();
    return () => {
      mounted = false;
      void cleanup.then((fn) => fn?.());
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (isLocalMode) {
      if (email.trim().toLowerCase() !== demoEmail.toLowerCase() || password !== demoPassword) {
        throw new Error('That email and password do not match the local admin account.');
      }
      const next: AuthUser = {
        id: 'local-admin',
        email: demoEmail,
        role: 'admin',
        display_name: 'Store admin',
      };
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(next));
      setUser(next);
      return;
    }

    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Sign in failed.');
    const admin = await loadSupabaseAdmin(data.user.id, data.user.email ?? '');
    if (!admin) {
      await supabase.auth.signOut();
      throw new Error('This account does not have admin access.');
    }
    setUser(admin);
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) await supabase.auth.signOut();
    localStorage.removeItem(LOCAL_SESSION_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      signIn,
      signOut,
      demoCredentials: isLocalMode ? { email: demoEmail, password: demoPassword } : null,
    }),
    [user, loading, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
