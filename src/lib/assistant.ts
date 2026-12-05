import { addMinutes, format, isBefore } from 'date-fns';
import type {
  AssistantAction,
  AssistantReply,
  CalendarEvent,
  ChatMessage,
  EventCategory,
  Priority,
  Profile,
  Project,
  Task,
} from '../types';
import {
  addDaysKey,
  dateAtTime,
  formatEventTime,
  formatTime,
  getRelativeDayLabel,
  makeEventISO,
  toDateKey,
} from './dates';

type AssistantContext = {
  tasks: Task[];
  events: CalendarEvent[];
  profile: Profile;
  messages?: ChatMessage[];
};

const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const PROJECTS: Project[] = ['Northwind', 'Studio', 'Meridian', 'Personal', 'General'];
const PRIORITIES: Priority[] = ['low', 'medium', 'high'];
const CATEGORIES: EventCategory[] = ['meeting', 'focus', 'personal', 'work'];

function clampPriority(value: unknown): Priority {
  return PRIORITIES.includes(value as Priority) ? (value as Priority) : 'medium';
}

function clampProject(value: unknown): Project {
  return PROJECTS.includes(value as Project) ? (value as Project) : 'General';
}

function clampCategory(value: unknown): EventCategory {
  return CATEGORIES.includes(value as EventCategory) ? (value as EventCategory) : 'work';
}

function isValidDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function titleCase(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDateExpression(raw: string, now: Date): { key: string; explicit: boolean } {
  const text = raw.toLowerCase();

  if (/\bday after tomorrow\b/.test(text)) {
    return { key: addDaysKey(toDateKey(now), 2), explicit: true };
  }
  if (/\btomorrow\b/.test(text)) {
    return { key: addDaysKey(toDateKey(now), 1), explicit: true };
  }
  if (/\b(today|tonight|this evening|this afternoon|this morning)\b/.test(text)) {
    return { key: toDateKey(now), explicit: true };
  }
  if (/\bnext week\b/.test(text)) {
    return { key: addDaysKey(toDateKey(now), 7), explicit: true };
  }

  const inDays = text.match(/\bin\s+(\d{1,2})\s+days?\b/);
  if (inDays) {
    return { key: addDaysKey(toDateKey(now), Number(inDays[1])), explicit: true };
  }

  const weekdayMatch = text.match(
    /\b(next\s+|this\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/,
  );
  if (weekdayMatch) {
    const target = WEEKDAYS.indexOf(weekdayMatch[2]);
    let delta = (target - now.getDay() + 7) % 7;
    if (weekdayMatch[1]?.trim() === 'next' && delta === 0) delta = 7;
    if (weekdayMatch[1]?.trim() === 'next' && delta < 7) {
      delta = delta === 0 ? 7 : delta;
    }
    return { key: addDaysKey(toDateKey(now), delta), explicit: true };
  }

  const monthFirst = text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/,
  );
  const dayFirst = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/,
  );
  const monthToken = monthFirst?.[1] ?? dayFirst?.[2];
  const dayToken = monthFirst?.[2] ?? dayFirst?.[1];
  if (monthToken && dayToken) {
    const month = MONTHS[monthToken.replace(/\./g, '')];
    if (month !== undefined) {
      let year = now.getFullYear();
      const candidate = new Date(year, month, Number(dayToken), 12, 0, 0, 0);
      if (isBefore(candidate, new Date(year, now.getMonth(), now.getDate(), 0, 0, 0, 0))) {
        year += 1;
      }
      return { key: toDateKey(new Date(year, month, Number(dayToken), 12)), explicit: true };
    }
  }

  return { key: toDateKey(now), explicit: false };
}

type ParsedTime = { time: string; explicit: boolean };

