import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AppData,
  AssistantAction,
  CalendarEvent,
  ChatMessage,
  Priority,
  Profile,
  Project,
  Task,
} from '../types';
import { getAssistantReply } from '../lib/assistant';
import { defaultProfile, createSeedData, greetingWithContext } from '../data/seed';

const DATA_KEY = '@luma/data/v1';
const PROFILE_KEY = '@luma/profile/v2';
const LEGACY_PROFILE_KEY = '@luma/profile/v1';

const makeId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

type NewTaskInput = {
  title: string;
  note?: string;
  project?: Project;
  priority?: Priority;
  dueDate?: string | null;
  time?: string | null;
};

type NewEventInput = {
  title: string;
  start: string;
  end: string;
  location?: string;
  category: CalendarEvent['category'];
};

type AppStoreValue = {
  hydrated: boolean;
  data: AppData;
  profile: Profile;
  typing: boolean;
  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addEvent: (input: NewEventInput) => CalendarEvent;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;
  sendMessage: (text: string, options?: { viaVoice?: boolean }) => Promise<void>;
  clearChat: () => void;
  clearCompleted: () => void;
  updateProfile: (patch: Partial<Profile>) => void;
  resetDemo: () => void;
};

const AppStoreContext = createContext<AppStoreValue | null>(null);

function executeAction(
  action: AssistantAction,
  tasks: Task[],
  events: CalendarEvent[],
): { tasks: Task[]; events: CalendarEvent[] } {
  switch (action.kind) {
    case 'create_task': {
      const task: Task = {
        id: makeId('task'),
        title: action.title,
        note: action.note,
        project: action.project,
        priority: action.priority,
        dueDate: action.dueDate,
        time: action.time,
        done: false,
        createdAt: new Date().toISOString(),
      };
      return { tasks: [task, ...tasks], events };
    }
    case 'create_event': {
      const event: CalendarEvent = {
        id: makeId('event'),
        title: action.title,
        start: action.start,
        end: action.end,
        location: action.location,
        category: action.category,
      };
      return { tasks, events: [...events, event] };
    }
    case 'complete_task':
      return {
        tasks: tasks.map((task) =>
          task.id === action.taskId
            ? { ...task, done: true, completedAt: new Date().toISOString() }
            : task,
        ),
        events,
      };
    case 'reschedule_task':
      return {
        tasks: tasks.map((task) =>
          task.id === action.taskId
            ? { ...task, dueDate: action.dueDate, time: action.time }
            : task,
        ),
        events,
      };
    default:
      return { tasks, events };
  }
}

