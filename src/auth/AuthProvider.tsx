import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { createAuthClient } from '@neondatabase/auth';

export type AuthUser = {
  id: string;
  email: string | null;
  name: string;
  image?: string | null;
};

type AuthContextValue = {
  configured: boolean;
  ready: boolean;
  user: AuthUser | null;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AUTH_ENABLED = process.env.EXPO_PUBLIC_AUTH_ENABLED === 'true';
const AUTH_URL = AUTH_ENABLED ? process.env.EXPO_PUBLIC_NEON_AUTH_URL?.trim() : undefined;
const LOCAL_USER: AuthUser = { id: 'local', email: null, name: 'Alex' };

const AuthContext = createContext<AuthContextValue | null>(null);

const client = AUTH_URL ? createAuthClient(AUTH_URL) : null;

function mapUser(raw: any): AuthUser | null {
  if (!raw?.id) return null;
  const email = raw.email ?? null;
  const fallbackName = email ? email.split('@')[0] : 'Alex';
  return {
    id: String(raw.id),
    email,
    name: raw.name?.trim() || fallbackName,
    image: raw.image ?? null,
  };
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!client);
  const [user, setUser] = useState<AuthUser | null>(client ? null : LOCAL_USER);

  const loadSession = useCallback(async () => {
    if (!client) {
      setUser(LOCAL_USER);
      setReady(true);
      return;
    }
    try {
      const result: any = await client.getSession();
      setUser(mapUser(result?.data?.user ?? result?.data?.session?.user));
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const signInEmail = useCallback(async (email: string, password: string) => {
    if (!client) throw new Error('Authentication is not configured.');
    const result: any = await client.signIn.email({ email, password });
    if (result?.error) {
      throw new Error(errorMessage(result.error, 'Could not sign in.'));
    }
    const signedIn = mapUser(result?.data?.user);
    if (signedIn) {
      setUser(signedIn);
      setReady(true);
      return;
    }
    const session: any = await client.getSession();
    const sessionUser = mapUser(session?.data?.user ?? session?.data?.session?.user);
    if (!sessionUser) throw new Error('Signed in, but the session could not be loaded.');
    setUser(sessionUser);
    setReady(true);
  }, []);

  const signUpEmail = useCallback(
    async (name: string, email: string, password: string) => {
      if (!client) throw new Error('Authentication is not configured.');
      const result: any = await client.signUp.email({ name, email, password });
      if (result?.error) {
        throw new Error(errorMessage(result.error, 'Could not create your account.'));
      }
      const created = mapUser(result?.data?.user);
      if (created && result?.data?.session) {
        setUser(created);
        setReady(true);
        return;
      }
      const session: any = await client.getSession();
      const sessionUser = mapUser(session?.data?.user ?? session?.data?.session?.user);
      if (sessionUser) {
        setUser(sessionUser);
        setReady(true);
        return;
      }
      throw new Error(
        'Account created. Check your email to verify it, then come back and sign in.',
      );
    },
    [],
  );

  const signInGoogle = useCallback(async () => {
    if (!client) throw new Error('Authentication is not configured.');
    if (Platform.OS !== 'web') {
      throw new Error(
        'Google sign-in opens in the browser version of Luma. Use email on the native app.',
      );
    }
    const callbackURL =
      typeof window !== 'undefined' ? window.location.origin : undefined;
    const result: any = await client.signIn.social({
      provider: 'google',
      callbackURL,
    });
    if (result?.error) {
      throw new Error(errorMessage(result.error, 'Could not start Google sign-in.'));
    }
    const url = result?.data?.url;
    if (url && typeof window !== 'undefined') {
      window.location.assign(url);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!client) {
      setUser(LOCAL_USER);
      return;
    }
    try {
      await client.signOut();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: Boolean(client),
      ready,
      user,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
    }),
    [ready, user, signInEmail, signUpEmail, signInGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
