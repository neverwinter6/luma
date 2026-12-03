import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  ArrowUpRight,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
} from 'lucide-react-native';
import { addDays, differenceInMinutes, format, isSameMonth } from 'date-fns';
import type { CalendarEvent, Task } from '../types';
import { useAppStore } from '../store/AppStore';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { Orb } from '../components/Orb';
import { Wordmark } from '../components/Wordmark';
import { AddButton, CheckCircle, SectionHeader } from '../components/Buttons';
import { EventCard } from '../components/EventCard';
import { EventEditorSheet } from '../components/EventEditorSheet';
import { BottomSheet } from '../components/BottomSheet';
import { colors, fonts, radius } from '../theme';
import {
  formatMonth,
  formatTime,
  getMonthGrid,
  getRelativeDayLabel,
  getWeekDays,
  isEventOnDay,
  toDateKey,
} from '../lib/dates';

type Props = {
  onEditTask: (task: Task) => void;
  onOpenAssistant: () => void;
  onOpenMenu?: () => void;
};

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function CalendarScreen({ onEditTask, onOpenAssistant, onOpenMenu }: Props) {
  const { data, addEvent, updateEvent, deleteEvent, toggleTask, profile } = useAppStore();
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState(() => new Date());
  const [monthOpen, setMonthOpen] = useState(false);
  const [eventSheetOpen, setEventSheetOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const today = toDateKey(new Date());
  const selectedKey = toDateKey(selected);
  const week = getWeekDays(cursor);
  const monthGrid = useMemo(() => getMonthGrid(cursor), [cursor]);

  const dayEvents = useMemo(
    () =>
      data.events
        .filter((event) => isEventOnDay(event.start, selectedKey))
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()),
    [data.events, selectedKey],
  );

  const dayTasks = useMemo(
    () =>
      data.tasks
        .filter((task) => !task.done && task.dueDate === selectedKey)
        .sort((a, b) => {
          const aTime = a.time ? Number(a.time.replace(':', '')) : 9999;
          const bTime = b.time ? Number(b.time.replace(':', '')) : 9999;
          return aTime - bTime;
        }),
    [data.tasks, selectedKey],
  );

  const dayTaskAll = data.tasks.filter((task) => task.dueDate === selectedKey);
  const doneDayTasks = dayTaskAll.filter((task) => task.done);
  const workMinutes = Math.max(
    0,
    Number(profile.workEnd.split(':')[0]) * 60 +
      Number(profile.workEnd.split(':')[1]) -
      (Number(profile.workStart.split(':')[0]) * 60 + Number(profile.workStart.split(':')[1])),
  );
  const busyMinutes = dayEvents.reduce(
    (total, event) => total + Math.max(0, differenceInMinutes(new Date(event.end), new Date(event.start))),
    0,
  );
  const freeMinutes = Math.max(0, workMinutes - busyMinutes);
  const freeLabel =
    freeMinutes >= 60
      ? `${Math.floor(freeMinutes / 60)}h${freeMinutes % 60 ? ` ${freeMinutes % 60}m` : ''}`
      : `${freeMinutes}m`;
  const isSelectedToday = selectedKey === today;

  const openNewEvent = () => {
    setEditingEvent(null);
    setEventSheetOpen(true);
  };

  const openEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setEventSheetOpen(true);
  };

  const goToday = () => {
    const now = new Date();
    setCursor(now);
    setSelected(now);
  };

  const shiftWeek = (direction: number) => {
    const next = addDays(cursor, direction * 7);
    setCursor(next);
    setSelected(next);
  };

  const dayPreview = (day: Date) => {
    const key = toDateKey(day);
    const events = data.events.filter((event) => isEventOnDay(event.start, key));
    const tasks = data.tasks.filter((task) => !task.done && task.dueDate === key);
    return { events: events.length, tasks: tasks.length };
  };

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
        <AddButton onPress={openNewEvent} label="New event" />
      </View>

      <View style={styles.intro}>
        <View style={styles.titleRow}>
          <Txt style={styles.title}>Calendar</Txt>
          <Txt style={styles.dayTotal}>
            {dayEvents.length + dayTasks.length} TODAY
          </Txt>
        </View>
        <Txt style={styles.subtitle}>Your time, in one view.</Txt>
      </View>

      <View style={styles.monthNav}>
        <Pressable
          onPress={() => setMonthOpen(true)}
          style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}
          accessibilityLabel="Open month view"
        >
          <Txt style={styles.monthLabel}>{formatMonth(cursor)}</Txt>
          <ChevronDown size={17} color={colors.muted} strokeWidth={2} />
        </Pressable>
        <View style={styles.weekControls}>
          <Pressable
            onPress={() => shiftWeek(-1)}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}
            accessibilityLabel="Previous week"
          >
            <ChevronLeft size={16} color={colors.inkSoft} strokeWidth={2} />
          </Pressable>
          <Pressable
            onPress={goToday}
            style={({ pressed }) => [styles.todayButton, pressed && styles.pressed]}
          >
            <Txt style={styles.todayButtonText}>Today</Txt>
          </Pressable>
          <Pressable
            onPress={() => shiftWeek(1)}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}
            accessibilityLabel="Next week"
          >
            <ChevronRight size={16} color={colors.inkSoft} strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      <View style={styles.weekStrip}>
        {week.map((day, index) => {
          const key = toDateKey(day);
          const isSelected = key === selectedKey;
          const isToday = key === today;
          const preview = dayPreview(day);
          return (
            <Pressable
              key={key}
              onPress={() => {
                setSelected(day);
                setCursor(day);
              }}
              style={({ pressed }) => [styles.dayCell, pressed && styles.pressed]}
              accessibilityLabel={format(day, 'EEEE, MMMM d')}
            >
              <Txt style={[styles.weekday, isSelected && styles.weekdaySelected]}>
                {WEEKDAYS[index]}
              </Txt>
              <View
                style={[
                  styles.dayCircle,
                  isSelected && styles.dayCircleSelected,
                  isToday && !isSelected && styles.dayCircleToday,
                ]}
              >
                <Txt
                  style={[
                    styles.dayNumber,
                    isSelected && styles.dayNumberSelected,
                  ]}
                >
                  {format(day, 'd')}
                </Txt>
              </View>
              <View style={styles.dotRow}>
                {preview.events ? <View style={[styles.dot, styles.dotEvent]} /> : null}
                {preview.tasks ? <View style={[styles.dot, styles.dotTask]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.dayHeading}>
        <View style={styles.dayHeadingText}>
          <Txt style={styles.dayEyebrow}>
            {isSelectedToday ? 'Today' : getRelativeDayLabel(selectedKey)}
          </Txt>
          <View style={styles.dayTitleRow}>
            <Txt style={styles.dayTitle}>{format(selected, 'EEEE')}</Txt>
            <Txt style={[styles.dayTitle, styles.dayDateSeparator]}>·</Txt>
            <Txt style={[styles.dayTitle, styles.dayDate]}>{format(selected, 'MMM d')}</Txt>
          </View>
        </View>
        <View style={styles.dayCount}>
          <Txt style={styles.dayCountText}>{dayEvents.length + dayTasks.length}</Txt>
        </View>
      </View>

      <View style={styles.agenda}>
        {dayEvents.length ? (
          <View style={styles.eventSection}>
            <SectionHeader title="Schedule" />
            {dayEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                dimmed={new Date(event.end) < new Date() && isSelectedToday}
                onPress={() => openEditEvent(event)}
              />
            ))}
          </View>
        ) : null}

        {dayTasks.length ? (
          <View style={styles.taskSection}>
            <SectionHeader title="Due this day" />
            <View style={styles.taskCard}>
              {dayTasks.map((task) => (
                <View key={task.id} style={styles.dayTaskRow}>
                  <View style={styles.taskTime}>
                    {task.time ? (
                      <>
                        <Txt style={styles.taskTimeText}>{formatTime(task.time).replace(' ', '\n')}</Txt>
                      </>
                    ) : (
                      <Txt style={styles.taskNoTime}>—</Txt>
                    )}
                  </View>
                  <View style={styles.taskBody}>
                    <CheckCircle
                      checked={task.done}
                      onPress={() => toggleTask(task.id)}
                      label={`Complete ${task.title}`}
                      priority={task.priority}
                      size={21}
                    />
                    <Pressable
                      onPress={() => onEditTask(task)}
                      style={({ pressed }) => [styles.taskTextWrap, pressed && styles.pressed]}
                    >
                      <Txt style={styles.taskTitle}>{task.title}</Txt>
                      <Txt style={styles.taskProject}>{task.project}</Txt>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {!dayEvents.length && !dayTasks.length ? (
          <View style={styles.empty}>
            <View style={styles.emptyOrb}>
              <Orb size={44} glow />
            </View>
            <Txt variant="heading" align="center">
              Nothing on the calendar.
            </Txt>
            <Txt variant="body" align="center" color={colors.muted} style={styles.emptySub}>
              {doneDayTasks.length
                ? `${doneDayTasks.length} task${doneDayTasks.length > 1 ? 's' : ''} completed.`
                : 'Add an event or ask Luma to plan the day.'}
            </Txt>
            <Pressable
              onPress={openNewEvent}
              style={({ pressed }) => [styles.emptyAction, pressed && styles.pressed]}
            >
              <CalendarPlus size={15} color={colors.dark} strokeWidth={2} />
              <Txt style={styles.emptyActionText}>Add an event</Txt>
            </Pressable>
          </View>
        ) : null}
      </View>

      {dayEvents.length || dayTasks.length ? (
        <Pressable
          onPress={onOpenAssistant}
          style={({ pressed }) => [styles.insight, pressed && styles.pressed]}
        >
          <Orb size={30} />
          <View style={styles.insightText}>
            <Txt style={styles.insightTitle}>{freeLabel} of open space</Txt>
            <Txt style={styles.insightSub}>Want Luma to shape it around what matters?</Txt>
          </View>
          <View style={styles.insightArrow}>
            <ArrowUpRight size={15} color={colors.dark} strokeWidth={2.1} />
          </View>
        </Pressable>
      ) : null}

      <View style={styles.footerRow}>
        <View style={styles.footerDot} />
        <Txt style={styles.footer}>LOCALLY SAVED · NO CLOUD REQUIRED</Txt>
      </View>

      <BottomSheet
        visible={monthOpen}
        onClose={() => setMonthOpen(false)}
        title={formatMonth(cursor)}
        subtitle="Pick a day to focus on."
        maxHeight="86%"
      >
        <View style={styles.monthControls}>
          <Pressable
            onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            style={({ pressed }) => [styles.monthNavButton, pressed && styles.pressed]}
            accessibilityLabel="Previous month"
          >
            <ChevronLeft size={18} color={colors.inkSoft} strokeWidth={2} />
          </Pressable>
          <Txt style={styles.monthControlLabel}>{format(cursor, 'MMMM yyyy')}</Txt>
          <Pressable
            onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            style={({ pressed }) => [styles.monthNavButton, pressed && styles.pressed]}
            accessibilityLabel="Next month"
          >
            <ChevronRight size={18} color={colors.inkSoft} strokeWidth={2} />
          </Pressable>
        </View>

        <View style={styles.monthWeekdays}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => (
            <Txt key={label} style={styles.monthWeekday}>
              {label}
            </Txt>
          ))}
        </View>

        <View style={styles.monthGrid}>
          {monthGrid.map((day) => {
            const key = toDateKey(day);
            const inMonth = isSameMonth(day, cursor);
            const isSelected = key === selectedKey;
            const isToday = key === today;
            const preview = dayPreview(day);
            return (
              <Pressable
                key={key}
                onPress={() => {
                  setSelected(day);
                  setCursor(day);
                  setMonthOpen(false);
                }}
                style={({ pressed }) => [styles.monthCell, pressed && styles.pressed]}
              >
                <View
                  style={[
                    styles.monthDay,
                    isSelected && styles.monthDaySelected,
                    isToday && !isSelected && styles.monthDayToday,
                  ]}
                >
                  <Txt
                    style={[
                      styles.monthDayText,
                      !inMonth && styles.monthDayOutside,
                      isSelected && styles.monthDayTextSelected,
                    ]}
                  >
                    {format(day, 'd')}
                  </Txt>
                </View>
                <View style={styles.monthDots}>
                  {preview.events + preview.tasks > 0 ? (
                    <View
                      style={[
                        styles.monthDot,
                        { backgroundColor: isSelected ? colors.lime : colors.limeDeep },
                      ]}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => {
            goToday();
            setMonthOpen(false);
          }}
          style={({ pressed }) => [styles.monthTodayButton, pressed && styles.pressed]}
        >
          <Txt style={styles.monthTodayText}>Jump to today</Txt>
        </Pressable>
      </BottomSheet>

      <EventEditorSheet
        visible={eventSheetOpen}
        onClose={() => setEventSheetOpen(false)}
        initialDateKey={selectedKey}
        event={editingEvent}
        onSave={(input) => {
          if (editingEvent) {
            updateEvent(editingEvent.id, input);
          } else {
            addEvent(input);
          }
        }}
        onDelete={
          editingEvent
            ? () => {
                deleteEvent(editingEvent.id);
              }
            : undefined
        }
      />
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
  dayTotal: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    lineHeight: 14,
    letterSpacing: 0.55,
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
  pressed: {
    opacity: 0.62,
    transform: [{ scale: 0.995 }],
  },
  monthNav: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  monthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  monthLabel: {
    fontFamily: fonts.serif,
    fontSize: 21,
    lineHeight: 25,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  weekControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 2,
  },
  navButton: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayButton: {
    height: 26,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayButtonText: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.dark,
  },
  weekStrip: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 10,
    paddingHorizontal: 7,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  weekday: {
    fontFamily: fonts.mono,
    fontSize: 8.5,
    lineHeight: 11,
    color: colors.faint,
  },
  weekdaySelected: {
    color: colors.lime,
    fontFamily: fonts.monoMedium,
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dayCircleSelected: {
    backgroundColor: colors.white,
  },
  dayCircleToday: {
    borderColor: colors.lime,
    backgroundColor: colors.limeSoft,
  },
  dayNumber: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.inkSoft,
  },
  dayNumberSelected: {
    color: colors.dark,
    fontFamily: fonts.monoMedium,
  },
  dotRow: {
    height: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1,
  },
  dotEvent: {
    backgroundColor: colors.lime,
  },
  dotTask: {
    backgroundColor: colors.green,
  },
  dayHeading: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  dayHeadingText: {
    gap: 3,
    flex: 1,
  },
  dayEyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 8.5,
    lineHeight: 13,
    letterSpacing: 1.15,
    textTransform: 'uppercase',
    color: colors.lime,
  },
  dayTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  dayTitle: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.9,
    color: colors.ink,
  },
  dayDateSeparator: {
    fontFamily: fonts.mono,
    fontSize: 20,
    lineHeight: 30,
    color: colors.faint,
    marginHorizontal: 6,
  },
  dayDate: {
    fontFamily: fonts.serifItalic,
    fontSize: 25,
    lineHeight: 30,
    color: colors.muted,
  },
  dayCount: {
    minWidth: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
    marginBottom: 3,
  },
  dayCountText: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    color: colors.dark,
  },
  agenda: {
    marginTop: 17,
  },
  eventSection: {
    marginTop: 2,
  },
  taskSection: {
    marginTop: 17,
  },
  taskCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 13,
    paddingVertical: 2,
  },
  dayTaskRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingVertical: 10,
    gap: 10,
  },
  taskTime: {
    width: 43,
    paddingTop: 4,
    alignItems: 'flex-end',
  },
  taskTimeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    lineHeight: 12,
    color: colors.ink,
    textAlign: 'right',
    textTransform: 'uppercase',
  },
  taskNoTime: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.faint,
  },
  taskBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  taskTextWrap: {
    flex: 1,
    gap: 2,
  },
  taskTitle: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: -0.2,
    color: colors.ink,
  },
  taskProject: {
    fontFamily: fonts.mono,
    fontSize: 8.5,
    color: colors.muted,
  },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 26,
    paddingHorizontal: 24,
  },
  emptyOrb: {
    marginBottom: 13,
  },
  emptySub: {
    marginTop: 5,
    maxWidth: 270,
  },
  emptyAction: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 36,
  },
  emptyActionText: {
    fontFamily: fonts.semi,
    fontSize: 12,
    color: colors.dark,
  },
  insight: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 13,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  insightText: {
    flex: 1,
    gap: 2,
  },
  insightTitle: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 0.45,
    textTransform: 'uppercase',
    color: colors.lime,
  },
  insightSub: {
    fontFamily: fonts.sans,
    fontSize: 11,
    lineHeight: 15,
    color: 'rgba(255,255,255,0.58)',
  },
  insightArrow: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
    marginTop: 26,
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
  footer: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.9,
    color: colors.faint,
  },
  monthControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  monthNavButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthControlLabel: {
    fontFamily: fonts.serif,
    fontSize: 21,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  monthWeekdays: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  monthWeekday: {
    width: '14.2857%',
    textAlign: 'center',
    fontFamily: fonts.mono,
    fontSize: 8.5,
    textTransform: 'uppercase',
    color: colors.faint,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  monthCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 3,
    gap: 1,
  },
  monthDay: {
    width: 32,
    height: 32,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  monthDaySelected: {
    backgroundColor: colors.white,
  },
  monthDayToday: {
    borderColor: colors.lime,
    backgroundColor: colors.limeSoft,
  },
  monthDayText: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    color: colors.inkSoft,
  },
  monthDayOutside: {
    color: colors.faint,
    opacity: 0.5,
  },
  monthDayTextSelected: {
    color: colors.dark,
    fontFamily: fonts.monoMedium,
  },
  monthDots: {
    height: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthDot: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
  },
  monthTodayButton: {
    alignSelf: 'center',
    marginTop: 13,
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTodayText: {
    fontFamily: fonts.semi,
    fontSize: 12,
    color: colors.dark,
  },
});
