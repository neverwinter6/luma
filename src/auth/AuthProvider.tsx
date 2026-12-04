import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';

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
const AUTH_URL = AUTH_ENABLED
  ? process.env.EXPO_PUBLIC_NEON_AUTH_URL?.trim().replace(/\/$/, '')
  : undefined;
const LOCAL_USER: AuthUser = { id: 'local', email: null, name: 'Alex' };

const AuthContext = createContext<AuthContextValue | null>(null);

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

function messageFrom(payload: any, fallback: string): string {
  return (
    payload?.message ||
    payload?.error?.message ||
    payload?.error ||
    (typeof payload === 'string' ? payload : '') ||
    fallback
  );
}

async function authRequest(path: string, init: RequestInit = {}): Promise<any> {
  if (!AUTH_URL) throw new Error('Authentication is not configured.');
  const response = await fetch(`${AUTH_URL}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let payload: any = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = text;
  }
  if (!response.ok) {
    throw new Error(messageFrom(payload, 'Authentication request failed.'));
  }
  return payload;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!AUTH_URL);
  const [user, setUser] = useState<AuthUser | null>(AUTH_URL ? null : LOCAL_USER);

  const loadSession = useCallback(async (): Promise<AuthUser | null> => {
    if (!AUTH_URL) {
      setUser(LOCAL_USER);
      setReady(true);
      return LOCAL_USER;
    }
    try {
      const result = await authRequest('/get-session');
      const next = mapUser(result?.user ?? result?.session?.user);
      setUser(next);
      return next;
    } catch {
      setUser(null);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const signInEmail = useCallback(async (email: string, password: string) => {
    const result = await authRequest('/sign-in/email', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const signedIn = mapUser(result?.user);
    if (signedIn) {
      setUser(signedIn);
      setReady(true);
      return;
    }
    const sessionUser = await loadSession();
    if (!sessionUser) throw new Error('Signed in, but the session could not be loaded.');
  }, [loadSession]);

  const signUpEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await authRequest('/sign-up/email', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      const created = mapUser(result?.user);
      if (created && result?.session) {
        setUser(created);
        setReady(true);
        return;
      }
      const sessionUser = await loadSession();
      if (sessionUser) return;
      throw new Error(
        'Account created. Check your email to verify it, then come back and sign in.',
      );
    },
    [loadSession],
  );

  const signInGoogle = useCallback(async () => {
    if (Platform.OS !== 'web') {
      throw new Error(
        'Google sign-in opens in the browser version of Luma. Use email on the native app.',
      );
    }
    const callbackURL =
      typeof window !== 'undefined' ? window.location.origin : undefined;
    const result = await authRequest('/sign-in/social', {
      method: 'POST',
      body: JSON.stringify({ provider: 'google', callbackURL }),
    });
    if (result?.url && typeof window !== 'undefined') {
      window.location.assign(result.url);
      return;
    }
    throw new Error(messageFrom(result, 'Could not start Google sign-in.'));
  }, []);

  const signOut = useCallback(async () => {
    if (!AUTH_URL) {
      setUser(LOCAL_USER);
      return;
    }
    try {
      await authRequest('/sign-out', { method: 'POST', body: '{}' });
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: Boolean(AUTH_URL),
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
