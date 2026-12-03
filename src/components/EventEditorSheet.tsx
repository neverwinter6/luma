import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import {
  Apple,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Trash2,
} from 'lucide-react-native';
import { differenceInMinutes, format } from 'date-fns';
import type { CalendarEvent, EventCategory } from '../types';
import { BottomSheet } from './BottomSheet';
import { PrimaryButton } from './Buttons';
import { Txt } from './Txt';
import { colors, fonts, radius } from '../theme';
import { addToAppleCalendar, openGoogleCalendar } from '../lib/calendarLinks';
import {
  addDaysKey,
  dateAtTime,
  formatTime,
  fromDateKey,
  toDateKey,
} from '../lib/dates';

type Props = {
  visible: boolean;
  onClose: () => void;
  initialDateKey: string;
  event?: CalendarEvent | null;
  onSave: (input: {
    title: string;
    start: string;
    end: string;
    location?: string;
    category: EventCategory;
  }) => void;
  onDelete?: () => void;
};

const CATEGORY_OPTIONS: Array<{
  key: EventCategory;
  label: string;
  color: string;
  soft: string;
}> = [
  { key: 'meeting', label: 'Meeting', color: colors.blue, soft: colors.blueSoft },
  { key: 'focus', label: 'Focus', color: colors.lime, soft: colors.limeSoft },
  { key: 'personal', label: 'Personal', color: colors.peach, soft: colors.peachSoft },
  { key: 'work', label: 'Work', color: colors.lavender, soft: colors.lavenderSoft },
];

function buildTimeSlots(selected: string): string[] {
  const slots: string[] = [];
  for (let minutes = 7 * 60; minutes <= 21 * 60; minutes += 15) {
    slots.push(
      `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`,
    );
  }
  if (!slots.includes(selected)) slots.push(selected);
  return slots.sort();
}