function toTimeString(hours: number, minutes = 0, period?: string): string {
  let h = hours;
  if (period === 'pm' && h < 12) h += 12;
  if (period === 'am' && h === 12) h = 0;
  if (!period && h > 0 && h < 8) h += 12;
  h = Math.min(23, Math.max(0, h));
  const m = Math.min(59, Math.max(0, minutes));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function parseTimeExpression(raw: string, now: Date): ParsedTime {
  const text = raw.toLowerCase();

  const relative = text.match(/\bin\s+(\d{1,2})\s*(minutes?|mins?|hours?|hrs?)\b/);
  if (relative) {
    const amount = Number(relative[1]) * (relative[2].startsWith('h') ? 60 : 1);
    const result = addMinutes(now, amount);
    return { time: format(result, 'HH:mm'), explicit: true };
  }

  const amPm = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (amPm) {
    return {
      time: toTimeString(Number(amPm[1]), Number(amPm[2] ?? 0), amPm[3]),
      explicit: true,
    };
  }

  const contextual = text.match(
    /\b(?:at|by|before|around|from)\s+(\d{1,2})(?::(\d{2}))?(?!\d)/,
  );
  if (contextual) {
    return {
      time: toTimeString(Number(contextual[1]), Number(contextual[2] ?? 0)),
      explicit: true,
    };
  }

  if (/\bnoon\b/.test(text)) return { time: '12:00', explicit: true };
  if (/\bmidnight\b/.test(text)) return { time: '00:00', explicit: true };
  if (/\bmorning\b/.test(text)) return { time: '09:00', explicit: true };
  if (/\bafternoon\b/.test(text)) return { time: '14:00', explicit: true };
  if (/\b(evening|tonight)\b/.test(text)) return { time: '18:30', explicit: true };

  return { time: '', explicit: false };
}

function parseTimeRange(raw: string): { start: string; end: string } | null {
  const text = raw.toLowerCase();
  const match = text.match(
    /(?:from\s+)?\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/,
  );
  if (!match) return null;
  if (!match[3] && !match[6] && !/\b(?:from|to)\b/.test(text)) return null;
  const start = toTimeString(Number(match[1]), Number(match[2] ?? 0), match[3]);
  let end = toTimeString(Number(match[4]), Number(match[5] ?? 0), match[6] ?? match[3]);
  if (end <= start) {
    const endHour = Number(end.slice(0, 2)) + 12;
    if (endHour <= 23) end = `${String(endHour).padStart(2, '0')}:${end.slice(3)}`;
  }
  return { start, end };
}

function parseDurationMinutes(raw: string): number | null {
  const text = raw.toLowerCase();
  const match = text.match(/\b(?:for\s+)?(\d{1,3})\s*(minutes?|mins?|m|hours?|hrs?|h)\b/);
  if (!match) {
    if (/\bhalf an hour\b/.test(text)) return 30;
    if (/\ban hour\b/.test(text)) return 60;
    return null;
  }
  const value = Number(match[1]);
  return match[2].startsWith('h') ? value * 60 : value;
}

function stripInstructions(raw: string): string {
  let title = raw.trim();
  title = title.replace(
    /^(please\s+)?(can you\s+|could you\s+|would you\s+)?(add|create|schedule|book|block|set up|put|new)\s+(a\s+|an\s+)?(new\s+)?(task|event|meeting|appointment|calendar event|reminder|block)?\s*(to|for|about|called|named|:)?\s*/i,
    '',
  );
  title = title.replace(/^(please\s+)?remind me to\s+/i, '');
  title = title.replace(/^i\s+(really\s+)?(need|have|want)\s+to\s+/i, '');
  title = title.replace(/^(todo|to-do|task)\s*:\s*/i, '');
  title = title.replace(/\b(day after tomorrow|tomorrow|today|tonight|this evening|this afternoon|this morning|next week)\b/gi, '');
  title = title.replace(
    /\b(next\s+|this\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/gi,
    '',
  );
  title = title.replace(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?\b/gi,
    '',
  );
  title = title.replace(
    /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi,
    '',
  );
  title = title.replace(
    /\b(?:at|by|before|around|from|on)\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/gi,
    '',
  );
  title = title.replace(/\b(?:from\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)?\s*(?:-|–|to)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/gi, '');
  title = title.replace(/\b(?:at|by|around)\s+(noon|midnight|morning|afternoon|evening)\b/gi, '');
  title = title.replace(/\bfor\s+\d{1,3}\s*(minutes?|mins?|hours?|hrs?|m|h)\b/gi, '');
  title = title.replace(/\bin\s+\d{1,2}\s*(minutes?|mins?|hours?|hrs?)\b/gi, '');
  title = title.replace(/\b\d{1,3}\s*(minutes?|mins?|hours?|hrs?)\b/gi, '');
  title = title.replace(/\s+/g, ' ').trim();
  title = title.replace(/^[\s,;:\-–—]+|[\s,;:\-–—]+$/g, '');
  return titleCase(title);
}

function guessProject(raw: string): Project {
  const text = raw.toLowerCase();
  if (/\b(meridian|proposal|scope)\b/.test(text)) return 'Meridian';
  if (/\b(northwind|q4|strategy|sprint|roadmap)\b/.test(text)) return 'Northwind';
  if (/\b(studio|design|prototype|onboarding|review)\b/.test(text)) return 'Studio';
  if (/\b(personal|dentist|doctor|gym|yoga|health|groceries|mom|dad|family|dinner)\b/.test(text)) {
    return 'Personal';
  }
  return 'General';
}

function guessPriority(raw: string): Priority {
  const text = raw.toLowerCase();
  if (/\b(urgent|asap|important|critical|top priority|first)\b/.test(text)) return 'high';
  if (/\b(someday|when i can|low priority|no rush|maybe)\b/.test(text)) return 'low';
  return 'medium';
}

function guessCategory(raw: string, title: string): EventCategory {
  const text = `${raw} ${title}`.toLowerCase();
  if (/\b(focus|deep work|block|writing|thinking)\b/.test(text)) return 'focus';
  if (/\b(lunch|dinner|coffee|gym|yoga|run|doctor|dentist|personal|birthday)\b/.test(text)) {
    return 'personal';
  }
  if (/\b(meeting|call|sync|review|kickoff|1:1|one on one|interview)\b/.test(text)) {
    return 'meeting';
  }
  return 'work';
}

function scoreTaskMatch(task: Task, query: string): number {
  const normalizedQuery = normalize(query);
  const normalizedTitle = normalize(task.title);
  if (!normalizedQuery) return 0;
  if (normalizedTitle === normalizedQuery) return 100;
  if (normalizedTitle.includes(normalizedQuery)) return 80;
  if (normalizedQuery.includes(normalizedTitle)) return 70;
  const queryWords = normalizedQuery.split(' ').filter((word) => word.length > 2);
  const titleWords = normalizedTitle.split(' ').filter((word) => word.length > 2);
  const hits = queryWords.filter((word) => titleWords.includes(word)).length;
  return hits ? 20 + (hits / Math.max(queryWords.length, 1)) * 40 : 0;
}

function findTask(query: string, tasks: Task[]): Task | null {
  const openTasks = tasks.filter((task) => !task.done);
  const ranked = openTasks
    .map((task) => ({ task, score: scoreTaskMatch(task, query) }))
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.score >= 25 ? ranked[0].task : null;
}

function sortPriority(tasks: Task[]): Task[] {
  const order: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
  return [...tasks].sort((a, b) => {
    const byPriority = order[a.priority] - order[b.priority];
    if (byPriority !== 0) return byPriority;
    return (a.time ?? '99:99').localeCompare(b.time ?? '99:99');
  });
}

function nextEvent(events: CalendarEvent[], now: Date): CalendarEvent | null {
  return (
    events
      .filter((event) => new Date(event.end) > now)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())[0] ?? null
  );
}

function eventsForDateKey(events: CalendarEvent[], dateKey: string): CalendarEvent[] {
  return events
    .filter((event) => toDateKey(new Date(event.start)) === dateKey)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
}

function tasksForDateKey(tasks: Task[], dateKey: string): Task[] {
  return tasks.filter((task) => !task.done && task.dueDate === dateKey);
}

function eventSummary(event: CalendarEvent): string {
  const location = event.location ? ` · ${event.location}` : '';
  return `${formatEventTime(event.start, event.end)} — ${event.title}${location}`;
}

function createEventAction(
  text: string,
  now: Date,
  range: { start: string; end: string } | null,
  parsedTime: ParsedTime,
  dateInfo: { key: string; explicit: boolean },
  duration: number | null,
): Extract<AssistantAction, { kind: 'create_event' }> {
  const title = stripInstructions(text) || 'New event';
  let startTime = range?.start ?? (parsedTime.explicit ? parsedTime.time : '10:00');
  let endTime = range?.end ?? '';

  if (!range && parsedTime.explicit) {
    if (!dateInfo.explicit) {
      const candidate = dateAtTime(dateInfo.key, startTime);
      if (isBefore(candidate, now)) {
        startTime = parsedTime.time;
        dateInfo = { key: addDaysKey(toDateKey(now), 1), explicit: false };
      }
    }
  }

  if (!range && !parsedTime.explicit) {
    const candidate = dateAtTime(dateInfo.key, startTime);
    if (isBefore(candidate, now)) {
      dateInfo = { key: addDaysKey(toDateKey(now), 1), explicit: false };
    }
  }

  const durationMinutes = range
    ? Math.max(
        15,
        (Number(endTime.slice(0, 2)) * 60 +
          Number(endTime.slice(3)) -
          (Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3)))) ||
          60,
      )
    : duration ?? 60;

  const { start, end } = makeEventISO(dateInfo.key, startTime, durationMinutes);
  return {
    kind: 'create_event',
    title,
    start,
    end,
    location: undefined,
    category: guessCategory(text, title),
  };
}

