import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  Check,
  CircleCheck,
  Menu,
  Mic,
  Plus,
  Settings2,
  Square,
  SquarePen,
  X,
} from '../components/icons';
import { format } from 'date-fns';
import type { AssistantAction, ChatMessage } from '../types';
import { useAppStore } from '../store/AppStore';
import { Txt } from '../components/Txt';
import { Orb } from '../components/Orb';
import { IconButton } from '../components/Buttons';
import { colors, fonts } from '../theme';
import {
  formatEventTime,
  formatTime,
  getRelativeDayLabel,
  isEventOnDay,
  toDateKey,
} from '../lib/dates';
import { useVoiceCapture } from '../lib/useVoiceCapture';

type Props = {
  onOpenSettings: () => void;
  onOpenMenu?: () => void;
  desktop?: boolean;
};

const PROMPTS = [
  { label: 'Plan my afternoon', prompt: 'Plan my afternoon' },
  { label: "What's on today?", prompt: "What's on my plate today?" },
  {
    label: 'Capture a task',
    prompt: 'Add a task to review the budget tomorrow',
  },
  { label: 'Block focus time', prompt: 'Block focus time tomorrow at 9am' },
];

function Receipt({ action }: { action: AssistantAction }) {
  let icon = <Check size={12} color={colors.dark} strokeWidth={2.4} />;
  let label = '';
  let detail = '';

  if (action.kind === 'create_task') {
    icon = <CircleCheck size={12} color={colors.dark} strokeWidth={2.1} />;
    label = 'Task added';
    detail = `${action.title}${action.dueDate ? ` · ${getRelativeDayLabel(action.dueDate).toLowerCase()}` : ''}${action.time ? ` at ${formatTime(action.time)}` : ''}`;
  } else if (action.kind === 'create_event') {
    icon = <CalendarDays size={12} color={colors.dark} strokeWidth={2.1} />;
    label = 'Calendar updated';
    detail = `${action.title} · ${formatEventTime(action.start, action.end)}`;
  } else if (action.kind === 'complete_task') {
    icon = <Check size={12} color={colors.dark} strokeWidth={2.5} />;
    label = 'Task completed';
    detail = action.title;
  } else if (action.kind === 'reschedule_task') {
    icon = <CalendarDays size={12} color={colors.dark} strokeWidth={2.1} />;
    label = 'Task rescheduled';
    detail = `${action.title} · ${getRelativeDayLabel(action.dueDate).toLowerCase()}`;
  }

  return (
    <View style={styles.receipt}>
      <View style={styles.receiptIcon}>{icon}</View>
      <View style={styles.receiptText}>
        <Txt style={styles.receiptLabel}>{label}</Txt>
        <Txt style={styles.receiptDetail} numberOfLines={2}>
          {detail}
        </Txt>
      </View>
      <ArrowUpRight size={13} color={colors.faint} strokeWidth={1.9} />
    </View>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <View style={styles.userRow}>
        <View style={styles.userBubble}>
          {message.viaVoice ? (
            <View style={styles.voiceBadge}>
              <Mic size={10} color={colors.muted} strokeWidth={2.2} />
              <Txt style={styles.voiceBadgeText}>VOICE NOTE</Txt>
            </View>
          ) : null}
          <Txt style={styles.userText}>{message.text}</Txt>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.assistantRow}>
      <View style={styles.assistantRail}>
        <Orb size={22} />
      </View>
      <View style={styles.assistantContent}>
        <Txt style={styles.assistantLabel}>Luma</Txt>
        <Txt style={styles.assistantText}>{message.text}</Txt>
        {message.actions?.length ? (
          <View style={styles.receipts}>
            {message.actions.map((action, index) => (
              <Receipt key={`${message.id}_${index}`} action={action} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function AssistantScreen({ onOpenSettings, onOpenMenu, desktop = false }: Props) {
  const { data, profile, typing, sendMessage, clearChat } = useAppStore();
  const [input, setInput] = useState('');
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  const hasUserMessages = data.messages.some((message) => message.role === 'user');
  const today = toDateKey(new Date());
  const todayEvents = data.events.filter((event) => isEventOnDay(event.start, today));
  const openToday = data.tasks
    .filter((task) => !task.done && task.dueDate === today)
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 } as const;
      return order[a.priority] - order[b.priority];
    });
  const nextEvent =
    data.events
      .filter((event) => new Date(event.end) > new Date())
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())[0] ?? null;
  const nextWhen = nextEvent
    ? `${getRelativeDayLabel(toDateKey(new Date(nextEvent.start)))} · ${format(
        new Date(nextEvent.start),
        'h:mm a',
      )}`
    : '';

  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(timer);
  }, [data.messages.length, typing]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => {
      setKeyboardOpen(true);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 140);
    });
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const handleVoiceTranscript = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      Keyboard.dismiss();
      void sendMessage(text, { viaVoice: true });
    },
    [sendMessage],
  );

  const voice = useVoiceCapture({
    profile,
    onTranscript: handleVoiceTranscript,
  });

  const handleSend = () => {
    const text = input.trim();
    if (!text || typing) return;
    setInput('');
    Keyboard.dismiss();
    sendMessage(text);
  };

  const sendSuggestion = (suggestion: string) => {
    if (typing) return;
    sendMessage(suggestion);
  };

  const hasOwnCloud = profile.aiMode === 'cloud' && Boolean(profile.apiKey);
  const hasOpenRouter = profile.aiMode === 'openrouter' && Boolean(profile.openrouterKey);
  const modelLabel = hasOwnCloud
    ? profile.model || 'CLOUD'
    : hasOpenRouter
      ? 'OPENROUTER'
      : profile.aiMode === 'free'
        ? 'LUMA-FREE'
        : 'LUMA-1';
  const modelMode = hasOwnCloud
    ? 'CLOUD'
    : hasOpenRouter
      ? 'OPENROUTER'
      : profile.aiMode === 'free'
        ? 'FREE CLOUD'
        : 'ON-DEVICE';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoider}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <View style={styles.header}>
        <View style={styles.headerIdentity}>
          {onOpenMenu ? (
            <Pressable
              onPress={onOpenMenu}
              accessibilityRole="button"
              accessibilityLabel="Open sidebar"
              style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}
            >
              <Menu size={17} color={colors.inkSoft} strokeWidth={1.9} />
            </Pressable>
          ) : null}
          <Orb size={31} />
          <View style={styles.headerText}>
            <Txt style={styles.botName}>Luma</Txt>
            <View style={styles.statusRow}>
              <View style={styles.onlineDot} />
              <Txt style={styles.statusText}>Online · {modelMode.toLowerCase()}</Txt>
            </View>
          </View>
        </View>
        <View style={styles.headerActions}>
          <IconButton
            onPress={clearChat}
            accessibilityLabel="Start a new conversation"
            size={34}
          >
            <SquarePen size={15} color={colors.inkSoft} strokeWidth={1.9} />
          </IconButton>
          <IconButton
            onPress={onOpenSettings}
            accessibilityLabel="Open settings"
            size={34}
          >
            <Settings2 size={15} color={colors.inkSoft} strokeWidth={1.9} />
          </IconButton>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.chat}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        <View style={styles.chatIntro}>
          <Txt style={styles.dateLabel}>
            {new Date()
              .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
              .toUpperCase()}
          </Txt>
          <View style={styles.introLine} />
        </View>

        {data.messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {!hasUserMessages ? (
          <>
            <View style={styles.contextPanel}>
              <View style={styles.contextHeader}>
                <Txt style={styles.contextLabel}>Today, as I see it</Txt>
                <Txt style={styles.contextCount}>
                  {String(openToday.length).padStart(2, '0')} OPEN /{' '}
                  {String(todayEvents.length).padStart(2, '0')} EVENTS
                </Txt>
              </View>
              <View style={styles.contextDivider} />
              <View style={styles.contextLine}>
                <View style={[styles.contextDot, { backgroundColor: colors.lime }]} />
                <Txt style={styles.contextText} numberOfLines={1}>
                  {openToday[0] ? `Top priority · ${openToday[0].title}` : 'No open tasks today.'}
                </Txt>
              </View>
              <View style={styles.contextLine}>
                <View style={[styles.contextDot, { backgroundColor: colors.green }]} />
                <Txt style={styles.contextText} numberOfLines={1}>
                  {nextEvent ? `Next up · ${nextEvent.title} · ${nextWhen}` : 'Nothing else scheduled.'}
                </Txt>
              </View>
            </View>

            <View style={styles.promptSection}>
              <Txt style={styles.promptLabel}>Start with</Txt>
              <View style={styles.promptGrid}>
                {PROMPTS.map((item) => (
                  <Pressable
                    key={item.label}
                    onPress={() => sendSuggestion(item.prompt)}
                    style={({ pressed }) => [styles.promptCard, pressed && styles.pressed]}
                  >
                    <Plus size={13} color={colors.muted} strokeWidth={2.2} />
                    <Txt style={styles.promptText}>{item.label}</Txt>
                  </Pressable>
                ))}
              </View>
            </View>
          </>
        ) : null}

        {typing ? (
          <View style={styles.assistantRow}>
            <View style={styles.assistantRail}>
              <Orb size={22} />
            </View>
            <View style={styles.assistantContent}>
              <Txt style={styles.assistantLabel}>Luma</Txt>
              <View style={styles.typingRow}>
                <View style={[styles.typingDot, { opacity: 0.35 }]} />
                <View style={[styles.typingDot, { opacity: 0.65 }]} />
                <View style={styles.typingDot} />
                <Txt style={styles.typingText}>thinking</Txt>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {hasUserMessages ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.quickScroll}
          contentContainerStyle={styles.quickRow}
          keyboardShouldPersistTaps="handled"
        >
          {['Plan my afternoon', "What's next?", 'What matters most?'].map((label) => (
            <Pressable
              key={label}
              onPress={() => sendSuggestion(label)}
              style={({ pressed }) => [styles.quickChip, pressed && styles.pressed]}
            >
              <Txt style={styles.quickChipText}>{label}</Txt>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View
        style={[
          styles.composerWrap,
          {
            paddingBottom: desktop
              ? Math.max(insets.bottom, 14) + 2
              : Math.max(insets.bottom, 10) + (keyboardOpen ? 8 : 74),
          },
        ]}
      >
        {voice.status !== 'idle' || voice.error ? (
          <View style={[styles.voiceBanner, voice.error && styles.voiceBannerError]}>
            <View style={styles.voiceBannerHeader}>
              <View
                style={[
                  styles.voiceDot,
                  {
                    backgroundColor:
                      voice.status === 'transcribing' ? colors.blue : colors.lime,
                  },
                ]}
              />
              <Txt style={styles.voiceLabel}>
                {voice.status === 'listening'
                  ? 'Listening'
                  : voice.status === 'recording'
                    ? `Recording 0:${String(voice.seconds).padStart(2, '0')}`
                    : voice.status === 'transcribing'
                      ? 'Transcribing voice note'
                      : 'Voice input'}
              </Txt>
              <Pressable
                onPress={voice.cancel}
                accessibilityLabel="Close voice input"
                style={styles.voiceClose}
              >
                <X size={13} color={colors.muted} strokeWidth={2} />
              </Pressable>
            </View>
            {voice.error ? (
              <Txt style={styles.voiceError}>{voice.error}</Txt>
            ) : voice.liveTranscript ? (
              <Txt style={styles.voiceTranscript} numberOfLines={2}>
                {voice.liveTranscript}
              </Txt>
            ) : (
              <Txt style={styles.voiceHint}>
                {voice.status === 'recording'
                  ? 'Tap the stop square when you are done.'
                  : voice.status === 'transcribing'
                    ? 'Working on it.'
                    : 'Speak naturally. Your words will be sent as a voice note.'}
              </Txt>
            )}
          </View>
        ) : null}
        <View style={styles.composer}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask Luma anything..."
            placeholderTextColor={colors.faint}
            style={styles.input}
            multiline
            maxLength={600}
            returnKeyType="send"
            onKeyPress={(event: any) => {
              if (
                Platform.OS === 'web' &&
                event.nativeEvent?.key === 'Enter' &&
                !event.nativeEvent?.shiftKey
              ) {
                event.preventDefault?.();
                handleSend();
              }
            }}
          />
          <View style={styles.composerFooter}>
            <Pressable onPress={onOpenSettings} style={styles.modelPicker}>
              <View style={styles.modelPickerDot} />
              <Txt style={styles.modelPickerText}>{modelLabel.toUpperCase()}</Txt>
              <Txt style={styles.modelPickerChevron}>⌄</Txt>
            </Pressable>
            <View style={styles.composerActions}>
              <Pressable
                onPress={voice.toggle}
                hitSlop={8}
                disabled={typing || voice.status === 'transcribing'}
                style={({ pressed }) => [
                  styles.micButton,
                  (voice.status === 'listening' || voice.status === 'recording') &&
                    styles.micButtonActive,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  voice.status === 'listening' || voice.status === 'recording'
                    ? 'Stop voice input'
                    : 'Start voice input'
                }
              >
                {voice.status === 'transcribing' ? (
                  <ActivityIndicator size="small" color={colors.dark} />
                ) : voice.status === 'listening' || voice.status === 'recording' ? (
                  <Square size={12} color={colors.dark} fill={colors.dark} strokeWidth={0} />
                ) : (
                  <Mic size={15} color={colors.inkSoft} strokeWidth={1.9} />
                )}
              </Pressable>
              <Pressable
                onPress={handleSend}
                disabled={!input.trim() || typing}
                style={({ pressed }) => [
                  styles.sendButton,
                  (!input.trim() || typing) && styles.sendButtonDisabled,
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Send message"
              >
                <ArrowUp
                  size={17}
                  color={!input.trim() || typing ? colors.faint : colors.dark}
                  strokeWidth={2.4}
                />
              </Pressable>
            </View>
          </View>
        </View>
        <Txt style={styles.disclaimer}>
          Luma can make mistakes. Your data is stored on this device.
        </Txt>
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  keyboardAvoider: {
    flex: 1,
  },
  header: {
    width: '100%',
    maxWidth: 780,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 7,
    paddingBottom: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  headerIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  menuButton: {
    width: 32,
    height: 32,
    borderRadius: 7,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 1,
  },
  headerText: {
    gap: 1,
  },
  botName: {
    fontFamily: fonts.semi,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.2,
    color: colors.ink,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  onlineDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.lime,
  },
  statusText: {
    fontFamily: fonts.mono,
    fontSize: 7.5,
    letterSpacing: 0.3,
    color: colors.muted,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chat: {
    flex: 1,
  },
  chatContent: {
    width: '100%',
    maxWidth: 780,
    alignSelf: 'center',
    paddingHorizontal: 17,
    paddingTop: 12,
    paddingBottom: 8,
  },
  chatIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 17,
  },
  dateLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 0.8,
    color: colors.faint,
  },
  introLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.line,
  },
  assistantRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 22,
  },
  assistantRail: {
    paddingTop: 1,
  },
  assistantContent: {
    flex: 1,
    gap: 5,
  },
  assistantLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 1.15,
    textTransform: 'uppercase',
    color: colors.lime,
  },
  assistantText: {
    fontFamily: fonts.sans,
    fontSize: 13.8,
    lineHeight: 21,
    letterSpacing: -0.1,
    color: colors.inkSoft,
    maxWidth: '97%',
  },
  userRow: {
    justifyContent: 'flex-end',
    flexDirection: 'row',
    marginBottom: 20,
  },
  userBubble: {
    maxWidth: '84%',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.white,
    borderRadius: 12,
    borderBottomRightRadius: 4,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  userText: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.dark,
  },
  voiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  voiceBadgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 7,
    letterSpacing: 0.75,
    color: colors.muted,
  },
  receipts: {
    marginTop: 7,
    gap: 6,
  },
  receipt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: colors.surface,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 9,
  },
  receiptIcon: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptText: {
    flex: 1,
    gap: 1,
  },
  receiptLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 7.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  receiptDetail: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 15,
    color: colors.ink,
  },
  contextPanel: {
    backgroundColor: colors.surface,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginLeft: 32,
    marginBottom: 18,
    gap: 8,
  },
  contextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  contextLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 0.85,
    textTransform: 'uppercase',
    color: colors.inkSoft,
  },
  contextCount: {
    fontFamily: fonts.mono,
    fontSize: 7.5,
    letterSpacing: 0.4,
    color: colors.faint,
  },
  contextDivider: {
    height: 1,
    backgroundColor: colors.line,
  },
  contextLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  contextDot: {
    width: 4,
    height: 4,
    borderRadius: 1,
  },
  contextText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.inkSoft,
  },
  promptSection: {
    marginLeft: 32,
    marginBottom: 20,
  },
  promptLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: colors.faint,
    marginBottom: 8,
  },
  promptGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  promptCard: {
    width: '48.7%',
    minHeight: 45,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  promptText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 16,
    color: colors.inkSoft,
  },
  pressed: {
    opacity: 0.62,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 20,
  },
  typingDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.inkSoft,
  },
  typingText: {
    marginLeft: 6,
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.5,
    color: colors.faint,
  },
  bottomSpacer: {
    height: 8,
  },
  quickScroll: {
    flexGrow: 0,
    maxHeight: 40,
  },
  quickRow: {
    paddingHorizontal: 17,
    paddingVertical: 6,
    gap: 6,
  },
  quickChip: {
    height: 28,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChipText: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.muted,
  },
  composerWrap: {
    width: '100%',
    maxWidth: 780,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingTop: 5,
    backgroundColor: colors.bg,
  },
  composer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 8,
  },
  input: {
    minHeight: 38,
    maxHeight: 96,
    fontFamily: fonts.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.ink,
    paddingTop: Platform.OS === 'web' ? 8 : 5,
    paddingBottom: Platform.OS === 'web' ? 8 : 5,
  },
  composerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 5,
  },
  composerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  micButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButtonActive: {
    backgroundColor: colors.lime,
    borderColor: colors.lime,
  },
  voiceBanner: {
    marginBottom: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 4,
  },
  voiceBannerError: {
    borderColor: 'rgba(255,107,87,0.35)',
    backgroundColor: colors.dangerSoft,
  },
  voiceBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  voiceDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  voiceLabel: {
    flex: 1,
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: colors.inkSoft,
  },
  voiceClose: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceTranscript: {
    fontFamily: fonts.sans,
    fontSize: 11.5,
    lineHeight: 16,
    color: colors.ink,
  },
  voiceHint: {
    fontFamily: fonts.sans,
    fontSize: 10,
    lineHeight: 14,
    color: colors.muted,
  },
  voiceError: {
    fontFamily: fonts.sans,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.danger,
  },
  modelPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 26,
    paddingHorizontal: 7,
    borderRadius: 5,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
  },
  modelPickerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.green,
  },
  modelPickerText: {
    fontFamily: fonts.monoMedium,
    fontSize: 7.5,
    letterSpacing: 0.5,
    color: colors.muted,
  },
  modelPickerChevron: {
    fontFamily: fonts.mono,
    fontSize: 10,
    lineHeight: 11,
    color: colors.faint,
    marginTop: -2,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.surfaceStrong,
  },
  disclaimer: {
    textAlign: 'center',
    fontFamily: fonts.mono,
    fontSize: 7.5,
    letterSpacing: 0.25,
    lineHeight: 11,
    color: colors.faint,
    marginTop: 6,
    marginBottom: 2,
  },
});