export function AppStoreProvider({
  children,
  userId = 'local',
  initialName,
}: {
  children: React.ReactNode;
  userId?: string;
  initialName?: string;
}) {
  const dataKey = `${DATA_KEY}:${userId}`;
  const profileKey = `${PROFILE_KEY}:${userId}`;
  const legacyProfileKey = `${LEGACY_PROFILE_KEY}:${userId}`;
  const seedName = initialName?.trim() || defaultProfile.name;
  const [data, setData] = useState<AppData>(() => createSeedData(seedName));
  const [profile, setProfile] = useState<Profile>({ ...defaultProfile, name: seedName });
  const [hydrated, setHydrated] = useState(false);
  const [typing, setTyping] = useState(false);
  const dataRef = useRef(data);
  const profileRef = useRef(profile);
  const typingRef = useRef(false);

  dataRef.current = data;
  profileRef.current = profile;

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const [storedData, currentProfile, legacyProfile] = await Promise.all([
          AsyncStorage.getItem(dataKey),
          AsyncStorage.getItem(profileKey),
          AsyncStorage.getItem(legacyProfileKey),
        ]);
        if (!mounted) return;
        const storedProfile = currentProfile ?? legacyProfile;
        let nextProfile = { ...defaultProfile, name: seedName };
        if (storedProfile) {
          try {
            const parsed = JSON.parse(storedProfile) as Partial<Profile>;
            nextProfile = { ...defaultProfile, ...parsed };
            // Older local-only profiles get the new free cloud default once.
            if (!currentProfile && parsed.aiMode !== 'cloud') nextProfile.aiMode = 'free';
          } catch {
            nextProfile = { ...defaultProfile, name: seedName };
          }
        }
        let nextData: AppData;
        if (storedData) {
          try {
            const parsed = JSON.parse(storedData) as Partial<AppData>;
            nextData = {
              tasks: Array.isArray(parsed.tasks)
                ? parsed.tasks
                : createSeedData(nextProfile.name).tasks,
              events: Array.isArray(parsed.events)
                ? parsed.events
                : createSeedData(nextProfile.name).events,
              messages:
                Array.isArray(parsed.messages) && parsed.messages.length
                  ? parsed.messages
                  : [greetingWithContext(createSeedData(nextProfile.name), nextProfile.name)],
            };
          } catch {
            nextData = createSeedData(nextProfile.name);
          }
        } else {
          nextData = createSeedData(nextProfile.name);
        }
        setProfile(nextProfile);
        setData(nextData);
      } finally {
        if (mounted) setHydrated(true);
      }
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const persist = async () => {
      try {
        await AsyncStorage.multiSet([
          [dataKey, JSON.stringify(data)],
          [profileKey, JSON.stringify(profile)],
        ]);
      } catch {
        // Persistence is best-effort; the app remains usable in memory.
      }
    };
    persist();
  }, [data, profile, hydrated, dataKey, profileKey]);

  const addTask = useCallback((input: NewTaskInput) => {
    const task: Task = {
      id: makeId('task'),
      title: input.title.trim() || 'Untitled task',
      note: input.note?.trim() || undefined,
      project: input.project ?? 'General',
      priority: input.priority ?? 'medium',
      dueDate: input.dueDate ?? null,
      time: input.time ?? null,
      done: false,
      createdAt: new Date().toISOString(),
    };
    setData((previous) => ({ ...previous, tasks: [task, ...previous.tasks] }));
    return task;
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setData((previous) => ({
      ...previous,
      tasks: previous.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)),
    }));
  }, []);

  const toggleTask = useCallback((id: string) => {
    setData((previous) => ({
      ...previous,
      tasks: previous.tasks.map((task) =>
        task.id === id
          ? {
              ...task,
              done: !task.done,
              completedAt: !task.done ? new Date().toISOString() : null,
            }
          : task,
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setData((previous) => ({
      ...previous,
      tasks: previous.tasks.filter((task) => task.id !== id),
    }));
  }, []);

  const addEvent = useCallback((input: NewEventInput) => {
    const event: CalendarEvent = {
      id: makeId('event'),
      title: input.title.trim() || 'New event',
      start: input.start,
      end: input.end,
      location: input.location?.trim() || undefined,
      category: input.category,
    };
    setData((previous) => ({ ...previous, events: [...previous.events, event] }));
    return event;
  }, []);

  const updateEvent = useCallback((id: string, patch: Partial<CalendarEvent>) => {
    setData((previous) => ({
      ...previous,
      events: previous.events.map((event) =>
        event.id === id ? { ...event, ...patch } : event,
      ),
    }));
  }, []);

  const deleteEvent = useCallback((id: string) => {
    setData((previous) => ({
      ...previous,
      events: previous.events.filter((event) => event.id !== id),
    }));
  }, []);

  const sendMessage = useCallback(async (
    text: string,
    options?: { viaVoice?: boolean },
  ) => {
    const trimmed = text.trim();
    if (!trimmed || typingRef.current) return;
    typingRef.current = true;
    setTyping(true);

    const userMessage: ChatMessage = {
      id: makeId('msg'),
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
      viaVoice: options?.viaVoice,
    };
    setData((previous) => ({
      ...previous,
      messages: [...previous.messages, userMessage],
    }));

    const wait = 500 + Math.round(Math.random() * 450);
    await new Promise((resolve) => setTimeout(resolve, wait));

    let reply;
    try {
      reply = await getAssistantReply(trimmed, {
        tasks: dataRef.current.tasks,
        events: dataRef.current.events,
        profile: profileRef.current,
        messages: dataRef.current.messages,
      });
    } catch {
      reply = {
        text: 'I hit a snag reaching my thinking engine. Your data is safe — try that once more.',
        actions: [] as AssistantAction[],
      };
    }

    let nextTasks = dataRef.current.tasks;
    let nextEvents = dataRef.current.events;
    for (const action of reply.actions) {
      const result = executeAction(action, nextTasks, nextEvents);
      nextTasks = result.tasks;
      nextEvents = result.events;
    }

    const assistantMessage: ChatMessage = {
      id: makeId('msg'),
      role: 'assistant',
      text: reply.text,
      createdAt: new Date().toISOString(),
      actions: reply.actions.length ? reply.actions : undefined,
    };

    setData((previous) => ({
      ...previous,
      tasks: nextTasks,
      events: nextEvents,
      messages: [...previous.messages, assistantMessage],
    }));
    setTyping(false);
    typingRef.current = false;
  }, []);

  const clearChat = useCallback(() => {
    setData((previous) => ({
      ...previous,
      messages: [greetingWithContext(previous, profileRef.current.name)],
    }));
  }, []);

  const clearCompleted = useCallback(() => {
    setData((previous) => ({
      ...previous,
      tasks: previous.tasks.filter((task) => !task.done),
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setProfile((previous) => ({ ...previous, ...patch }));
  }, []);

  const resetDemo = useCallback(() => {
    setData(createSeedData(profileRef.current.name));
  }, []);

  const value = useMemo<AppStoreValue>(
    () => ({
      hydrated,
      data,
      profile,
      typing,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addEvent,
      updateEvent,
      deleteEvent,
      sendMessage,
      clearChat,
      clearCompleted,
      updateProfile,
      resetDemo,
    }),
    [
      hydrated,
      data,
      profile,
      typing,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addEvent,
      updateEvent,
      deleteEvent,
      sendMessage,
      clearChat,
      clearCompleted,
      updateProfile,
      resetDemo,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const value = useContext(AppStoreContext);
  if (!value) throw new Error('useAppStore must be used inside AppStoreProvider');
  return value;
}