function planDay(context: AssistantContext, now: Date): AssistantReply {
  const today = toDateKey(now);
  const openToday = sortPriority(tasksForDateKey(context.tasks, today));
  const events = eventsForDateKey(context.events, today);
  const remaining = events.filter((event) => new Date(event.end) > now);
  const tomorrow = addDaysKey(today, 1);
  const tomorrowTasks = sortPriority(tasksForDateKey(context.tasks, tomorrow));
  const tomorrowEvents = eventsForDateKey(context.events, tomorrow);

  if (!openToday.length && !remaining.length) {
    return {
      text: `Today is clear — a rare and useful thing.\n\nI'd use the space for one meaningful thing rather than five small ones. ${tomorrowTasks[0] ? `You could get a head start on “${tomorrowTasks[0].title}” for tomorrow.` : 'Or stop here and let tomorrow start fresh.'}`,
      actions: [],
    };
  }

  const workStart = timeToMinutesSafe(context.profile.workStart, 9 * 60);
  const workEnd = timeToMinutesSafe(context.profile.workEnd, 18 * 60);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (nowMinutes >= workEnd - 15) {
    const carried = sortPriority(openToday).slice(0, 2);
    const carryTitles = new Set(carried.map((task) => task.title));
    const candidates = [
      ...carried,
      ...tomorrowTasks.filter((task) => !carryTitles.has(task.title)),
    ].slice(0, 3);
    const firstEvent = tomorrowEvents[0];
    const lines: string[] = [];

    if (candidates.length) {
      lines.push(
        candidates
          .map(
            (task, index) =>
              `${index + 1}. ${task.title}${index === 0 && task.project === 'Northwind' ? ' — the one that moves the needle' : ''}`,
          )
          .join('\n'),
      );
    } else {
      lines.push('Nothing is asking for you tomorrow. Keep it that way.');
    }

    if (firstEvent) {
      lines.push(
        `Your first commitment is ${firstEvent.title} at ${formatTime(format(new Date(firstEvent.start), 'HH:mm'))}. Keep the hour before it quiet.`,
      );
    }

    return {
      text: `Your workday is done. I wouldn't add anything else tonight.\n\nTomorrow, I'd keep it to three things:\n${lines.join('\n\n')}\n\nTonight, let it go.`,
      actions: [],
    };
  }

  let cursor = Math.max(workStart, nowMinutes + 15);
  cursor = Math.ceil(cursor / 15) * 15;

  const lines: string[] = [];
  const actions: AssistantAction[] = [];

  if (remaining.length) {
    lines.push(`You still have ${remaining.length} commitment${remaining.length === 1 ? '' : 's'} today.`);
  } else {
    lines.push(`Your calendar is clear for the rest of the day.`);
  }

  openToday.slice(0, 3).forEach((task) => {
    if (cursor + 30 <= workEnd) {
      lines.push(
        `${formatTime(`${String(Math.floor(cursor / 60)).padStart(2, '0')}:${String(cursor % 60).padStart(2, '0')}`)} · ${task.title}${task.priority === 'high' ? ' — the one that moves the needle' : ''}`,
      );
      cursor += Math.max(30, Math.min(60, task.note ? 45 : 30));
    } else {
      lines.push(`${task.title} — worth carrying to tomorrow`);
    }
  });

  if (openToday.length > 3) {
    lines.push(`Everything else can wait. I'd stop at three priorities.`);
  }

  if (remaining[0]) {
    lines.unshift(`Next up: ${remaining[0].title} at ${formatTime(format(new Date(remaining[0].start), 'HH:mm'))}.`);
  }

  return {
    text: `Here's a calmer shape for the rest of your day:\n\n${lines.filter(Boolean).join('\n')}\n\nProtect the first block — the rest will follow.`,
    actions,
  };
}

