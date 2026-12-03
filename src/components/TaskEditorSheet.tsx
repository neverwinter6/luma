import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { CalendarDays, Clock, Flag, FolderKanban, Trash2 } from 'lucide-react-native';
import type { Priority, Project, Task } from '../types';
import { BottomSheet } from './BottomSheet';
import { PrimaryButton } from './Buttons';
import { Txt } from './Txt';
import { colors, fonts, priorityColor, projectColor, radius } from '../theme';
import { addDaysKey, formatTime, fromDateKey, getRelativeDayLabel, toDateKey } from '../lib/dates';
import { format } from 'date-fns';

type SaveInput = {
  title: string;
  note?: string;
  project: Project;
  priority: Priority;
  dueDate: string | null;
  time: string | null;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  initialDateKey?: string;
  task?: Task | null;
  onSave: (input: SaveInput) => void;
  onDelete?: () => void;
};

const PROJECTS: Project[] = ['Northwind', 'Studio', 'Meridian', 'Personal', 'General'];
const PRIORITIES: Priority[] = ['low', 'medium', 'high'];

function makeTimeSlots(selected: string | null): string[] {
  const slots: string[] = [];
  for (let minutes = 7 * 60; minutes <= 21 * 60; minutes += 30) {
    slots.push(
      `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`,
    );
  }
  if (selected && !slots.includes(selected)) slots.push(selected);
  return slots.sort();
}

