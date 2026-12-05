import { Platform } from 'react-native';

const VERIFIER_KEY = 'luma.openrouter.verifier';
const CALLBACK_PATH = '/';

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function getWebCrypto(): Crypto | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return window.crypto ?? null;
}

export function isOpenRouterOAuthAvailable(): boolean {
  return Boolean(getWebCrypto()?.subtle);
}

export async function beginOpenRouterAuth(): Promise<void> {
  const crypto = getWebCrypto();
  if (!crypto?.subtle || typeof window === 'undefined') {
    throw new Error('OpenRouter sign-in is available in the web app. Paste a key on native.');
  }

  const verifierBytes = crypto.getRandomValues(new Uint8Array(48));
  const verifier = base64Url(verifierBytes);
  const challengeBytes = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)),
  );
  const challenge = base64Url(challengeBytes);
  const callbackUrl = `${window.location.origin}${CALLBACK_PATH}`;

  window.localStorage.setItem(VERIFIER_KEY, verifier);

  const authUrl = new URL('https://openrouter.ai/auth');
  authUrl.searchParams.set('callback_url', callbackUrl);
  authUrl.searchParams.set('code_challenge', challenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  window.location.assign(authUrl.toString());
}

export async function completeOpenRouterAuth(): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (!code) return null;

  const verifier = window.localStorage.getItem(VERIFIER_KEY);
  window.localStorage.removeItem(VERIFIER_KEY);

  const cleanUrl = `${window.location.pathname}${window.location.hash}`;
  window.history.replaceState({}, document.title, cleanUrl);

  if (!verifier) {
    throw new Error('This OpenRouter connection expired. Start the connection again.');
  }

  const response = await fetch('https://openrouter.ai/api/v1/auth/keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      code_verifier: verifier,
      code_challenge_method: 'S256',
    }),
  });
  const payload = (await response.json().catch(() => null)) as {
    key?: string;
    error?: { message?: string } | string;
    message?: string;
  } | null;
  if (!response.ok) {
    const message =
      payload?.message ||
      (typeof payload?.error === 'string' ? payload.error : payload?.error?.message) ||
      'OpenRouter could not complete the connection.';
    throw new Error(message);
  }
  if (!payload?.key) throw new Error('OpenRouter did not return an API key.');
  return payload.key;
}