function timeToMinutesSafe(time: string, fallback: number): number {
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallback;
  return Number(match[1]) * 60 + Number(match[2]);
}

function dayOverview(context: AssistantContext, now: Date, dateKey: string): AssistantReply {
  const dayEvents = eventsForDateKey(context.events, dateKey);
  const dayTasks = sortPriority(tasksForDateKey(context.tasks, dateKey));
  const label = getRelativeDayLabel(dateKey, now);
  const lines: string[] = [];

  if (dayEvents.length) {
    lines.push(`Commitments:\n${dayEvents.map((event) => `• ${eventSummary(event)}`).join('\n')}`);
  } else {
    lines.push(`No meetings ${label === 'Today' ? 'today' : label.toLowerCase()}.`);
  }

  if (dayTasks.length) {
    lines.push(
      `Open tasks:\n${dayTasks.slice(0, 5).map((task) => `• ${task.title}${task.time ? ` · ${formatTime(task.time)}` : ''}`).join('\n')}`,
    );
  } else {
    lines.push('Nothing due.');
  }

  return {
    text: `${label}, in one look:\n\n${lines.join('\n\n')}\n\n${dayTasks.length ? 'Want me to turn the top priority into a focus block?' : 'You have room to think.'}`,
    actions: [],
  };
}