export function EventEditorSheet({
  visible,
  onClose,
  initialDateKey,
  event,
  onSave,
  onDelete,
}: Props) {
  const [title, setTitle] = useState('');
  const [dateKey, setDateKey] = useState(initialDateKey);
  const [startTime, setStartTime] = useState('10:00');
  const [duration, setDuration] = useState(60);
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<EventCategory>('meeting');
  const [titleFocused, setTitleFocused] = useState(false);
  const [calendarNotice, setCalendarNotice] = useState('');
  const timeScroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (!visible) return;
    setCalendarNotice('');
    if (event) {
      const start = new Date(event.start);
      const end = new Date(event.end);
      setTitle(event.title);
      setDateKey(toDateKey(start));
      setStartTime(format(start, 'HH:mm'));
      setDuration(Math.max(15, differenceInMinutes(end, start)));
      setLocation(event.location ?? '');
      setCategory(event.category);
    } else {
      setTitle('');
      setDateKey(initialDateKey);
      setStartTime('10:00');
      setDuration(60);
      setLocation('');
      setCategory('meeting');
    }
  }, [visible, event, initialDateKey]);

  const slots = buildTimeSlots(startTime);
  const selectedSlotIndex = slots.indexOf(startTime);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      timeScroll.current?.scrollTo({
        x: Math.max(0, selectedSlotIndex * 74 - 60),
        animated: false,
      });
    }, 220);
    return () => clearTimeout(timer);
  }, [visible, selectedSlotIndex]);

  const dayLabel = format(fromDateKey(dateKey), 'EEEE, MMMM d');
  const isToday = dateKey === toDateKey(new Date());
  const isTomorrow = dateKey === addDaysKey(toDateKey(new Date()), 1);

  const save = () => {
    if (!title.trim()) return;
    const start = dateAtTime(dateKey, startTime);
    const end = new Date(start.getTime() + duration * 60_000);
    onSave({
      title: title.trim(),
      start: start.toISOString(),
      end: end.toISOString(),
      location: location.trim() || undefined,
      category,
    });
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={event ? 'Edit event' : 'New event'}
      subtitle={event ? 'Adjust the details of this block.' : 'Give it a time and make it real.'}
      footer={
        <View style={styles.actions}>
          <PrimaryButton
            label={event ? 'Save changes' : 'Add to calendar'}
            onPress={save}
            disabled={!title.trim()}
          />
          {event && onDelete ? (
            <Pressable
              onPress={() => {
                onDelete();
                onClose();
              }}
              style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
            >
              <Trash2 size={15} color={colors.danger} strokeWidth={1.9} />
              <Txt style={styles.deleteText}>Delete event</Txt>
            </Pressable>
          ) : null}
        </View>
      }
    >
      <View style={styles.field}>
        <Txt variant="eyebrow">Title</Txt>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Coffee with Sam"
          placeholderTextColor={colors.faint}
          style={[styles.titleInput, titleFocused && styles.inputFocused]}
          onFocus={() => setTitleFocused(true)}
          onBlur={() => setTitleFocused(false)}
          returnKeyType="done"
          maxLength={90}
          autoFocus={!event}
        />
      </View>

      <View style={styles.field}>
        <Txt variant="eyebrow">Date</Txt>
        <View style={styles.dateRow}>
          <Pressable
            onPress={() => setDateKey(addDaysKey(dateKey, -1))}
            style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
            accessibilityLabel="Previous day"
          >
            <ChevronLeft size={17} color={colors.inkSoft} strokeWidth={2} />
          </Pressable>
          <View style={styles.dateCenter}>
            <Txt style={styles.dateLabel}>{dayLabel}</Txt>
            <Txt style={styles.dateHint}>
              {isToday ? 'Today' : isTomorrow ? 'Tomorrow' : format(fromDateKey(dateKey), 'yyyy')}
            </Txt>
          </View>
          <Pressable
            onPress={() => setDateKey(addDaysKey(dateKey, 1))}
            style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
            accessibilityLabel="Next day"
          >
            <ChevronRight size={17} color={colors.inkSoft} strokeWidth={2} />
          </Pressable>
        </View>
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => setDateKey(toDateKey(new Date()))}
            style={[styles.quickChip, isToday && styles.quickChipActive]}
          >
            <Txt style={[styles.quickChipText, isToday && styles.quickChipTextActive]}>Today</Txt>
          </Pressable>
          <Pressable
            onPress={() => setDateKey(addDaysKey(toDateKey(new Date()), 1))}
            style={[styles.quickChip, isTomorrow && styles.quickChipActive]}
          >
            <Txt style={[styles.quickChipText, isTomorrow && styles.quickChipTextActive]}>
              Tomorrow
            </Txt>
          </Pressable>
          <Pressable
            onPress={() => setDateKey(addDaysKey(toDateKey(new Date()), 7))}
            style={[styles.quickChip, dateKey === addDaysKey(toDateKey(new Date()), 7) && styles.quickChipActive]}
          >
            <Txt style={styles.quickChipText}>Next week</Txt>
          </Pressable>
        </View>
      </View>

      <View style={styles.field}>
        <View style={styles.fieldLabelRow}>
          <Txt variant="eyebrow">Start time</Txt>
          <View style={styles.inlineIcon}>
            <Clock size={12} color={colors.muted} strokeWidth={1.8} />
            <Txt style={styles.inlineIconText}>{formatTime(startTime)}</Txt>
          </View>
        </View>
        <ScrollView
          ref={timeScroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.timeList}
          keyboardShouldPersistTaps="handled"
        >
          {slots.map((slot) => {
            const active = slot === startTime;
            return (
              <Pressable
                key={slot}
                onPress={() => setStartTime(slot)}
                style={[styles.timeChip, active && styles.timeChipActive]}
              >
                <Txt style={[styles.timeChipText, active && styles.timeChipTextActive]}>
                  {formatTime(slot)}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.field}>
        <Txt variant="eyebrow">Duration</Txt>
        <View style={styles.durationRow}>
          {[30, 45, 60, 90, 120].map((minutes) => {
            const active = duration === minutes;
            return (
              <Pressable
                key={minutes}
                onPress={() => setDuration(minutes)}
                style={[styles.durationChip, active && styles.durationChipActive]}
              >
                <Txt style={[styles.durationText, active && styles.durationTextActive]}>
                  {minutes < 60 ? `${minutes}m` : minutes === 60 ? '1h' : `${minutes / 60}h`}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Txt variant="eyebrow">Category</Txt>
        <View style={styles.categoryRow}>
          {CATEGORY_OPTIONS.map((option) => {
            const active = category === option.key;
            return (
              <Pressable
                key={option.key}
                onPress={() => setCategory(option.key)}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: active ? option.soft : colors.surfaceAlt,
                    borderColor: active ? option.color : 'transparent',
                  },
                ]}
              >
                <View style={[styles.categoryDot, { backgroundColor: option.color }]} />
                <Txt style={styles.categoryText}>{option.label}</Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Txt variant="eyebrow">Location</Txt>
        <View style={styles.locationWrap}>
          <MapPin size={15} color={colors.faint} strokeWidth={1.8} />
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Add a place or link"
            placeholderTextColor={colors.faint}
            style={styles.locationInput}
            returnKeyType="done"
          />
        </View>
      </View>

      {event ? (
        <View style={styles.field}>
          <Txt variant="eyebrow">Link to calendar</Txt>
          <View style={styles.calendarLinks}>
            <Pressable
              onPress={async () => {
                try {
                  await openGoogleCalendar(event);
                } catch {
                  setCalendarNotice('Could not open Google Calendar.');
                }
              }}
              style={({ pressed }) => [styles.calendarLink, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Open in Google Calendar"
            >
              <View style={styles.googleMini}>
                <Txt style={styles.googleMiniText}>G</Txt>
              </View>
              <Txt style={styles.calendarLinkText}>Google Calendar</Txt>
              <ExternalLink size={13} color={colors.muted} strokeWidth={1.8} />
            </Pressable>
            <Pressable
              onPress={async () => {
                try {
                  await addToAppleCalendar(event);
                  setCalendarNotice('Apple Calendar file ready.');
                } catch {
                  setCalendarNotice('Could not create the Apple Calendar file.');
                }
              }}
              style={({ pressed }) => [styles.calendarLink, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Add to Apple Calendar"
            >
              <Apple size={17} color={colors.ink} strokeWidth={1.8} />
              <Txt style={styles.calendarLinkText}>Apple Calendar</Txt>
              <CalendarDays size={13} color={colors.muted} strokeWidth={1.8} />
            </Pressable>
          </View>
          {calendarNotice ? (
            <Txt style={styles.calendarNotice}>{calendarNotice}</Txt>
          ) : (
            <Txt style={styles.calendarNotice}>
              Apple Calendar downloads an .ics file you can open on any device.
            </Txt>
          )}
        </View>
      ) : null}

    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 22,
    gap: 8,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineIconText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 6,
  },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  dateCenter: {
    alignItems: 'center',
    gap: 1,
  },
  dateLabel: {
    fontFamily: fonts.semi,
    fontSize: 13.5,
    color: colors.ink,
  },
  dateHint: {
    fontFamily: fonts.sans,
    fontSize: 10.5,
    color: colors.faint,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 7,
  },
  quickChip: {
    paddingHorizontal: 11,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  quickChipActive: {
    backgroundColor: colors.white,
    borderColor: colors.white,
  },
  quickChipText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.muted,
  },
  quickChipTextActive: {
    color: colors.dark,
    fontFamily: fonts.semi,
  },
  timeList: {
    gap: 7,
    paddingVertical: 2,
  },
  timeChip: {
    height: 35,
    borderRadius: radius.pill,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChipActive: {
    backgroundColor: colors.white,
    borderColor: colors.white,
  },
  timeChipText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.muted,
  },
  timeChipTextActive: {
    color: colors.dark,
    fontFamily: fonts.semi,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 7,
  },
  durationChip: {
    flex: 1,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationChipActive: {
    backgroundColor: colors.lime,
    borderColor: colors.lime,
  },
  durationText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.muted,
  },
  durationTextActive: {
    color: colors.dark,
    fontFamily: fonts.semi,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 6,
  },
  categoryChip: {
    flex: 1,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 5,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryChipActive: {
    borderColor: colors.ink,
  },
  categoryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  categoryText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.inkSoft,
  },
  locationWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 13,
  },
  locationInput: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.ink,
    height: '100%',
  },
  calendarLinks: {
    flexDirection: 'row',
    gap: 7,
  },
  calendarLink: {
    flex: 1,
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  googleMini: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#4285F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleMiniText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: '#4285F4',
  },
  calendarLinkText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.inkSoft,
  },
  calendarNotice: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    lineHeight: 14,
    color: colors.faint,
  },
  actions: {
    marginTop: 4,
    gap: 13,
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
