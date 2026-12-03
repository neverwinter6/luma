import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Clock3,
  MapPin,
  Menu,
  Play,
  Settings2,
  Sparkles,
} from 'lucide-react-native';
import { format } from 'date-fns';
import type { Task } from '../types';
import { useAppStore } from '../store/AppStore';
import { Screen } from '../components/Screen';
import { Txt } from '../components/Txt';
import { Orb } from '../components/Orb';
import { Wordmark } from '../components/Wordmark';
import { TaskRow } from '../components/TaskRow';
import { SectionHeader } from '../components/Buttons';
import { EventCard } from '../components/EventCard';
import type { TabKey } from '../components/TabBar';
import { colors, fonts, radius } from '../theme';
import {
  formatFullDate,
  formatTime,
  getGreeting,
  getRelativeDayLabel,
  isEventOnDay,
  readableUpNext,
  toDateKey,
  formatDuration,
} from '../lib/dates';
import { useNow } from '../lib/useNow';

type Props = {
  onNavigate: (tab: TabKey) => void;
  onOpenSettings: () => void;
  onOpenMenu?: () => void;
  onEditTask: (task: Task) => void;
  onStartFocus: () => void;
};

export function TodayScreen({
  onNavigate,
  onOpenSettings,
  onOpenMenu,
  onEditTask,
  onStartFocus,
}: Props) {
  const { data, profile, toggleTask } = useAppStore();
  const now = useNow();
  const today = toDateKey(now);

  const openToday = useMemo(() => {
    const open = data.tasks.filter((task) => !task.done && task.dueDate === today);
    return open.sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 } as const;
      return order[a.priority] - order[b.priority] || (a.time ?? '99').localeCompare(b.time ?? '99');
    });
  }, [data.tasks, today]);

  const todayEvents = useMemo(
    () => data.events.filter((event) => isEventOnDay(event.start, today)),
    [data.events, today],
  );

  const doneToday = data.tasks.filter((task) => task.done && task.dueDate === today).length;
  const nextEvent =
    data.events
      .filter((event) => new Date(event.end) > now)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())[0] ?? null;
  const nextIsToday = nextEvent ? isEventOnDay(nextEvent.start, today) : false;
  const primary = openToday[0];
  const firstName = profile.name.trim().split(/\s+/)[0] || 'there';
  const initials = profile.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const afterHours = now.getHours() >= 18;
  const brief =
    afterHours && nextEvent
      ? `The day is winding down. ${openToday.length ? `${openToday.length} open task${openToday.length === 1 ? '' : 's'} can wait until tomorrow.` : 'You made it through your list.'} ${nextIsToday ? `${nextEvent.title} is ${readableUpNext(nextEvent.start, now)}.` : `Tomorrow starts with ${nextEvent.title} at ${formatTime(format(new Date(nextEvent.start), 'HH:mm'))}.`} Let today end here.`
      : afterHours
        ? `The day is winding down. ${openToday.length ? `${openToday.length} open task${openToday.length === 1 ? '' : 's'} can wait.` : 'Your list is clear.'} You did enough for today.`
        : nextEvent
          ? `${primary ? `Give “${primary.title}” your best hour.` : 'Your list is clear.'} ${nextIsToday ? `${nextEvent.title} is ${readableUpNext(nextEvent.start, now)}.` : `Tomorrow starts with ${nextEvent.title} at ${formatTime(format(new Date(nextEvent.start), 'HH:mm'))}.`} ${openToday.length > 1 ? 'Everything else can wait.' : 'Leave a little room to breathe.'}`
          : primary
            ? `${primary.title} is the one I'd protect time for. Your calendar is clear from here — use that.`
            : 'You are clear for the day. Leave room for something unexpected.';

  const nextDayLabel = nextEvent
    ? `${nextIsToday ? 'Today' : getRelativeDayLabel(toDateKey(new Date(nextEvent.start)), now)} · ${readableUpNext(nextEvent.start, now)}`
    : '';

  const stats = [
    { label: 'Open tasks', value: String(openToday.length).padStart(2, '0') },
    { label: 'Events', value: String(todayEvents.length).padStart(2, '0') },
    { label: 'Done', value: String(doneToday).padStart(2, '0') },
  ];

  return (
    <Screen contentContainerStyle={styles.content}>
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
        <View style={styles.headerActions}>
          <Pressable
            onPress={onOpenSettings}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            accessibilityLabel="Open settings"
          >
            <Settings2 size={17} color={colors.inkSoft} strokeWidth={1.8} />
          </Pressable>
          <Pressable
            onPress={onOpenSettings}
            style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
            accessibilityLabel="Open profile and settings"
          >
            <Txt style={styles.avatarText}>{initials || 'A'}</Txt>
          </Pressable>
        </View>
      </View>

      <View style={styles.intro}>
        <Txt style={styles.dateLabel}>{formatFullDate(now).toUpperCase()}</Txt>
        <Txt style={styles.greeting}>
          {getGreeting(now)}, {firstName}.
        </Txt>
      </View>

      <View style={styles.stats}>
        {stats.map((stat, index) => (
          <View
            key={stat.label}
            style={[styles.statCell, index !== stats.length - 1 && styles.statCellBorder]}
          >
            <Txt style={styles.statValue}>{stat.value}</Txt>
            <Txt style={styles.statLabel}>{stat.label}</Txt>
          </View>
        ))}
      </View>

      <View style={styles.briefCard}>
        <View style={styles.briefAccent} />
        <View style={styles.briefTop}>
          <View style={styles.briefLabelRow}>
            <Orb size={22} />
            <Txt style={styles.briefLabel}>Luma brief</Txt>
          </View>
          <View style={styles.livePill}>
            <View style={styles.livePillDot} />
            <Txt style={styles.livePillText}>Live</Txt>
          </View>
        </View>
        <Txt style={styles.briefText}>{brief}</Txt>
        <View style={styles.briefFooter}>
          <Pressable
            onPress={() => onNavigate('assistant')}
            style={({ pressed }) => [styles.askButton, pressed && styles.pressed]}
          >
            <Txt style={styles.askButtonText}>Ask Luma</Txt>
            <ArrowUpRight size={14} color={colors.dark} strokeWidth={2.2} />
          </Pressable>
          <Txt style={styles.briefMeta}>{openToday.length} open loops</Txt>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Up next"
          action="Calendar"
          onAction={() => onNavigate('calendar')}
        />
        {nextEvent ? (
          <Pressable
            onPress={() => onNavigate('calendar')}
            style={({ pressed }) => [styles.nextCard, pressed && styles.pressed]}
          >
            <View style={styles.nextTime}>
              <Txt style={styles.nextHour}>{format(new Date(nextEvent.start), 'h:mm')}</Txt>
              <Txt style={styles.nextPeriod}>{format(new Date(nextEvent.start), 'a')}</Txt>
            </View>
            <View style={styles.nextContent}>
              <Txt style={styles.nextEyebrow}>{nextDayLabel}</Txt>
              <Txt style={styles.nextTitle} numberOfLines={1}>
                {nextEvent.title}
              </Txt>
              <View style={styles.nextMetaRow}>
                <Clock3 size={10} color={colors.faint} strokeWidth={1.9} />
                <Txt style={styles.nextMeta}>
                  {formatDuration(nextEvent.start, nextEvent.end)}
                </Txt>
                {nextEvent.location ? (
                  <>
                    <Txt style={styles.nextMeta}>·</Txt>
                    <MapPin size={10} color={colors.faint} strokeWidth={1.9} />
                    <Txt style={styles.nextMeta} numberOfLines={1}>
                      {nextEvent.location}
                    </Txt>
                  </>
                ) : null}
              </View>
            </View>
            <View style={styles.nextArrow}>
              <ChevronRight size={15} color={colors.ink} strokeWidth={2} />
            </View>
          </Pressable>
        ) : (
          <View style={styles.emptyNext}>
            <CalendarDays size={16} color={colors.faint} strokeWidth={1.8} />
            <Txt style={styles.emptyNextText}>No events scheduled.</Txt>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Today's focus"
          action={openToday.length > 3 ? 'All tasks' : undefined}
          onAction={() => onNavigate('tasks')}
          count={openToday.length}
        />
        <View style={styles.taskCard}>
          {openToday.length ? (
            openToday.slice(0, 3).map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onToggle={() => toggleTask(task.id)}
                onPress={() => onEditTask(task)}
              />
            ))
          ) : (
            <View style={styles.allDone}>
              <View style={styles.allDoneIcon}>
                <Sparkles size={15} color={colors.lime} strokeWidth={2} />
              </View>
              <View style={styles.allDoneText}>
                <Txt style={styles.allDoneTitle}>Today's list is clear.</Txt>
                <Txt style={styles.allDoneSub}>
                  Take the win — or make room for one more meaningful thing.
                </Txt>
              </View>
            </View>
          )}
        </View>
      </View>

      <Pressable
        onPress={onStartFocus}
        style={({ pressed }) => [styles.focusCard, pressed && styles.pressed]}
      >
        <View style={styles.focusMetric}>
          <Txt style={styles.focusTime}>25:00</Txt>
          <Txt style={styles.focusUnit}>MIN</Txt>
        </View>
        <View style={styles.focusText}>
          <Txt style={styles.focusTitle}>Start a focus session</Txt>
          <Txt style={styles.focusSub}>One thing. No tabs. No noise.</Txt>
        </View>
        <View style={styles.playButton}>
          <Play size={14} color={colors.dark} fill={colors.dark} strokeWidth={0} />
        </View>
      </Pressable>

      {todayEvents.length ? (
        <View style={styles.section}>
          <SectionHeader title="Schedule" count={todayEvents.length} />
          <View style={styles.eventList}>
            {todayEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                dimmed={new Date(event.end) < now}
                onPress={() => onNavigate('calendar')}
                compact
              />
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.footerDot} />
        <Txt style={styles.footerText}>ON-DEVICE · PRIVATE · SAVED LOCALLY</Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 10,
  },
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.monoMedium,
    fontSize: 10.5,
    color: colors.ink,
    letterSpacing: 0.4,
  },
  pressed: {
    opacity: 0.62,
    transform: [{ scale: 0.995 }],
  },
  intro: {
    marginTop: 28,
    gap: 8,
  },
  dateLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    lineHeight: 14,
    letterSpacing: 1.3,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  greeting: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.5,
    color: colors.ink,
  },
  stats: {
    marginTop: 20,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    overflow: 'hidden',
  },
  statCell: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 13,
    gap: 1,
  },
  statCellBorder: {
    borderRightWidth: 1,
    borderRightColor: colors.line,
  },
  statValue: {
    fontFamily: fonts.display,
    fontSize: 21,
    lineHeight: 24,
    letterSpacing: -0.7,
    color: colors.ink,
  },
  statLabel: {
    fontFamily: fonts.mono,
    fontSize: 8.5,
    lineHeight: 12,
    letterSpacing: 0.35,
    textTransform: 'uppercase',
    color: colors.faint,
  },
  briefCard: {
    marginTop: 14,
    borderRadius: 14,
    padding: 17,
    paddingLeft: 20,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  briefAccent: {
    position: 'absolute',
    left: 0,
    top: 17,
    bottom: 17,
    width: 3,
    backgroundColor: colors.lime,
  },
  briefTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  briefLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  briefLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.lime,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  livePillDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.green,
  },
  livePillText: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.62)',
  },
  briefText: {
    marginTop: 14,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 25,
    letterSpacing: -0.3,
    color: '#F4F4EE',
  },
  briefFooter: {
    marginTop: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  askButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.white,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 34,
  },
  askButtonText: {
    fontFamily: fonts.semi,
    fontSize: 12,
    color: colors.dark,
  },
  briefMeta: {
    fontFamily: fonts.mono,
    fontSize: 8.5,
    letterSpacing: 0.3,
    color: 'rgba(255,255,255,0.42)',
    textTransform: 'uppercase',
  },
  section: {
    marginTop: 24,
  },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 13,
    gap: 13,
  },
  nextTime: {
    width: 48,
    minHeight: 47,
    borderRadius: 8,
    backgroundColor: colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextHour: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    lineHeight: 16,
    color: colors.lime,
  },
  nextPeriod: {
    fontFamily: fonts.mono,
    fontSize: 8,
    lineHeight: 11,
    letterSpacing: 0.6,
    color: colors.limeDeep,
    textTransform: 'uppercase',
  },
  nextContent: {
    flex: 1,
    gap: 3,
  },
  nextEyebrow: {
    fontFamily: fonts.mono,
    fontSize: 8,
    lineHeight: 11,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  nextTitle: {
    fontFamily: fonts.semi,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.3,
    color: colors.ink,
  },
  nextMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nextMeta: {
    fontFamily: fonts.mono,
    fontSize: 8.5,
    color: colors.faint,
    flexShrink: 1,
  },
  nextArrow: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 16,
  },
  emptyNextText: {
    fontFamily: fonts.sans,
    fontSize: 12.5,
    color: colors.muted,
  },
  taskCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 2,
  },
  allDone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 16,
  },
  allDoneIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.line,
  },
  allDoneText: {
    flex: 1,
    gap: 2,
  },
  allDoneTitle: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.ink,
  },
  allDoneSub: {
    fontFamily: fonts.sans,
    fontSize: 11,
    lineHeight: 16,
    color: colors.muted,
  },
  focusCard: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 14,
    gap: 13,
  },
  focusMetric: {
    width: 64,
    gap: 0,
  },
  focusTime: {
    fontFamily: fonts.display,
    fontSize: 21,
    lineHeight: 24,
    letterSpacing: -0.8,
    color: colors.lime,
  },
  focusUnit: {
    fontFamily: fonts.monoMedium,
    fontSize: 7.5,
    letterSpacing: 1.4,
    color: 'rgba(255,255,255,0.42)',
  },
  focusText: {
    flex: 1,
    gap: 2,
  },
  focusTitle: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.white,
  },
  focusSub: {
    fontFamily: fonts.sans,
    fontSize: 10.5,
    lineHeight: 15,
    color: 'rgba(255,255,255,0.46)',
  },
  playButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventList: {
    marginTop: 1,
  },
  footer: {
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
  footerText: {
    fontFamily: fonts.mono,
    fontSize: 8,
    letterSpacing: 0.9,
    color: colors.faint,
  },
});
