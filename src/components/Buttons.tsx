import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { Check, Plus } from 'lucide-react-native';
import { colors, fonts, radius } from '../theme';
import { Txt } from './Txt';

export function IconButton({
  onPress,
  children,
  variant = 'plain',
  size = 38,
  accessibilityLabel,
  style,
}: {
  onPress: () => void;
  children: React.ReactNode;
  variant?: 'plain' | 'dark' | 'lime';
  size?: number;
  accessibilityLabel: string;
  style?: ViewStyle;
}) {
  const backgroundColor =
    variant === 'dark' ? colors.dark : variant === 'lime' ? colors.lime : colors.surface;
  const borderColor =
    variant === 'dark' ? colors.dark : variant === 'lime' ? colors.lime : colors.line;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor,
          borderColor,
        },
        pressed && styles.pressed,
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

export function AddButton({ onPress, label = 'Add' }: { onPress: () => void; label?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
    >
      <Plus size={15} color={colors.white} strokeWidth={2.2} />
      <Txt style={styles.addLabel}>{label}</Txt>
    </Pressable>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  tone = 'dark',
  disabled = false,
  full = true,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  tone?: 'dark' | 'lime' | 'light';
  disabled?: boolean;
  full?: boolean;
}) {
  const bg = disabled
    ? colors.surfaceStrong
    : tone === 'dark'
      ? colors.ink
      : tone === 'lime'
        ? colors.lime
        : colors.surfaceAlt;
  const fg = disabled ? colors.faint : tone === 'light' ? colors.ink : colors.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.primary,
        full && styles.full,
        { backgroundColor: bg },
        tone === 'light' && !disabled && styles.lightBorder,
        pressed && !disabled && styles.pressed,
      ]}
    >
      {icon}
      <Txt style={[styles.primaryLabel, { color: fg }]}>{label}</Txt>
    </Pressable>
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
  tone = 'default',
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'default' | 'dark';
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && (tone === 'dark' ? styles.chipSelectedOrange : styles.chipSelected),
        pressed && onPress ? styles.pressed : null,
      ]}
    >
      <Txt
        style={[
          styles.chipLabel,
          selected &&
            (tone === 'dark' ? styles.chipLabelSelected : styles.chipLabelSelectedDark),
        ]}
      >
        {label}
      </Txt>
    </Pressable>
  );
}

export function CheckCircle({
  checked,
  onPress,
  size = 23,
  label,
  priority = 'medium',
}: {
  checked: boolean;
  onPress: () => void;
  size?: number;
  label: string;
  priority?: 'low' | 'medium' | 'high';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      hitSlop={10}
      style={({ pressed }) => [
        styles.check,
        {
          width: size,
          height: size,
          borderRadius: 6,
          borderColor: checked
            ? colors.lime
            : priority === 'high'
              ? '#E7B8AF'
              : colors.lineStrong,
          backgroundColor: checked ? colors.lime : colors.surface,
        },
        pressed && styles.pressed,
      ]}
    >
      {checked ? <Check size={size * 0.6} color={colors.white} strokeWidth={2.6} /> : null}
    </Pressable>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
  count,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  count?: string | number;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <Txt style={styles.sectionTitle}>{title}</Txt>
        {count !== undefined ? <Txt style={styles.sectionCount}>{count}</Txt> : null}
      </View>
      {action && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [styles.sectionAction, pressed && styles.pressed]}
        >
          <Txt style={styles.sectionActionLabel}>{action}</Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.62,
    transform: [{ scale: 0.99 }],
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.lime,
    borderRadius: 9,
    paddingHorizontal: 13,
    height: 36,
  },
  addLabel: {
    fontFamily: fonts.semi,
    fontSize: 12.5,
    color: colors.white,
  },
  primary: {
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
  },
  full: {
    width: '100%',
  },
  lightBorder: {
    borderWidth: 1,
    borderColor: colors.line,
  },
  primaryLabel: {
    fontFamily: fonts.semi,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  chip: {
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipSelectedOrange: {
    backgroundColor: colors.lime,
    borderColor: colors.lime,
  },
  chipLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.muted,
  },
  chipLabelSelectedDark: {
    color: colors.white,
    fontFamily: fonts.semi,
  },
  chipLabelSelected: {
    color: colors.white,
    fontFamily: fonts.semi,
  },
  check: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    minHeight: 18,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    lineHeight: 14,
    letterSpacing: 1.15,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  sectionCount: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.faint,
  },
  sectionAction: {
    paddingVertical: 3,
    paddingLeft: 12,
  },
  sectionActionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 0.65,
    textTransform: 'uppercase',
    color: colors.inkSoft,
  },
});
