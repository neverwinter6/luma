import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  ChevronRight,
  Cloud,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  RotateCcw,
  Sparkles,
  Trash2,
  UserRound,
} from '../components/icons';
import { useAppStore } from '../store/AppStore';
import { useAuth } from '../auth/AuthProvider';
import { Txt } from '../components/Txt';
import { Orb } from '../components/Orb';
import { colors, fonts, radius } from '../theme';
import {
  cancelReminders,
  requestNotificationPermission,
  sendTestNotification,
  syncReminders,
} from '../lib/notifications';
import { beginOpenRouterAuth } from '../lib/openrouter';

type Props = {
  onClose: () => void;
};

export function SettingsScreen({ onClose }: Props) {
  const { profile, updateProfile, clearCompleted, resetDemo, data } = useAppStore();
  const { user, configured, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [showKey, setShowKey] = useState(false);
  const [notice, setNotice] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  const [openrouterBusy, setOpenrouterBusy] = useState(false);

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const completedCount = data.tasks.filter((task) => task.done).length;

  const flash = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 2400);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Close settings"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ArrowLeft size={19} color={colors.ink} strokeWidth={2} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Txt style={styles.headerTitle}>Settings</Txt>
          <Txt style={styles.headerSub}>Make Luma yours</Txt>
        </View>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Done"
          style={({ pressed }) => [styles.doneButton, pressed && styles.pressed]}
        >
          <Txt style={styles.doneText}>Done</Txt>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 20) + 30 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {notice ? (
          <View style={styles.notice}>
            <Check size={13} color={colors.ink} strokeWidth={2.4} />
            <Txt style={styles.noticeText}>{notice}</Txt>
          </View>
        ) : null}

        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Txt style={styles.avatarText}>{initials || 'A'}</Txt>
              <View style={styles.avatarStar}>
                <Sparkles size={10} color={colors.dark} strokeWidth={2.2} />
              </View>
            </View>
            <View style={styles.profileText}>
              <Txt variant="heading">{profile.name || 'Your name'}</Txt>
              <Txt variant="caption">{profile.role || 'Your role'}</Txt>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.profileField}>
            <Txt style={styles.fieldLabel}>Name</Txt>
            <TextInput
              value={profile.name}
              onChangeText={(name) => updateProfile({ name })}
              placeholder="Your name"
              placeholderTextColor={colors.faint}
              style={styles.profileInput}
              maxLength={40}
            />
          </View>
          <View style={styles.profileField}>
            <Txt style={styles.fieldLabel}>Role</Txt>
            <TextInput
              value={profile.role}
              onChangeText={(role) => updateProfile({ role })}
              placeholder="What you do"
              placeholderTextColor={colors.faint}
              style={styles.profileInput}
              maxLength={50}
            />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Txt variant="eyebrow">Account</Txt>
          <Txt style={styles.sectionHint}>{configured ? 'Synced identity' : 'Local mode'}</Txt>
        </View>
        <View style={styles.card}>
          <View style={styles.accountRow}>
            <View style={styles.accountIcon}>
              <UserRound size={15} color={colors.lime} strokeWidth={1.9} />
            </View>
            <View style={styles.accountText}>
              <Txt style={styles.accountName}>{user?.name || profile.name}</Txt>
              <Txt style={styles.accountEmail}>
                {user?.email || 'No account connected'}
              </Txt>
            </View>
          </View>
          {configured ? (
            <>
              <View style={styles.divider} />
              <Pressable
                onPress={async () => {
                  if (signingOut) return;
                  setSigningOut(true);
                  try {
                    await signOut();
                  } finally {
                    setSigningOut(false);
                  }
                }}
                style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Sign out"
              >
                <View style={[styles.actionIcon, { backgroundColor: colors.dangerSoft }]}>
                  <LogOut size={16} color={colors.danger} strokeWidth={1.8} />
                </View>
                <View style={styles.actionText}>
                  <Txt style={styles.actionTitle}>
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </Txt>
                  <Txt style={styles.actionSub}>
                    Your workspace stays saved on this device.
                  </Txt>
                </View>
              </Pressable>
            </>
          ) : null}
        </View>

        <View style={styles.sectionHeader}>
          <Txt variant="eyebrow">Intelligence</Txt>
          <Txt style={styles.sectionHint}>How Luma thinks</Txt>
        </View>
        <View style={styles.card}>
          <View style={styles.introRow}>
            <Orb size={35} />
            <View style={styles.introText}>
              <Txt style={styles.introTitle}>Luma</Txt>
              <Txt style={styles.introSub}>
                {profile.aiMode === 'cloud'
                  ? 'Your own cloud model, with your context.'
                  : profile.aiMode === 'openrouter'
                    ? 'OpenRouter models, billed to your account.'
                    : profile.aiMode === 'free'
                      ? 'A free cloud model. No key needed.'
                      : 'A private assistant that works offline.'}
              </Txt>
            </View>
          </View>

          <Pressable
            onPress={() => updateProfile({ aiMode: 'local' })}
            style={({ pressed }) => [styles.modeRow, pressed && styles.pressed]}
          >
            <View style={[styles.modeIcon, { backgroundColor: colors.limeSoft }]}>
              <Cpu size={17} color={colors.ink} strokeWidth={1.8} />
            </View>
            <View style={styles.modeText}>
              <Txt style={styles.modeTitle}>On-device</Txt>
              <Txt style={styles.modeSub}>Private, instant, no key needed.</Txt>
            </View>
            <View style={[styles.radio, profile.aiMode === 'local' && styles.radioActive]}>
              {profile.aiMode === 'local' ? <View style={styles.radioDot} /> : null}
            </View>
          </Pressable>

          <Pressable
            onPress={() => updateProfile({ aiMode: 'free' })}
            style={({ pressed }) => [styles.modeRow, pressed && styles.pressed]}
          >
            <View style={[styles.modeIcon, { backgroundColor: colors.lavenderSoft }]}>
              <Sparkles size={17} color={colors.ink} strokeWidth={1.8} />
            </View>
            <View style={styles.modeText}>
              <Txt style={styles.modeTitle}>Free cloud</Txt>
              <Txt style={styles.modeSub}>No key. Public model, light rate limit.</Txt>
            </View>
            <View style={[styles.radio, profile.aiMode === 'free' && styles.radioActive]}>
              {profile.aiMode === 'free' ? <View style={styles.radioDot} /> : null}
            </View>
          </Pressable>

          <Pressable
            onPress={() => updateProfile({ aiMode: 'openrouter' })}
            style={({ pressed }) => [styles.modeRow, pressed && styles.pressed]}
          >
            <View style={[styles.modeIcon, { backgroundColor: colors.blueSoft }]}>
              <ExternalLink size={17} color={colors.ink} strokeWidth={1.8} />
            </View>
            <View style={styles.modeText}>
              <Txt style={styles.modeTitle}>OpenRouter</Txt>
              <Txt style={styles.modeSub}>One-click connect or paste a key.</Txt>
            </View>
            <View style={[styles.radio, profile.aiMode === 'openrouter' && styles.radioActive]}>
              {profile.aiMode === 'openrouter' ? <View style={styles.radioDot} /> : null}
            </View>
          </Pressable>

          <Pressable
            onPress={() => updateProfile({ aiMode: 'cloud' })}
            style={({ pressed }) => [styles.modeRow, pressed && styles.pressed]}
          >
            <View style={[styles.modeIcon, { backgroundColor: colors.lavenderSoft }]}>
              <Cloud size={17} color={colors.ink} strokeWidth={1.8} />
            </View>
            <View style={styles.modeText}>
              <Txt style={styles.modeTitle}>Your API key</Txt>
              <Txt style={styles.modeSub}>OpenAI-compatible, your own limits.</Txt>
            </View>
            <View style={[styles.radio, profile.aiMode === 'cloud' && styles.radioActive]}>
              {profile.aiMode === 'cloud' ? <View style={styles.radioDot} /> : null}
            </View>
          </Pressable>

          {profile.aiMode === 'free' ? (
            <Txt style={styles.aiNote}>
              Free cloud is a keyless public demo powered by Pollinations. Messages go
              to that public model; if it is busy, Luma falls back to its on-device brain.
            </Txt>
          ) : null}

          {profile.aiMode === 'openrouter' ? (
            <View style={styles.cloudFields}>
              {profile.openrouterKey.trim() ? (
                <View style={styles.connectedRow}>
                  <View style={styles.connectedDot} />
                  <Txt style={styles.connectedText}>Connected to OpenRouter</Txt>
                  <Pressable
                    onPress={() => updateProfile({ openrouterKey: '' })}
                    hitSlop={8}
                    accessibilityLabel="Disconnect OpenRouter"
                  >
                    <Txt style={styles.disconnectText}>Disconnect</Txt>
                  </Pressable>
                </View>
              ) : Platform.OS === 'web' ? (
                <Pressable
                  onPress={async () => {
                    setOpenrouterBusy(true);
                    try {
                      await beginOpenRouterAuth();
                    } catch (error) {
                      flash(
                        error instanceof Error
                          ? error.message
                          : 'Could not start OpenRouter sign-in.',
                      );
                      setOpenrouterBusy(false);
                    }
                  }}
                  disabled={openrouterBusy}
                  style={({ pressed }) => [styles.connectRow, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Connect OpenRouter"
                >
                  <View style={styles.orBadge}>
                    <Txt style={styles.orBadgeText}>OR</Txt>
                  </View>
                  <View style={styles.connectText}>
                    <Txt style={styles.connectTitle}>
                      {openrouterBusy ? 'Opening OpenRouter…' : 'Connect OpenRouter'}
                    </Txt>
                    <Txt style={styles.connectSub}>
                      One click. Your key stays on this device.
                    </Txt>
                  </View>
                  <ExternalLink size={14} color={colors.muted} strokeWidth={1.8} />
                </Pressable>
              ) : (
                <Txt style={styles.aiNote}>
                  Connect in the web app, or paste an OpenRouter key below.
                </Txt>
              )}

              <View style={styles.cloudField}>
                <View style={styles.labelWithIcon}>
                  <KeyRound size={12} color={colors.muted} strokeWidth={1.8} />
                  <Txt style={styles.fieldLabel}>API key</Txt>
                </View>
                <View style={styles.keyWrap}>
                  <TextInput
                    value={profile.openrouterKey}
                    onChangeText={(openrouterKey) => updateProfile({ openrouterKey })}
                    placeholder="sk-or-v1-…"
                    placeholderTextColor={colors.faint}
                    style={styles.keyInput}
                    secureTextEntry={!showKey}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable
                    onPress={() => setShowKey((value) => !value)}
                    style={styles.eyeButton}
                    accessibilityLabel={showKey ? 'Hide OpenRouter key' : 'Show OpenRouter key'}
                  >
                    {showKey ? (
                      <EyeOff size={16} color={colors.muted} strokeWidth={1.8} />
                    ) : (
                      <Eye size={16} color={colors.muted} strokeWidth={1.8} />
                    )}
                  </Pressable>
                </View>
              </View>

              <View style={styles.cloudField}>
                <Txt style={styles.fieldLabel}>Model</Txt>
                <TextInput
                  value={profile.openrouterModel}
                  onChangeText={(openrouterModel) => updateProfile({ openrouterModel })}
                  placeholder="openrouter/free"
                  placeholderTextColor={colors.faint}
                  style={styles.cloudInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <Txt style={styles.cloudNote}>
                openrouter/free routes across free models. Requests go directly from this
                device to OpenRouter and are billed to your account.
              </Txt>
            </View>
          ) : null}

          {profile.aiMode === 'cloud' ? (
            <View style={styles.cloudFields}>
              <View style={styles.cloudField}>
                <Txt style={styles.fieldLabel}>API base</Txt>
                <TextInput
                  value={profile.apiBase}
                  onChangeText={(apiBase) => updateProfile({ apiBase })}
                  placeholder="https://api.openai.com/v1"
                  placeholderTextColor={colors.faint}
                  style={styles.cloudInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.cloudField}>
                <Txt style={styles.fieldLabel}>Model</Txt>
                <TextInput
                  value={profile.model}
                  onChangeText={(model) => updateProfile({ model })}
                  placeholder="gpt-4.1-mini"
                  placeholderTextColor={colors.faint}
                  style={styles.cloudInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.cloudField}>
                <View style={styles.labelWithIcon}>
                  <KeyRound size={12} color={colors.muted} strokeWidth={1.8} />
                  <Txt style={styles.fieldLabel}>API key</Txt>
                </View>
                <View style={styles.keyWrap}>
                  <TextInput
                    value={profile.apiKey}
                    onChangeText={(apiKey) => updateProfile({ apiKey })}
                    placeholder="sk-…"
                    placeholderTextColor={colors.faint}
                    style={styles.keyInput}
                    secureTextEntry={!showKey}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable
                    onPress={() => setShowKey((value) => !value)}
                    style={styles.eyeButton}
                    accessibilityLabel={showKey ? 'Hide API key' : 'Show API key'}
                  >
                    {showKey ? (
                      <EyeOff size={16} color={colors.muted} strokeWidth={1.8} />
                    ) : (
                      <Eye size={16} color={colors.muted} strokeWidth={1.8} />
                    )}
                  </Pressable>
                </View>
              </View>
              {!profile.apiKey.trim() ? (
                <View style={styles.warning}>
                  <Txt style={styles.warningText}>
                    Add a key or Luma will answer on-device.
                  </Txt>
                </View>
              ) : null}
              <Txt style={styles.cloudNote}>
                Stored only on this device. In a production app, route model calls through your
                server so keys never live on a phone.
              </Txt>
            </View>
          ) : null}
        </View>

        <View style={styles.sectionHeader}>
          <Txt variant="eyebrow">Work rhythm</Txt>
        </View>
        <View style={styles.card}>
          <View style={styles.hoursRow}>
            <View style={styles.hoursLabel}>
              <Txt style={styles.rowLabel}>Work hours</Txt>
              <Txt style={styles.rowSub}>Used when Luma plans your day.</Txt>
            </View>
            <View style={styles.hoursInputs}>
              <TextInput
                value={profile.workStart}
                onChangeText={(workStart) => updateProfile({ workStart })}
                style={styles.timeInput}
                maxLength={5}
                keyboardType="numbers-and-punctuation"
              />
              <Txt style={styles.hoursDash}>–</Txt>
              <TextInput
                value={profile.workEnd}
                onChangeText={(workEnd) => updateProfile({ workEnd })}
                style={styles.timeInput}
                maxLength={5}
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Txt variant="eyebrow">Reminders</Txt>
          <Txt style={styles.sectionHint}>Local notifications</Txt>
        </View>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={[styles.actionIcon, { backgroundColor: colors.limeSoft }]}>
              <Bell size={16} color={colors.lime} strokeWidth={1.9} />
            </View>
            <View style={styles.actionText}>
              <Txt style={styles.actionTitle}>Task & event reminders</Txt>
              <Txt style={styles.actionSub}>
                10 minutes before, on this device.
              </Txt>
            </View>
            <Switch
              value={profile.notificationsEnabled}
              disabled={notifBusy}
              onValueChange={async (enabled) => {
                setNotifBusy(true);
                try {
                  if (enabled) {
                    const granted = await requestNotificationPermission();
                    if (!granted) {
                      flash('Notification permission was not granted.');
                      return;
                    }
                    updateProfile({ notificationsEnabled: true });
                    const count = await syncReminders(data.tasks, data.events, true);
                    flash(
                      count
                        ? `${count} reminder${count === 1 ? '' : 's'} scheduled.`
                        : 'Reminders are on. Nothing upcoming.',
                    );
                  } else {
                    updateProfile({ notificationsEnabled: false });
                    await cancelReminders();
                    flash('Reminders turned off.');
                  }
                } finally {
                  setNotifBusy(false);
                }
              }}
              trackColor={{ false: colors.surfaceStrong, true: colors.limeSoft }}
              thumbColor={profile.notificationsEnabled ? colors.lime : colors.faint}
              ios_backgroundColor={colors.surfaceStrong}
            />
          </View>
          <View style={styles.divider} />
          <Pressable
            onPress={async () => {
              const granted = await requestNotificationPermission();
              if (!granted) {
                flash('Notification permission was not granted.');
                return;
              }
              const sent = await sendTestNotification();
              flash(sent ? 'Test notification sent.' : 'Notifications are unavailable here.');
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Send a test notification"
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.surfaceStrong }]}>
              <BellRing size={16} color={colors.inkSoft} strokeWidth={1.8} />
            </View>
            <View style={styles.actionText}>
              <Txt style={styles.actionTitle}>Send test notification</Txt>
              <Txt style={styles.actionSub}>
                {Platform.OS === 'web'
                  ? 'Browser reminders work while Luma is open or installed.'
                  : 'Delivered by the system notification center.'}
              </Txt>
            </View>
            <ChevronRight size={16} color={colors.faint} strokeWidth={1.8} />
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <Txt variant="eyebrow">Your data</Txt>
        </View>
        <View style={styles.card}>
          <Pressable
            onPress={() => {
              clearCompleted();
              flash(completedCount ? 'Completed tasks cleared.' : 'Nothing to clear.');
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.surfaceStrong }]}>
              <Trash2 size={16} color={colors.inkSoft} strokeWidth={1.8} />
            </View>
            <View style={styles.actionText}>
              <Txt style={styles.actionTitle}>Clear completed tasks</Txt>
              <Txt style={styles.actionSub}>{completedCount} completed</Txt>
            </View>
            <ChevronRight size={16} color={colors.faint} strokeWidth={1.8} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable
            onPress={() => {
              resetDemo();
              flash('Sample day restored.');
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.peachSoft }]}>
              <RotateCcw size={16} color={colors.inkSoft} strokeWidth={1.8} />
            </View>
            <View style={styles.actionText}>
              <Txt style={styles.actionTitle}>Restore sample day</Txt>
              <Txt style={styles.actionSub}>Brings back the demo tasks and events.</Txt>
            </View>
            <ChevronRight size={16} color={colors.faint} strokeWidth={1.8} />
          </Pressable>
        </View>

        <View style={styles.about}>
          <Orb size={24} />
          <Txt style={styles.aboutText}>Luma 1.0 · Built to move.</Txt>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
    gap: 0,
  },
  headerTitle: {
    fontFamily: fonts.semi,
    fontSize: 15,
    color: colors.ink,
  },
  headerSub: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    color: colors.faint,
  },
  doneButton: {
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    fontFamily: fonts.semi,
    fontSize: 12,
    color: colors.dark,
  },
  pressed: {
    opacity: 0.62,
    transform: [{ scale: 0.99 }],
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: 'rgba(184,246,93,0.35)',
    borderRadius: 8,
    paddingHorizontal: 13,
    height: 34,
    alignSelf: 'center',
    marginBottom: 14,
  },
  noticeText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.inkSoft,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.monoMedium,
    fontSize: 15,
    color: colors.white,
  },
  avatarStar: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 20,
    height: 20,
    borderRadius: 5,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  profileText: {
    flex: 1,
    gap: 1,
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 14,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  accountIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountText: {
    flex: 1,
    gap: 1,
  },
  accountName: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.ink,
  },
  accountEmail: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.muted,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 7,
  },
  profileField: {
    gap: 4,
    marginBottom: 8,
  },
  fieldLabel: {
    fontFamily: fonts.medium,
    fontSize: 10,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  profileInput: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  sectionHeader: {
    marginTop: 24,
    marginBottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionHint: {
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.faint,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  introRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingBottom: 13,
  },
  introText: {
    gap: 1,
    flex: 1,
  },
  introTitle: {
    fontFamily: fonts.semi,
    fontSize: 14,
    color: colors.ink,
  },
  introSub: {
    fontFamily: fonts.sans,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.muted,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  modeIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeText: {
    flex: 1,
    gap: 1,
  },
  modeTitle: {
    fontFamily: fonts.semi,
    fontSize: 13,
    color: colors.ink,
  },
  modeSub: {
    fontFamily: fonts.sans,
    fontSize: 10.5,
    color: colors.muted,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.lime,
    backgroundColor: colors.lime,
  },
  radioDot: {
    width: 5,
    height: 5,
    borderRadius: 1,
    backgroundColor: colors.dark,
  },
  aiNote: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    lineHeight: 14,
    color: colors.faint,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  connectedRow: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  connectedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.lime,
  },
  connectedText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.inkSoft,
  },
  disconnectText: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: colors.muted,
  },
  connectRow: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  orBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: -0.2,
    color: colors.dark,
  },
  connectText: {
    flex: 1,
    gap: 1,
  },
  connectTitle: {
    fontFamily: fonts.semi,
    fontSize: 11.5,
    color: colors.ink,
  },
  connectSub: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    color: colors.muted,
  },
  cloudFields: {
    marginTop: 4,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: 11,
  },
  cloudField: {
    gap: 5,
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cloudInput: {
    height: 43,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    fontFamily: fonts.sans,
    fontSize: 12.5,
    color: colors.ink,
  },
  keyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 43,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    paddingLeft: 12,
  },
  keyInput: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 12.5,
    color: colors.ink,
    height: '100%',
  },
  eyeButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warning: {
    backgroundColor: colors.peachSoft,
    borderRadius: radius.md,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  warningText: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.danger,
  },
  cloudNote: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    lineHeight: 14,
    color: colors.faint,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hoursLabel: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.ink,
  },
  rowSub: {
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.faint,
  },
  hoursInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeInput: {
    width: 54,
    height: 34,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceAlt,
    textAlign: 'center',
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.ink,
  },
  hoursDash: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.faint,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 7,
  },
  actionIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    flex: 1,
    gap: 1,
  },
  actionTitle: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.ink,
  },
  actionSub: {
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.faint,
  },
  about: {
    marginTop: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  aboutText: {
    fontFamily: fonts.sans,
    fontSize: 10.5,
    color: colors.faint,
  },
});
