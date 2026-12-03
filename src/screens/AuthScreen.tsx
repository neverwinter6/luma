import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import { useAuth } from '../auth/AuthProvider';
import { Orb } from '../components/Orb';
import { Txt } from '../components/Txt';
import { colors, fonts } from '../theme';

type Mode = 'signin' | 'signup';

export function AuthScreen() {
  const { signInEmail, signUpEmail, signInGoogle } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submit = async () => {
    if (busy) return;
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Use at least 8 characters for your password.');
      return;
    }
    setBusy('email');
    try {
      if (mode === 'signin') {
        await signInEmail(email.trim(), password);
      } else {
        await signUpEmail(name.trim() || email.split('@')[0], email.trim(), password);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      if (message.startsWith('Account created.')) {
        setNotice(message);
        setMode('signin');
      } else {
        setError(message);
      }
    } finally {
      setBusy(null);
    }
  };

  const google = async () => {
    if (busy) return;
    setError('');
    setNotice('');
    setBusy('google');
    try {
      await signInGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in is unavailable.');
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandTop}>
            <View style={styles.wordmarkRow}>
              <Orb size={30} />
              <Txt style={styles.wordmark}>luma</Txt>
            </View>
            <View style={styles.betaPill}>
              <View style={styles.betaDot} />
              <Txt style={styles.betaText}>WORK COPILOT</Txt>
            </View>
          </View>

          <View style={styles.hero}>
            <Txt style={styles.eyebrow}>AI teammates for your workday</Txt>
            <Txt style={styles.heading}>Meet Luma.</Txt>
            <Txt style={styles.subheading}>
              Tasks, calendar, focus, and a roster of bots. Sign in and pick up where you left off.
            </Txt>
          </View>

          <View style={styles.card}>
            <Pressable
              onPress={google}
              disabled={Boolean(busy)}
              style={({ pressed }) => [
                styles.googleButton,
                pressed && styles.pressed,
                busy === 'google' && styles.disabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Continue with Google"
            >
              {busy === 'google' ? (
                <ActivityIndicator color={colors.dark} size="small" />
              ) : (
                <>
                  <View style={styles.googleMark}>
                    <Txt style={styles.googleG}>G</Txt>
                  </View>
                  <Txt style={styles.googleLabel}>Continue with Google</Txt>
                </>
              )}
            </Pressable>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Txt style={styles.dividerText}>OR</Txt>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.tabs}>
              <Pressable
                onPress={() => {
                  setMode('signin');
                  setError('');
                  setNotice('');
                }}
                style={[styles.tab, mode === 'signin' && styles.tabActive]}
              >
                <Txt style={[styles.tabText, mode === 'signin' && styles.tabTextActive]}>
                  Sign in
                </Txt>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode('signup');
                  setError('');
                  setNotice('');
                }}
                style={[styles.tab, mode === 'signup' && styles.tabActive]}
              >
                <Txt style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>
                  Create account
                </Txt>
              </Pressable>
            </View>

            {mode === 'signup' ? (
              <View style={styles.field}>
                <Txt style={styles.fieldLabel}>Name</Txt>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Alex"
                  placeholderTextColor={colors.faint}
                  style={styles.input}
                  autoComplete="name"
                  returnKeyType="next"
                />
              </View>
            ) : null}

            <View style={styles.field}>
              <Txt style={styles.fieldLabel}>Email</Txt>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@work.com"
                placeholderTextColor={colors.faint}
                style={styles.input}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="next"
              />
            </View>

            <View style={styles.field}>
              <Txt style={styles.fieldLabel}>Password</Txt>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                placeholderTextColor={colors.faint}
                style={styles.input}
                secureTextEntry
                autoCapitalize="none"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                returnKeyType="go"
                onSubmitEditing={submit}
              />
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Txt style={styles.errorText}>{error}</Txt>
              </View>
            ) : null}
            {notice ? (
              <View style={styles.noticeBox}>
                <Txt style={styles.noticeText}>{notice}</Txt>
              </View>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={Boolean(busy)}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
                busy === 'email' && styles.disabled,
              ]}
              accessibilityRole="button"
            >
              {busy === 'email' ? (
                <ActivityIndicator color={colors.dark} size="small" />
              ) : (
                <>
                  <Txt style={styles.primaryLabel}>
                    {mode === 'signin' ? 'Sign in' : 'Create account'}
                  </Txt>
                  <ArrowRight size={16} color={colors.dark} strokeWidth={2.2} />
                </>
              )}
            </Pressable>

            <Txt style={styles.legal}>
              By continuing, you agree to keep your workspace kind, your data local, and your
              calendar honest.
            </Txt>
          </View>

          <Txt style={styles.footer}>LUMA 1.0 · BUILT FOR FAST DAYS</Txt>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    minHeight: '100%',
  },
  brandTop: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 48,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    fontFamily: fonts.wordmark,
    fontSize: 25,
    lineHeight: 27,
    letterSpacing: -1.1,
    color: colors.ink,
  },
  betaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 5,
    paddingHorizontal: 7,
    height: 23,
    backgroundColor: colors.surfaceAlt,
  },
  betaDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.lime,
  },
  betaText: {
    fontFamily: fonts.monoMedium,
    fontSize: 7,
    letterSpacing: 0.6,
    color: colors.faint,
  },
  hero: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    marginBottom: 26,
    gap: 8,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: colors.muted,
    textAlign: 'center',
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -2,
    color: colors.ink,
    textAlign: 'center',
  },
  subheading: {
    maxWidth: 350,
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.muted,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    padding: 18,
    gap: 12,
  },
  googleButton: {
    height: 46,
    borderRadius: 9,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  googleMark: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#4285F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 13,
    color: '#4285F4',
  },
  googleLabel: {
    fontFamily: fonts.semi,
    fontSize: 13,
    color: colors.dark,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.line,
  },
  dividerText: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.8,
    color: colors.faint,
  },
  tabs: {
    flexDirection: 'row',
    gap: 2,
    backgroundColor: colors.surfaceStrong,
    borderRadius: 8,
    padding: 3,
  },
  tab: {
    flex: 1,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: colors.white,
  },
  tabText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.muted,
  },
  tabTextActive: {
    fontFamily: fonts.semi,
    color: colors.dark,
  },
  field: {
    gap: 5,
  },
  fieldLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 0.75,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  input: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 12,
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.ink,
  },
  errorBox: {
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,107,87,0.35)',
    backgroundColor: colors.dangerSoft,
    padding: 9,
  },
  errorText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    lineHeight: 16,
    color: colors.danger,
  },
  noticeBox: {
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(184,246,93,0.3)',
    backgroundColor: colors.limeSoft,
    padding: 9,
  },
  noticeText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    lineHeight: 16,
    color: colors.lime,
  },
  primaryButton: {
    height: 46,
    borderRadius: 9,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 2,
  },
  primaryLabel: {
    fontFamily: fonts.semi,
    fontSize: 13,
    color: colors.dark,
  },
  legal: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    lineHeight: 14,
    color: colors.faint,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  pressed: {
    opacity: 0.68,
  },
  disabled: {
    opacity: 0.45,
  },
  footer: {
    fontFamily: fonts.mono,
    fontSize: 7.5,
    letterSpacing: 0.8,
    color: colors.faint,
    marginTop: 24,
    textAlign: 'center',
  },
});
