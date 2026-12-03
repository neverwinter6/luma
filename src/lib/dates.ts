import {
  addDays,
  addMinutes,
  differenceInCalendarDays,
  differenceInMinutes,
  eachDayOfInterval,
  endOfWeek,
  format,
  isSameDay,
  parse,
  startOfDay,
  startOfWeek,
} from 'date-fns';

export const DATE_KEY_FORMAT = 'yyyy-MM-dd';
export const WEEK_STARTS_ON = 1 as const;

export function toDateKey(date: Date): string {
  return format(date, DATE_KEY_FORMAT);
}

export function fromDateKey(key: string): Date {
  return parse(key, DATE_KEY_FORMAT, new Date());
}

export function dateAtTime(dateKey: string, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const date = fromDateKey(dateKey);
  date.setHours(hours, minutes || 0, 0, 0);
  return date;
}

export function nowTime(): string {
  return format(new Date(), 'HH:mm');
}

export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes || 0, 0, 0);
  return format(date, 'h:mm a');
}

export function formatEventTime(startISO: string, endISO: string): string {
  return `${format(new Date(startISO), 'h:mm a')} – ${format(new Date(endISO), 'h:mm a')}`;
}

export function formatDuration(startISO: string, endISO: string): string {
  const mins = Math.max(0, differenceInMinutes(new Date(endISO), new Date(startISO)));
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function formatFullDate(date: Date): string {
  return format(date, 'EEEE, MMMM d');
}

export function formatShortDate(date: Date): string {
  return format(date, 'EEE, MMM d');
}

export function formatMonth(date: Date): string {
  return format(date, 'MMMM yyyy');
}

export function formatWeekdayShort(date: Date): string {
  return format(date, 'EEE').toUpperCase();
}

export function formatDayNumber(date: Date): string {
  return format(date, 'd');
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getRelativeDayLabel(dateKey: string, reference = new Date()): string {
  const diff = differenceInCalendarDays(fromDateKey(dateKey), startOfDay(reference));
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff < 7) return format(fromDateKey(dateKey), 'EEEE');
  return format(fromDateKey(dateKey), 'MMM d');
}

export function getTaskDueLabel(task: { dueDate: string | null; time: string | null }, reference = new Date()): string {
  if (!task.dueDate) return 'No date';
  const day = getRelativeDayLabel(task.dueDate, reference);
  return task.time ? `${day} · ${formatTime(task.time)}` : day;
}

export function getWeekDays(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
  const end = endOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
  return eachDayOfInterval({ start, end });
}

export function getMonthGrid(date: Date): Date[] {
  const start = startOfWeek(new Date(date.getFullYear(), date.getMonth(), 1), {
    weekStartsOn: WEEK_STARTS_ON,
  });
  const end = endOfWeek(new Date(date.getFullYear(), date.getMonth() + 1, 0), {
    weekStartsOn: WEEK_STARTS_ON,
  });
  return eachDayOfInterval({ start, end });
}

export function isTodayKey(dateKey: string): boolean {
  return isSameDay(fromDateKey(dateKey), new Date());
}

export function isEventOnDay(iso: string, dateKey: string): boolean {
  return isSameDay(new Date(iso), fromDateKey(dateKey));
}

export function minutesFromMidnight(iso: string): number {
  const date = new Date(iso);
  return date.getHours() * 60 + date.getMinutes();
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + (minutes || 0);
}

export function minutesToTime(total: number): string {
  const normalized = ((total % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function makeEventISO(dateKey: string, time: string, durationMinutes: number) {
  const start = dateAtTime(dateKey, time);
  const end = addMinutes(start, durationMinutes);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function addDaysKey(dateKey: string, days: number): string {
  return toDateKey(addDays(fromDateKey(dateKey), days));
}

export function readableUpNext(startISO: string, now = new Date()): string {
  const start = new Date(startISO);
  const mins = differenceInMinutes(start, now);
  if (mins <= 0) return 'Now';
  if (mins < 60) return `in ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `in ${hours}h${mins % 60 ? ` ${mins % 60}m` : ''}`;
  const days = Math.ceil(hours / 24);
  return `in ${days} day${days === 1 ? '' : 's'}`;
}
