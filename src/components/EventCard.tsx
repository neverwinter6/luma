import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { format } from 'date-fns';
import { MapPin } from 'lucide-react-native';
import type { CalendarEvent } from '../types';
import { categoryColor, colors, fonts } from '../theme';
import { formatDuration } from '../lib/dates';
import { Txt } from './Txt';

type Props = {
  event: CalendarEvent;
  onPress?: () => void;
  dimmed?: boolean;
  compact?: boolean;
};

export function EventCard({ event, onPress, dimmed = false, compact = false }: Props) {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const accent = categoryColor(event.category);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && !!onPress && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${format(start, 'h:mm a')} to ${format(end, 'h:mm a')}`}
    >
      <View style={styles.timeColumn}>
        <Txt style={styles.time}>{format(start, 'h:mm')}</Txt>
        <Txt style={styles.period}>{format(start, 'a')}</Txt>
      </View>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.line },
          compact && styles.cardCompact,
          dimmed && styles.dimmed,
        ]}
      >
        <View style={[styles.accent, { backgroundColor: accent }]} />
        <View style={styles.cardContent}>
          <Txt style={styles.title} numberOfLines={1}>
            {event.title}
          </Txt>
          <View style={styles.metaRow}>
            <Txt style={styles.meta}>{formatDuration(event.start, event.end)}</Txt>
            {event.location ? (
              <>
                <View style={styles.dot} />
                <MapPin size={10} color={colors.muted} strokeWidth={2} />
                <Txt style={styles.meta} numberOfLines={1}>
                  {event.location}
                </Txt>
              </>
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 11,
    minHeight: 62,
  },
  pressed: {
    opacity: 0.7,
  },
  timeColumn: {
    width: 43,
    paddingTop: 9,
    alignItems: 'flex-end',
  },
  time: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    lineHeight: 15,
    color: colors.ink,
  },
  period: {
    fontFamily: fonts.mono,
    fontSize: 8,
    lineHeight: 11,
    color: colors.faint,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  card: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 8,
  },
  cardCompact: {
    paddingVertical: 9,
  },
  dimmed: {
    opacity: 0.78,
  },
  accent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  cardContent: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fonts.semi,
    fontSize: 13,
    lineHeight: 17,
    color: colors.ink,
    letterSpacing: -0.25,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: 8.8,
    lineHeight: 13,
    color: colors.muted,
    flexShrink: 1,
  },
  dot: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.faint,
    marginHorizontal: 1,
  },
});