function focusSuggestion(context: AssistantContext, now: Date): AssistantReply {
  const today = toDateKey(now);
  const open = sortPriority(
    context.tasks.filter(
      (task) =>
        !task.done &&
        (task.dueDate === today || task.priority === 'high' || task.dueDate === null),
    ),
  );
  if (!open.length) {
    return {
      text: `Nothing is demanding your attention right now. If you want to use the time well, pick one thing you've been avoiding — even 25 minutes counts.`,
      actions: [],
    };
  }
  const top = open.slice(0, 3);
  return {
    text: `I'd protect your attention for “${top[0].title}”.\n\n${top
      .slice(1)
      .map((task) => `• ${task.title}`)
      .join('\n')}\n\nWant me to block time for it? Try: “Schedule focus time for ${top[0].title} tomorrow at 9am.”`,
    actions: [],
  };
}

export function localAssistant(text: string, context: AssistantContext, now = new Date()): AssistantReply {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();
  const today = toDateKey(now);

  if (!trimmed) {
    return { text: 'I am here. What would you like to make room for?', actions: [] };
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(lower)) {
    return {
      text: `${getGreetingForNow(now)}, ${context.profile.name}. What's the one thing you want to move forward today?`,
      actions: [],
    };
  }

  if (/\b(thank you|thanks|thank u)\b/.test(lower)) {
    return { text: 'Anytime. Go make the rest of the day feel lighter.', actions: [] };
  }

  if (/\b(help|what can you do|how do you work)\b/.test(lower) && lower.length < 60) {
    return {
      text: `I'm best at three things:\n\n• Capturing tasks before they evaporate\n• Turning intentions into calendar time\n• Helping you choose what matters now\n\nTry: “Add a task to review the budget tomorrow” or “What's on my plate today?”`,
      actions: [],
    };
  }

  if (/\b(plan|organize|shape)\b.*\b(day|afternoon|morning|schedule)\b/.test(lower)) {
    return planDay(context, now);
  }

  if (
    /\b(what should i (focus|do)|where should i start|what matters most|my priorities|top priorities)\b/.test(
      lower,
    )
  ) {
    return focusSuggestion(context, now);
  }

  if (
    /\b(what('s| is| does).*(day|today|tomorrow|week|schedule|calendar|plate|agenda)|show me.*(day|calendar|schedule)|what do i have)\b/.test(
      lower,
    ) ||
    /^(today|tomorrow)(\?|$)/.test(lower)
  ) {
    const dateInfo = parseDateExpression(lower, now);
    const target = /\btomorrow\b/.test(lower) ? addDaysKey(today, 1) : dateInfo.key;
    return dayOverview(context, now, target);
  }

  if (/\b(what'?s next|next up|what'?s coming up)\b/.test(lower)) {
    const event = nextEvent(context.events, now);
    if (!event) {
      return { text: `Your calendar is clear from here. The next thing is whatever you decide to make important.`, actions: [] };
    }
    return {
      text: `Next up is ${event.title}, ${formatEventTime(event.start, event.end)}${event.location ? ` at ${event.location}` : ''}.`,
      actions: [],
    };
  }

  const completeMatch = lower.match(
    /^(?:please\s+)?(?:mark|complete|finish|check off|tick|i(?:'ve| have)? (?:just )?(?:finished|completed))\s+(.+)$/,
  );
  if (completeMatch || /^(done with)\b/.test(lower)) {
    let query = completeMatch?.[1] ?? lower.replace(/^done with\s+/, '');
    query = query.replace(/\s+(?:as\s+)?(?:done|complete|completed|finished)[.!]?$/i, '').trim();
    const task = findTask(query, context.tasks);
    if (task) {
      return {
        text: `Done — “${task.title}” is off your plate.${task.priority === 'high' ? ' That was a meaningful one.' : ''}`,
        actions: [{ kind: 'complete_task', taskId: task.id, title: task.title }],
      };
    }
    return {
      text: `I couldn't find an open task matching “${query}”. Try naming it a little differently, or add it first.`,
      actions: [],
    };
  }

  const rescheduleMatch = trimmed.match(
    /^(?:please\s+)?(?:move|reschedule|push|postpone|shift)\s+(.+?)\s+to\s+(.+)$/i,
  );
  if (rescheduleMatch) {
    const task = findTask(rescheduleMatch[1], context.tasks);
    if (!task) {
      return {
        text: `I couldn't find an open task matching “${rescheduleMatch[1]}”.`,
        actions: [],
      };
    }
    const dateInfo = parseDateExpression(rescheduleMatch[2], now);
    const parsedTime = parseTimeExpression(rescheduleMatch[2], now);
    if (!dateInfo.explicit && !parsedTime.explicit) {
      return { text: `When would you like to move “${task.title}” to?`, actions: [] };
    }
    return {
      text: `Moved “${task.title}” to ${getRelativeDayLabel(dateInfo.key, now).toLowerCase()}${parsedTime.explicit ? ` at ${formatTime(parsedTime.time)}` : ''}.`,
      actions: [
        {
          kind: 'reschedule_task',
          taskId: task.id,
          title: task.title,
          dueDate: dateInfo.key,
          time: parsedTime.explicit ? parsedTime.time : task.time,
        },
      ],
    };
  }

  const eventIntent =
    /\b(schedule|book|calendar|block|add (?:a |an )?(?:event|meeting)|put .* on (?:my )?calendar)\b/.test(
      lower,
    ) ||
    (/\b(meeting|appointment|call|lunch|dinner|coffee|sync|kickoff|review|focus time)\b/.test(lower) &&
      /\b(at|tomorrow|today|on|from|next|this)\b/.test(lower) &&
      !/^(add|create|remind|i need|i have)\b/.test(lower));

  if (eventIntent) {
    const dateInfo = parseDateExpression(lower, now);
    const parsedTime = parseTimeExpression(lower, now);
    const range = parseTimeRange(lower);
    const duration = parseDurationMinutes(lower);
    const action = createEventAction(trimmed, now, range, parsedTime, dateInfo, duration);
    const startDate = new Date(action.start);
    const dateLabel = getRelativeDayLabel(toDateKey(startDate), now).toLowerCase();
    return {
      text: `I've put “${action.title}” on your calendar for ${dateLabel} at ${formatTime(format(startDate, 'HH:mm'))}.`,
      actions: [action],
    };
  }

  const taskIntent =
    /\b(task|to-?do|remind|remember to|need to|have to|should)\b/.test(lower) ||
    /^(add|create|new)\b/.test(lower) ||
    /^i\s+(need|have|want)\s+to\b/.test(lower);

  if (taskIntent) {
    const title = stripInstructions(trimmed) || 'Untitled task';
    const dateInfo = parseDateExpression(lower, now);
    const parsedTime = parseTimeExpression(lower, now);
    let dueDate: string | null = dateInfo.explicit ? dateInfo.key : null;
    let time: string | null = parsedTime.explicit ? parsedTime.time : null;

    if (parsedTime.explicit && !dateInfo.explicit) {
      let candidate = dateAtTime(today, parsedTime.time);
      if (isBefore(candidate, now)) candidate = addMinutes(candidate, 24 * 60);
      dueDate = toDateKey(candidate);
      time = format(candidate, 'HH:mm');
    }

    return {
      text: `Added “${title}”${dueDate ? ` for ${getRelativeDayLabel(dueDate, now).toLowerCase()}${time ? ` at ${formatTime(time)}` : ''}` : ''}.${guessPriority(lower) === 'high' ? ' Flagged as important.' : ''}`,
      actions: [
        {
          kind: 'create_task',
          title,
          dueDate,
          time,
          project: guessProject(trimmed),
          priority: guessPriority(trimmed),
        },
      ],
    };
  }

  if (/\b(what|when|where|who|why|how|do i|can i|is there)\b/.test(lower)) {
    return dayOverview(context, now, today);
  }

  return {
    text: `Tell me what's on your mind and I'll turn it into a task, a calendar block, or a clear next step.\n\nTry: “Add a task to send the deck tomorrow at 10am” or “Plan my afternoon.”`,
    actions: [],
  };
}

function getGreetingForNow(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function sanitizeRemoteActions(raw: unknown, context: AssistantContext): AssistantAction[] {
  if (!Array.isArray(raw)) return [];
  const actions: AssistantAction[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const type = String(item.type ?? item.kind ?? '');
    if (type === 'create_task' && typeof item.title === 'string' && item.title.trim()) {
      actions.push({
        kind: 'create_task',
        title: item.title.trim(),
        dueDate: isValidDateKey(item.dueDate) ? item.dueDate : null,
        time: isValidTime(item.time) ? item.time : null,
        project: clampProject(item.project),
        priority: clampPriority(item.priority),
        note: typeof item.note === 'string' ? item.note : undefined,
      });
    } else if (
      type === 'create_event' &&
      typeof item.title === 'string' &&
      typeof item.start === 'string' &&
      typeof item.end === 'string' &&
      !Number.isNaN(new Date(item.start).getTime()) &&
      !Number.isNaN(new Date(item.end).getTime())
    ) {
      actions.push({
        kind: 'create_event',
        title: item.title.trim(),
        start: new Date(item.start).toISOString(),
        end: new Date(item.end).toISOString(),
        location: typeof item.location === 'string' ? item.location : undefined,
        category: clampCategory(item.category),
      });
    } else if (type === 'complete_task') {
      const task = context.tasks.find(
        (candidate) =>
          candidate.id === item.taskId ||
          (!candidate.done &&
            typeof item.title === 'string' &&
            normalize(candidate.title) === normalize(item.title)),
      );
      if (task) {
        actions.push({ kind: 'complete_task', taskId: task.id, title: task.title });
      }
    } else if (type === 'reschedule_task') {
      const task = context.tasks.find(
        (candidate) =>
          candidate.id === item.taskId ||
          (!candidate.done &&
            typeof item.title === 'string' &&
            normalize(candidate.title) === normalize(item.title)),
      );
      if (task && isValidDateKey(item.dueDate)) {
        actions.push({
          kind: 'reschedule_task',
          taskId: task.id,
          title: task.title,
          dueDate: item.dueDate,
          time: isValidTime(item.time) ? item.time : null,
        });
      }
    }
  }
  return actions;
}

async function cloudAssistant(
  text: string,
  context: AssistantContext,
  now: Date,
): Promise<AssistantReply | null> {
  const profile = context.profile;
  if (profile.aiMode === 'local') return null;
  const free = profile.aiMode === 'free';
  const openrouter = profile.aiMode === 'openrouter';
  if (openrouter && !profile.openrouterKey.trim()) return null;
  if (!free && !openrouter && !profile.apiKey.trim()) return null;
  const base = free
    ? 'https://text.pollinations.ai/openai'
    : openrouter
      ? 'https://openrouter.ai/api/v1'
      : profile.apiBase.trim().replace(/\/$/, '');
  if (!base) return null;
  const endpoint = free ? base : `${base}/chat/completions`;
  const model = free
    ? 'openai-fast'
    : openrouter
      ? profile.openrouterModel.trim() || 'openrouter/free'
      : profile.model || 'gpt-4.1-mini';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (!free) {
    headers.Authorization = `Bearer ${
      (openrouter ? profile.openrouterKey : profile.apiKey).trim()
    }`;
  }
  if (openrouter) {
    headers['HTTP-Referer'] = 'https://luma-seven-xi.vercel.app';
    headers['X-Title'] = 'Luma';
  }

  const openTasks = context.tasks
    .filter((task) => !task.done)
    .slice(0, 25)
    .map((task) => ({
      id: task.id,
      title: task.title,
      dueDate: task.dueDate,
      time: task.time,
      project: task.project,
      priority: task.priority,
    }));
  const upcomingEvents = context.events
    .filter((event) => new Date(event.end) > now)
    .slice(0, 25)
    .map((event) => ({
      id: event.id,
      title: event.title,
      start: event.start,
      end: event.end,
      location: event.location,
    }));

  const system = `You are Luma, a calm, concise workday assistant inside a personal productivity app.
You help the user organise work, tasks and their calendar. You are warm but not performative. Never use emojis.

Current local date/time: ${format(now, "yyyy-MM-dd'T'HH:mm")} (${Intl.DateTimeFormat().resolvedOptions().timeZone})
User: ${context.profile.name}, ${context.profile.role}. Work hours ${context.profile.workStart}–${context.profile.workEnd}.
Open tasks: ${JSON.stringify(openTasks)}
Upcoming events: ${JSON.stringify(upcomingEvents)}

Respond with a single JSON object only, no markdown:
{"reply":"short conversational response, at most 3 short paragraphs","actions":[]}

Allowed actions:
{"type":"create_task","title":"...","dueDate":"YYYY-MM-DD or null","time":"HH:mm or null","project":"Northwind|Studio|Meridian|Personal|General","priority":"low|medium|high"}
{"type":"create_event","title":"...","start":"ISO datetime","end":"ISO datetime","location":"optional","category":"meeting|focus|personal|work"}
{"type":"complete_task","taskId":"existing id","title":"..."}
{"type":"reschedule_task","taskId":"existing id","title":"...","dueDate":"YYYY-MM-DD","time":"HH:mm or null"}

Rules: create actions only when the user clearly asks to change their data. Refer to existing tasks by their exact id. Resolve relative dates against the current local time. Keep replies under 90 words.`;

  const history = (context.messages ?? [])
    .filter((message) => !message.pending)
    .slice(-8)
    .map((message) => ({
      role: message.role,
      content: message.text,
    }));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.35,
        messages: [{ role: 'system', content: system }, ...history, { role: 'user', content: text }],
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) return null;
    const cleaned = content
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      const parsed = JSON.parse(cleaned) as { reply?: unknown; actions?: unknown };
      if (typeof parsed.reply === 'string' && parsed.reply.trim()) {
        return {
          text: parsed.reply.trim(),
          actions: sanitizeRemoteActions(parsed.actions, context),
        };
      }
    } catch {
      // Some public demo models return plain prose. Keep the useful reply.
    }
    return { text: content, actions: [] };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getAssistantReply(
  text: string,
  context: AssistantContext,
  now = new Date(),
): Promise<AssistantReply> {
  const local = localAssistant(text, context, now);
  if (context.profile.aiMode === 'local') return local;

  const profile = context.profile;
  if (profile.aiMode === 'openrouter' && !profile.openrouterKey.trim()) {
    return {
      ...local,
      text: `${local.text}\n\nConnect OpenRouter in Settings to use cloud models.`,
    };
  }

  const remote = await cloudAssistant(text, context, now);
  if (remote) return remote;

  const mode =
    profile.aiMode === 'free'
      ? 'The free cloud model'
      : profile.aiMode === 'openrouter'
        ? 'OpenRouter'
        : 'The cloud model';
  return {
    ...local,
    text: `${local.text}\n\n${mode} is unavailable right now, so I answered on-device.`,
  };
}

export function assistantSuggestions(): string[] {
  return [
    'Plan my afternoon',
    "What's on my plate today?",
    'Add a task to review the budget tomorrow',
    'Block focus time tomorrow at 9am',
  ];
}
