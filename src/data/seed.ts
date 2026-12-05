import { addDays } from 'date-fns';
import type { AppData, CalendarEvent, ChatMessage, Profile, Task } from '../types';
import { addDaysKey, makeEventISO, readableUpNext, toDateKey } from '../lib/dates';

const makeId = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;

export const defaultProfile: Profile = {
  name: 'Alex',
  role: 'Product lead',
  workStart: '09:00',
  workEnd: '18:00',
  aiMode: 'free',
  apiBase: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4.1-mini',
  openrouterKey: '',
  openrouterModel: 'openrouter/free',
  notificationsEnabled: false,
};

function buildGreeting(name: string): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    createdAt: new Date().toISOString(),
    text: `Hi ${name}. I'm Luma, your work copilot.\n\nI can capture tasks, make time on your calendar, and help you decide what matters now. Try a prompt below, or just start typing.`,
  };
}

export function createSeedData(name = 'Alex', now = new Date()): AppData {
  const today = toDateKey(now);
  const tomorrow = addDaysKey(today, 1);
  const inThreeDays = addDaysKey(today, 3);
  const inFourDays = addDaysKey(today, 4);
  const inSixDays = addDaysKey(today, 6);

  const tasks: Task[] = [
    {
      id: 'task_q4',
      title: 'Finish Q4 strategy narrative',
      note: 'Draft the exec summary first — the rest can follow.',
      project: 'Northwind',
      priority: 'high',
      dueDate: today,
      time: '16:00',
      done: false,
      createdAt: addDays(now, -2).toISOString(),
    },
    {
      id: 'task_onboarding',
      title: 'Review the onboarding prototype',
      note: 'Focus on empty states and the first-run moment.',
      project: 'Studio',
      priority: 'medium',
      dueDate: today,
      time: '11:30',
      done: false,
      createdAt: addDays(now, -1).toISOString(),
    },
    {
      id: 'task_meridian',
      title: 'Send updated scope to Meridian',
      project: 'Meridian',
      priority: 'high',
      dueDate: today,
      time: '17:30',
      done: false,
      createdAt: addDays(now, -1).toISOString(),
    },
    {
      id: 'task_sprint',
      title: 'Outline next sprint',
      note: 'Three outcomes, max. Keep it tight.',
      project: 'Northwind',
      priority: 'medium',
      dueDate: tomorrow,
      time: '10:00',
      done: false,
      createdAt: addDays(now, -1).toISOString(),
    },
    {
      id: 'task_health',
      title: 'Book annual health check',
      project: 'Personal',
      priority: 'low',
      dueDate: inThreeDays,
      time: null,
      done: false,
      createdAt: addDays(now, -3).toISOString(),
    },
    {
      id: 'task_shapeup',
      title: 'Read chapter 3 of Shape Up',
      project: 'Personal',
      priority: 'low',
      dueDate: inFourDays,
      time: null,
      done: false,
      createdAt: addDays(now, -4).toISOString(),
    },
    {
      id: 'task_inbox',
      title: 'Weekly inbox zero',
      project: 'General',
      priority: 'low',
      dueDate: today,
      time: null,
      done: true,
      createdAt: addDays(now, -1).toISOString(),
      completedAt: now.toISOString(),
    },
    {
      id: 'task_notes',
      title: 'Send design review notes',
      project: 'Studio',
      priority: 'medium',
      dueDate: today,
      time: null,
      done: true,
      createdAt: addDays(now, -1).toISOString(),
      completedAt: now.toISOString(),
    },
  ];

  const events: CalendarEvent[] = [
    {
      id: 'event_design_review',
      title: 'Design review',
      ...makeEventISO(today, '09:30', 45),
      location: 'Studio · Room 2',
      category: 'meeting',
    },
    {
      id: 'event_lunch',
      title: 'Lunch with Mara',
      ...makeEventISO(today, '12:30', 45),
      location: 'Caffè Sol',
      category: 'personal',
    },
    {
      id: 'event_deep_work',
      title: 'Deep work · Q4 narrative',
      ...makeEventISO(today, '14:30', 90),
      location: 'Focus block',
      category: 'focus',
    },
    {
      id: 'event_wrap',
      title: 'Weekly wrap-up',
      ...makeEventISO(today, '17:15', 30),
      location: 'Zoom',
      category: 'work',
    },
    {
      id: 'event_planning',
      title: 'Weekly planning',
      ...makeEventISO(tomorrow, '10:00', 30),
      location: 'Studio · Room 1',
      category: 'work',
    },
    {
      id: 'event_meridian_kickoff',
      title: 'Meridian kickoff',
      ...makeEventISO(tomorrow, '14:00', 60),
      location: 'Google Meet',
      category: 'meeting',
    },
    {
      id: 'event_yoga',
      title: 'Yoga',
      ...makeEventISO(tomorrow, '18:30', 60),
      location: 'Riverside Studio',
      category: 'personal',
    },
    {
      id: 'event_exec_review',
      title: 'Northwind exec review',
      ...makeEventISO(inThreeDays, '11:00', 60),
      location: 'Boardroom',
      category: 'meeting',
    },
    {
      id: 'event_retro',
      title: 'Quarterly retrospective',
      ...makeEventISO(inSixDays, '15:00', 90),
      location: 'Studio · Room 2',
      category: 'work',
    },
  ];

  return {
    tasks,
    events,
    messages: [buildGreeting(name)],
  };
}

export function greetingWithContext(data: AppData, name: string): ChatMessage {
  const now = new Date();
  const nextEvent = data.events
    .filter((event) => new Date(event.end) > now)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())[0];
  const context = nextEvent
    ? ` Your next commitment is ${nextEvent.title}, ${readableUpNext(nextEvent.start, now)}.`
    : '';
  return {
    ...buildGreeting(name),
    id: makeId('welcome'),
    text: `Hi ${name}. I'm Luma, your work copilot.\n\nI can capture tasks, make time on your calendar, and help you decide what matters now.${context} Try a prompt below, or just start typing.`,
  };
}
