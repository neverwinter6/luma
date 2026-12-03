import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CalendarDays, House, ListTodo, Sparkles } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import { Txt } from './Txt';

export type TabKey = 'today' | 'tasks' | 'calendar' | 'assistant';

const TABS: Array<{ key: TabKey; label: string; icon: typeof House }> = [
  { key: 'today', label: 'Today', icon: House },
  { key: 'tasks', label: 'Tasks', icon: ListTodo },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays },
  { key: 'assistant', label: 'Luma', icon: Sparkles },
];

type Props = {
  active: TabKey;
  onChange: (tab: TabKey) => void;
};

export function TabBar({ active, onChange }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.inner}>
        {TABS.map((tab) => {
          const isActive = active === tab.key;
          const Icon = tab.icon;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
              onPress={() => onChange(tab.key)}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
                <Icon
                  size={18}
                  color={isActive ? colors.lime : colors.faint}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
              </View>
              <Txt style={[styles.label, isActive && styles.labelActive]}>{tab.label}</Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 7,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 2,
  },
  pressed: {
    opacity: 0.6,
  },
  iconWrap: {
    width: 44,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.limeSoft,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 10,
    letterSpacing: 0.1,
    lineHeight: 13,
    color: colors.faint,
  },
  labelActive: {
    fontFamily: fonts.semi,
    color: colors.ink,
  },
});
