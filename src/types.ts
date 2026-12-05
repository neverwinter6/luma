export type Priority = 'low' | 'medium' | 'high';
export type Project = 'Northwind' | 'Studio' | 'Meridian' | 'Personal' | 'General';
export type EventCategory = 'meeting' | 'focus' | 'personal' | 'work';

export type Task = {
  id: string;
  title: string;
  note?: string;
  project: Project;
  priority: Priority;
  dueDate: string | null;
  time: string | null;
  done: boolean;
  createdAt: string;
  completedAt?: string | null;
};

export type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end: string;
  location?: string;
  category: EventCategory;
};

export type Profile = {
  name: string;
  role: string;
  workStart: string;
  workEnd: string;
  aiMode: 'local' | 'free' | 'openrouter' | 'cloud';
  apiBase: string;
  apiKey: string;
  model: string;
  openrouterKey: string;
  openrouterModel: string;
  notificationsEnabled: boolean;
};

export type AssistantAction =
  | {
      kind: 'create_task';
      title: string;
      dueDate: string | null;
      time: string | null;
      project: Project;
      priority: Priority;
      note?: string;
    }
  | {
      kind: 'create_event';
      title: string;
      start: string;
      end: string;
      location?: string;
      category: EventCategory;
    }
  | { kind: 'complete_task'; taskId: string; title: string }
  | {
      kind: 'reschedule_task';
      taskId: string;
      title: string;
      dueDate: string;
      time: string | null;
    };

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  actions?: AssistantAction[];
  pending?: boolean;
  error?: boolean;
  viaVoice?: boolean;
};

export type AppData = {
  tasks: Task[];
  events: CalendarEvent[];
  messages: ChatMessage[];
};

export type AssistantReply = {
  text: string;
  actions: AssistantAction[];
};
