import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { differenceInCalendarDays } from 'date-fns';
import type { Task } from '../types';
import { colors, fonts, priorityColor, projectColor } from '../theme';
import { CheckCircle } from './Buttons';
import { Txt } from './Txt';
import { fromDateKey, getTaskDueLabel } from '../lib/dates';

type Props = {
  task: Task;
  onToggle: () => void;
  onPress?: () => void;
  showProject?: boolean;
};

export function TaskRow({ task, onToggle, onPress, showProject = true }: Props) {
  const dueLabel = getTaskDueLabel(task);
  const isOverdue =
    !task.done &&
    !!task.dueDate &&
    differenceInCalendarDays(fromDateKey(task.dueDate), new Date()) < 0;

  return (
    <View style={styles.row}>
      <CheckCircle
        checked={task.done}
        onPress={onToggle}
        label={`Mark ${task.title} ${task.done ? 'incomplete' : 'complete'}`}
        priority={task.priority}
      />
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [styles.content, pressed && !!onPress && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={task.title}
      >
        <Txt
          style={[styles.title, task.done && styles.titleDone]}
          numberOfLines={2}
        >
          {task.title}
        </Txt>
        <View style={styles.metaRow}>
          {showProject ? (
            <>
              <View style={[styles.projectDot, { backgroundColor: projectColor(task.project) }]} />
              <Txt style={styles.meta}>{task.project}</Txt>
              <View style={styles.dotSeparator} />
            </>
          ) : null}
          <Txt style={[styles.meta, isOverdue && styles.overdue]}>{dueLabel}</Txt>
          {task.priority === 'high' && !task.done ? (
            <>
              <View style={styles.dotSeparator} />
              <View style={[styles.priorityDot, { backgroundColor: priorityColor('high') }]} />
              <Txt style={styles.meta}>High</Txt>
            </>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingVertical: 13,
    paddingHorizontal: 1,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  content: {
    flex: 1,
    gap: 4,
    paddingTop: 1,
  },
  pressed: {
    opacity: 0.65,
  },
  title: {
    fontFamily: fonts.medium,
    fontSize: 13.8,
    lineHeight: 19,
    color: colors.ink,
    letterSpacing: -0.25,
  },
  titleDone: {
    color: colors.faint,
    textDecorationLine: 'line-through',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  projectDot: {
    width: 5,
    height: 5,
    borderRadius: 1.5,
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: 9.3,
    lineHeight: 14,
    letterSpacing: 0.1,
    color: colors.muted,
  },
  overdue: {
    color: colors.danger,
  },
  dotSeparator: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.faint,
    marginHorizontal: 2,
  },
  priorityDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
});
