import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Svg, { Circle } from 'react-native-svg';
import { Play, Pause, RotateCcw, X } from 'lucide-react-native';
import { useAppStore } from '../store/AppStore';
import { Txt } from '../components/Txt';
import { Orb } from '../components/Orb';
import { colors, fonts, radius } from '../theme';
import { toDateKey } from '../lib/dates';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const DURATIONS = [15, 25, 45];

export function FocusModal({ visible, onClose }: Props) {
  const { data } = useAppStore();
  const { width } = useWindowDimensions();
  const [duration, setDuration] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [complete, setComplete] = useState(false);
  const endAtRef = useRef<number | null>(null);

  const today = toDateKey(new Date());
  const priorityTask =
    data.tasks
      .filter((task) => !task.done && task.dueDate === today)
      .sort((a, b) => {
        const order = { high: 0, medium: 1, low: 2 } as const;
        return order[a.priority] - order[b.priority];
      })[0] ?? data.tasks.find((task) => !task.done);

  useEffect(() => {
    if (!visible) {
      setRunning(false);
      return;
    }
    setDuration(25);
    setRemaining(25 * 60);
    setRunning(false);
    setComplete(false);
    endAtRef.current = null;
  }, [visible]);

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      if (!endAtRef.current) return;
      const next = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemaining(next);
      if (next <= 0) {
        setRunning(false);
        setComplete(true);
        endAtRef.current = null;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      }
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [running]);

  const toggleTimer = () => {
    if (remaining <= 0) {
      setRemaining(duration * 60);
      setComplete(false);
      setRunning(false);
      return;
    }
    if (running) {
      if (endAtRef.current) {
        setRemaining(Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000)));
      }
      setRunning(false);
      endAtRef.current = null;
    } else {
      endAtRef.current = Date.now() + remaining * 1000;
      setRunning(true);
      setComplete(false);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
  };

  const selectDuration = (minutes: number) => {
    if (running) return;
    setDuration(minutes);
    setRemaining(minutes * 60);
    setComplete(false);
  };

  const reset = () => {
    setRunning(false);
    setRemaining(duration * 60);
    setComplete(false);
    endAtRef.current = null;
  };

  const size = Math.min(width * 0.7, 292);
  const strokeWidth = 6;
  const radiusValue = size / 2 - strokeWidth;
  const circumference = 2 * Math.PI * radiusValue;
  const progress = duration > 0 ? remaining / (duration * 60) : 0;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const timerLabel = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <View style={styles.headerLabel}>
              <Orb size={22} />
              <Txt style={styles.headerText}>Focus session</Txt>
            </View>
            <Pressable
              onPress={() => {
                setRunning(false);
                onClose();
              }}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
              accessibilityLabel="Close focus session"
            >
              <X size={18} color="rgba(255,255,255,0.7)" strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.center}>
            <View style={{ width: size, height: size }}>
              <Svg width={size} height={size}>
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radiusValue}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                />
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radiusValue}
                  stroke={colors.lime}
                  strokeWidth={strokeWidth}
                  fill="transparent"
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={circumference * (1 - progress)}
                  strokeLinecap="round"
                  rotation={-90}
                  originX={size / 2}
                  originY={size / 2}
                />
              </Svg>
              <View style={styles.timerContent}>
                <Txt style={styles.timer}>{timerLabel}</Txt>
                <Txt style={styles.timerCaption}>
                  {complete ? 'session complete' : running ? 'stay with it' : 'ready when you are'}
                </Txt>
              </View>
            </View>

            <View style={styles.copy}>
              <Txt style={styles.headline}>
                {complete ? 'Nicely done.' : 'Protect this time.'}
              </Txt>
              <Txt style={styles.sub}>
                {complete
                  ? 'One small block, completed. That is how the work gets made.'
                  : priorityTask
                    ? `One thing only: ${priorityTask.title}`
                    : 'One thing only. The rest can wait.'}
              </Txt>
            </View>
          </View>

          <View style={styles.controls}>
            <View style={styles.durationRow}>
              {DURATIONS.map((option) => {
                const active = duration === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => selectDuration(option)}
                    disabled={running}
                    style={[
                      styles.durationChip,
                      active && styles.durationChipActive,
                      running && !active && styles.durationChipDisabled,
                    ]}
                  >
                    <Txt style={[styles.durationText, active && styles.durationTextActive]}>
                      {option} min
                    </Txt>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={toggleTimer}
              style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
            >
              {running ? (
                <Pause size={17} color={colors.dark} fill={colors.dark} strokeWidth={0} />
              ) : (
                <Play
                  size={17}
                  color={colors.dark}
                  fill={colors.dark}
                  strokeWidth={0}
                  style={{ marginLeft: 1 }}
                />
              )}
              <Txt style={styles.primaryText}>
                {complete ? 'Start another' : running ? 'Pause' : remaining < duration * 60 ? 'Resume' : 'Begin focus'}
              </Txt>
            </Pressable>

            <View style={styles.secondaryRow}>
              <Pressable
                onPress={reset}
                style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
              >
                <RotateCcw size={13} color="rgba(255,255,255,0.55)" strokeWidth={1.9} />
                <Txt style={styles.secondaryText}>Reset</Txt>
              </Pressable>
              <Pressable
                onPress={() => {
                  setRunning(false);
                  onClose();
                }}
                style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
              >
                <Txt style={styles.secondaryText}>End session</Txt>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  safe: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  headerLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  headerText: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 1.15,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.55)',
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.62,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 12,
  },
  timerContent: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  timer: {
    fontFamily: fonts.monoMedium,
    fontSize: 62,
    lineHeight: 68,
    letterSpacing: -2.5,
    color: '#F8F6EE',
  },
  timerCaption: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.35)',
  },
  copy: {
    marginTop: 32,
    alignItems: 'center',
    gap: 6,
    maxWidth: 310,
  },
  headline: {
    fontFamily: fonts.display,
    fontSize: 27,
    lineHeight: 32,
    letterSpacing: -0.9,
    color: '#F8F6EE',
  },
  sub: {
    fontFamily: fonts.sans,
    fontSize: 11.5,
    lineHeight: 17,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.44)',
  },
  controls: {
    paddingBottom: 14,
    gap: 16,
  },
  durationRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  durationChip: {
    height: 33,
    paddingHorizontal: 15,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationChipActive: {
    backgroundColor: 'rgba(184,246,93,0.12)',
    borderColor: 'rgba(184,246,93,0.45)',
  },
  durationChipDisabled: {
    opacity: 0.4,
  },
  durationText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: 'rgba(255,255,255,0.46)',
  },
  durationTextActive: {
    color: colors.lime,
    fontFamily: fonts.monoMedium,
  },
  primary: {
    height: 52,
    borderRadius: 9,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.995 }],
  },
  primaryText: {
    fontFamily: fonts.semi,
    fontSize: 14,
    color: colors.dark,
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 26,
  },
  secondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 3,
  },
  secondaryText: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: 'rgba(255,255,255,0.45)',
  },
});
