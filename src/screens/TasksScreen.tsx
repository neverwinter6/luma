import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ArrowUpRight, Check, Menu, Plus, Inbox } from '../components/icons';
import type { Task } from '../types';
import { useAppStore } from '../store/AppStore';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { Orb } from '../components/Orb';
import { Wordmark } from '../components/Wordmark';
import { TaskRow } from '../components/TaskRow';
import { AddButton } from '../components/Buttons';
import { colors, fonts } from '../theme';
import { fromDateKey, toDateKey } from '../lib/dates';

type Filter = 'all' | 'today' | 'upcoming' | 'done';

const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'done', label: 'Done' },
];

type Props = {
  onOpenAssistant: () => void;
  onOpenMenu?: () => void;
  onCreateTask: () => void;
  onEditTask: (task: Task) => void;
};

export function TasksScreen({
  onOpenAssistant,
  onOpenMenu,
  onCreateTask,
  onEditTask,
}: Props) {
  const { data, toggleTask } = useAppStore();
  const [filter, setFilter] = useState<Filter>('all');
  const today = toDateKey(new Date());

  const grouped = useMemo(() => {
    const open = data.tasks.filter((task) => !task.done);
    const sortTasks = (tasks: Task[]) =>
      [...tasks].sort((a, b) => {
        const order = { high: 0, medium: 1, low: 2 } as const;
        const byPriority = order[a.priority] - order[b.priority];
        if (byPriority !== 0) return byPriority;
        return (a.time ?? '99:99').localeCompare(b.time ?? '99:99');
      });

    return {
      overdue: sortTasks(
        open.filter((task) => task.dueDate && fromDateKey(task.dueDate) < fromDateKey(today)),
      ),
      today: sortTasks(open.filter((task) => task.dueDate === today)),
      upcoming: sortTasks(
        open.filter((task) => task.dueDate && fromDateKey(task.dueDate) > fromDateKey(today)),
      ),
      undated: sortTasks(open.filter((task) => !task.dueDate)),
      done: [...data.tasks]
        .filter((task) => task.done)
        .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    };
  }, [data.tasks, today]);

  const openCount = data.tasks.filter((task) => !task.done).length;
  const doneCount = data.tasks.filter((task) => task.done).length;

  const showGroup = (group: Filter) => filter === 'all' || filter === group;
  const groups: Array<{ key: string; title: string; tasks: Task[] }> = [];

  if (filter === 'done') {
    groups.push({ key: 'done', title: 'Completed', tasks: grouped.done });
  } else {
    if (grouped.overdue.length)
      groups.push({ key: 'overdue', title: 'Overdue', tasks: grouped.overdue });
    if (showGroup('today') && grouped.today.length) {
      groups.push({ key: 'today', title: 'Today', tasks: grouped.today });
    }
    if (showGroup('upcoming') && grouped.upcoming.length) {
      groups.push({ key: 'upcoming', title: 'Upcoming', tasks: grouped.upcoming });
    }
    if (showGroup('upcoming') && grouped.undated.length) {
      groups.push({ key: 'undated', title: 'No date', tasks: grouped.undated });
    }
    if (filter === 'all' && grouped.done.length) {
      groups.push({ key: 'done', title: 'Completed', tasks: grouped.done.slice(0, 3) });
    }
  }

  const visibleCount = groups.reduce((total, group) => total + group.tasks.length, 0);

  return (
    <Screen>
      <View style={styles.topBar}>
        <View style={styles.brandGroup}>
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
          <Wordmark size={24} />
        </View>
        <AddButton onPress={onCreateTask} label="New task" />
      </View>

      <View style={styles.intro}>
        <View style={styles.titleRow}>
          <Txt style={styles.title}>Tasks</Txt>
          <Txt style={styles.openCount}>{String(openCount).padStart(2, '0')} OPEN</Txt>
        </View>
        <Txt style={styles.subtitle}>
          {openCount} open · {doneCount} done · local workspace
        </Txt>
      </View>

      <View style={styles.segmented}>
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={({ pressed }) => [
                styles.segment,
                active && styles.segmentActive,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Txt style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
                {item.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={onOpenAssistant}
        style={({ pressed }) => [styles.capture, pressed && styles.pressed]}
      >
        <Orb size={28} />
        <View style={styles.captureTextWrap}>
          <Txt style={styles.capturePlaceholder}>Capture anything with Luma</Txt>
          <Txt style={styles.captureHint}>NATURAL LANGUAGE · INSTANT</Txt>
        </View>
        <View style={styles.captureAction}>
          <ArrowUpRight size={14} color={colors.dark} strokeWidth={2.1} />
        </View>
      </Pressable>

      {visibleCount === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            {filter === 'done' ? (
              <Check size={20} color={colors.lime} strokeWidth={2.2} />
            ) : (
              <Inbox size={20} color={colors.lime} strokeWidth={1.8} />
            )}
          </View>
          <Txt style={styles.emptyTitle}>
            {filter === 'done' ? 'Nothing finished yet.' : 'Nothing here.'}
          </Txt>
          <Txt style={styles.emptySub}>
            {filter === 'done'
              ? 'Completed tasks will collect here.'
              : 'Tell Luma what needs doing, or add a task.'}
          </Txt>
          {filter !== 'done' ? (
            <Pressable
              onPress={onCreateTask}
              style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}
            >
              <Plus size={14} color={colors.dark} strokeWidth={2.4} />
              <Txt style={styles.emptyButtonLabel}>Add a task</Txt>
            </Pressable>
          ) : null}
        </View>
      ) : (
        groups.map((group) => (
          <View key={group.key} style={styles.group}>
            <View style={styles.groupHeader}>
              <Txt style={styles.groupTitle}>{group.title}</Txt>
              <Txt style={styles.groupCount}>
                {String(group.tasks.length).padStart(2, '0')}
              </Txt>
            </View>
            <View style={styles.groupCard}>
              {group.tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggle={() => toggleTask(task.id)}
                  onPress={() => onEditTask(task)}
                />
              ))}
            </View>
          </View>
        ))
      )}

      <View style={styles.footer}>
        <View style={styles.footerDot} />
        <Txt style={styles.footerText}>ONE LIST · FEWER OPEN LOOPS</Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandGroup: {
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
  },
  intro: {
    marginTop: 27,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 38,
    lineHeight: 41,
    letterSpacing: -1.7,
    color: colors.ink,
  },
  openCount: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    lineHeight: 14,
    letterSpacing: 0.6,
    color: colors.lime,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    lineHeight: 14,
    letterSpacing: 0.25,
    color: colors.muted,
  },
  segmented: {
    marginTop: 20,
    flexDirection: 'row',
    backgroundColor: colors.surfaceStrong,
    borderRadius: 9,
    padding: 3,
    gap: 2,
  },
  segment: {
    flex: 1,
    height: 33,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.white,
  },
  segmentLabel: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.muted,
  },
  segmentLabelActive: {
    fontFamily: fonts.semi,
    color: colors.dark,
  },
  pressed: {
    opacity: 0.62,
    transform: [{ scale: 0.995 }],
  },
  capture: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    paddingHorizontal: 11,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 11,
  },
  captureTextWrap: {
    flex: 1,
    gap: 1,
  },
  capturePlaceholder: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.ink,
  },
  captureHint: {
    fontFamily: fonts.mono,
    fontSize: 7.5,
    letterSpacing: 0.7,
    color: colors.faint,
  },
  captureAction: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: {
    marginTop: 22,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 1,
  },
  groupTitle: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    letterSpacing: 1.15,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  groupCount: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.faint,
  },
  groupCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 1,
  },
  empty: {
    marginTop: 34,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 11,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: fonts.semi,
    fontSize: 19,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  emptySub: {
    marginTop: 6,
    maxWidth: 270,
    textAlign: 'center',
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  emptyButton: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 8,
    backgroundColor: colors.white,
    height: 36,
    paddingHorizontal: 14,
  },
  emptyButtonLabel: {
    fontFamily: fonts.semi,
    fontSize: 12,
    color: colors.dark,
  },
  footer: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerDot: {
    width: 5,
    height: 5,
    borderRadius: 1.5,
    backgroundColor: colors.lime,
  },
  footerText: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.9,
    color: colors.faint,
  },
});