export function TaskEditorSheet({
  visible,
  onClose,
  initialDateKey,
  task,
  onSave,
  onDelete,
}: Props) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [project, setProject] = useState<Project>('General');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const timeScroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (!visible) return;
    if (task) {
      setTitle(task.title);
      setNote(task.note ?? '');
      setProject(task.project);
      setPriority(task.priority);
      setDueDate(task.dueDate);
      setTime(task.time);
    } else {
      setTitle('');
      setNote('');
      setProject('General');
      setPriority('medium');
      setDueDate(initialDateKey ?? toDateKey(new Date()));
      setTime(null);
    }
  }, [visible, task, initialDateKey]);

  const today = toDateKey(new Date());
  const dueDisplay = dueDate ? getRelativeDayLabel(dueDate) : 'No date';
  const slots = makeTimeSlots(time);

  useEffect(() => {
    if (!visible || !time) return;
    const index = slots.indexOf(time);
    const timer = setTimeout(() => {
      timeScroll.current?.scrollTo({ x: Math.max(0, index * 66 - 60), animated: false });
    }, 220);
    return () => clearTimeout(timer);
  }, [visible, time, slots.length]);

  const save = () => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      note: note.trim() || undefined,
      project,
      priority,
      dueDate,
      time: dueDate ? time : null,
    });
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      subtitle={task ? 'Refine the details or move it to another day.' : 'Capture it now. Shape it later.'}
      footer={
        <View style={styles.actions}>
          <PrimaryButton
            label={task ? 'Save changes' : 'Add task'}
            onPress={save}
            disabled={!title.trim()}
            tone="lime"
          />
          {task && onDelete ? (
            <Pressable
              onPress={() => {
                onDelete();
                onClose();
              }}
              style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
            >
              <Trash2 size={15} color={colors.danger} strokeWidth={1.9} />
              <Txt style={styles.deleteText}>Delete task</Txt>
            </Pressable>
          ) : null}
        </View>
      }
    >
      <View style={styles.field}>
        <Txt variant="eyebrow">What needs doing?</Txt>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Review the launch plan"
          placeholderTextColor={colors.faint}
          style={[styles.titleInput, focused && styles.inputFocused]}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus={!task}
          maxLength={120}
          returnKeyType="next"
        />
      </View>

      <View style={styles.field}>
        <Txt variant="eyebrow">Notes</Txt>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Context, links, or the first step"
          placeholderTextColor={colors.faint}
          style={styles.noteInput}
          multiline
          maxLength={400}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <FolderKanban size={13} color={colors.muted} strokeWidth={1.8} />
          <Txt variant="eyebrow">Project</Txt>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          keyboardShouldPersistTaps="handled"
        >
          {PROJECTS.map((option) => {
            const active = project === option;
            return (
              <Pressable
                key={option}
                onPress={() => setProject(option)}
                style={[styles.projectChip, active && styles.projectChipActive]}
              >
                <View style={[styles.projectDot, { backgroundColor: projectColor(option) }]} />
                <Txt style={[styles.projectText, active && styles.projectTextActive]}>
                  {option}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Flag size={13} color={colors.muted} strokeWidth={1.8} />
          <Txt variant="eyebrow">Priority</Txt>
        </View>
        <View style={styles.priorityRow}>
          {PRIORITIES.map((option) => {
            const active = priority === option;
            return (
              <Pressable
                key={option}
                onPress={() => setPriority(option)}
                style={[styles.priorityChip, active && styles.priorityChipActive]}
              >
                <View style={[styles.priorityDot, { backgroundColor: priorityColor(option) }]} />
                <Txt style={[styles.priorityText, active && styles.priorityTextActive]}>
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <CalendarDays size={13} color={colors.muted} strokeWidth={1.8} />
          <Txt variant="eyebrow">Due date</Txt>
          <View style={styles.labelRight}>
            <Txt style={styles.selectedLabel}>
              {dueDate ? format(fromDateKey(dueDate), 'EEE, MMM d') : 'No date'}
            </Txt>
          </View>
        </View>
        <View style={styles.dateChips}>
          <Pressable
            onPress={() => setDueDate(null)}
            style={[styles.dateChip, !dueDate && styles.dateChipActive]}
          >
            <Txt style={[styles.dateChipText, !dueDate && styles.dateChipTextActive]}>No date</Txt>
          </Pressable>
          <Pressable
            onPress={() => setDueDate(today)}
            style={[styles.dateChip, dueDate === today && styles.dateChipActive]}
          >
            <Txt style={[styles.dateChipText, dueDate === today && styles.dateChipTextActive]}>
              Today
            </Txt>
          </Pressable>
          <Pressable
            onPress={() => setDueDate(addDaysKey(today, 1))}
            style={[styles.dateChip, dueDate === addDaysKey(today, 1) && styles.dateChipActive]}
          >
            <Txt
              style={[
                styles.dateChipText,
                dueDate === addDaysKey(today, 1) && styles.dateChipTextActive,
              ]}
            >
              Tomorrow
            </Txt>
          </Pressable>
          <Pressable
            onPress={() => setDueDate(addDaysKey(today, 7))}
            style={[styles.dateChip, dueDate === addDaysKey(today, 7) && styles.dateChipActive]}
          >
            <Txt
              style={[
                styles.dateChipText,
                dueDate === addDaysKey(today, 7) && styles.dateChipTextActive,
              ]}
            >
              Next week
            </Txt>
          </Pressable>
        </View>
        {dueDate ? (
          <View style={styles.dateStepper}>
            <Pressable
              onPress={() => setDueDate(addDaysKey(dueDate, -1))}
              style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}
            >
              <Txt style={styles.stepperText}>−</Txt>
            </Pressable>
            <Txt style={styles.stepperLabel}>{dueDisplay}</Txt>
            <Pressable
              onPress={() => setDueDate(addDaysKey(dueDate, 1))}
              style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}
            >
              <Txt style={styles.stepperText}>+</Txt>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Clock size={13} color={colors.muted} strokeWidth={1.8} />
          <Txt variant="eyebrow">Time</Txt>
          <View style={styles.labelRight}>
            <Txt style={styles.selectedLabel}>{time ? formatTime(time) : 'Optional'}</Txt>
          </View>
        </View>
        <ScrollView
          ref={timeScroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            onPress={() => setTime(null)}
            style={[styles.timeChip, !time && styles.timeChipActive]}
          >
            <Txt style={[styles.timeText, !time && styles.timeTextActive]}>None</Txt>
          </Pressable>
          {slots.map((slot) => {
            const active = slot === time;
            return (
              <Pressable
                key={slot}
                onPress={() => {
                  setTime(slot);
                  if (!dueDate) setDueDate(today);
                }}
                style={[styles.timeChip, active && styles.timeChipActive]}
              >
                <Txt style={[styles.timeText, active && styles.timeTextActive]}>
                  {formatTime(slot)}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 21,
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  labelRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  selectedLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.muted,
  },
  titleInput: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.ink,
  },
  inputFocused: {
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  noteInput: {
    minHeight: 74,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    fontFamily: fonts.sans,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.ink,
  },
  chipRow: {
    gap: 7,
    paddingVertical: 2,
  },
  projectChip: {
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  projectChipActive: {
    backgroundColor: colors.dark,
    borderColor: colors.dark,
  },
  projectDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  projectText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.muted,
  },
  projectTextActive: {
    color: colors.lime,
    fontFamily: fonts.semi,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 7,
  },
  priorityChip: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  priorityChipActive: {
    backgroundColor: colors.limeSoft,
    borderColor: colors.limeDeep,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.muted,
  },
  priorityTextActive: {
    color: colors.ink,
    fontFamily: fonts.semi,
  },
  dateChips: {
    flexDirection: 'row',
    gap: 6,
  },
  dateChip: {
    flex: 1,
    height: 35,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  dateChipActive: {
    backgroundColor: colors.dark,
    borderColor: colors.dark,
  },
  dateChipText: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.muted,
  },
  dateChipTextActive: {
    color: colors.lime,
    fontFamily: fonts.semi,
  },
  dateStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 9,
    marginTop: 2,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingHorizontal: 4,
    height: 30,
  },
  stepperButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperText: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
  },
  stepperLabel: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.muted,
    minWidth: 58,
    textAlign: 'center',
  },
  timeChip: {
    height: 35,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChipActive: {
    backgroundColor: colors.dark,
    borderColor: colors.dark,
  },
  timeText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.muted,
  },
  timeTextActive: {
    color: colors.lime,
    fontFamily: fonts.semi,
  },
  actions: {
    marginTop: 2,
    gap: 13,
  },
  pressed: {
    opacity: 0.62,
  },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  deleteText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.danger,
  },
});
