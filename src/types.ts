export type TaskCategory = 'Work' | 'Personal' | 'Health' | 'Errands' | 'Study';
export type TaskPriority = 'Low' | 'Medium' | 'High';
export type AlarmTone = 'chime' | 'marimba' | 'bell' | 'pulse';
export type AlarmRepeat = 'once' | 'daily' | 'weekdays' | 'weekly' | 'custom';
export type ThemePreference = 'light' | 'dark' | 'system';
export type GenderOption = '' | 'Female' | 'Male' | 'Non-binary' | 'Prefer not to say';
export type NavTab = 'tasks' | 'alarms' | 'calendar' | 'settings';
export type TaskFilter = 'all' | 'today' | 'upcoming' | 'overdue' | 'done';

export const GENDER_OPTIONS: Exclude<GenderOption, ''>[] = [
  'Female',
  'Male',
  'Non-binary',
  'Prefer not to say',
];

export interface ProfileDetails {
  name: string;
  dob: string; // YYYY-MM-DD
  gender: GenderOption;
}

export const TASK_LIMITS = {
  titleMin: 1,
  titleMax: 140,
  notesMax: 1000,
  displayNameMax: 100,
  emailMax: 200,
  photoUrlMax: 500,
  lastTriggeredKeyMax: 40,
  dueDateRegex: /^\d{4}-\d{2}-\d{2}$/,
  dueTimeRegex: /^\d{2}:\d{2}$/,
  idRegex: /^[a-zA-Z0-9_-]+$/,
} as const;

export const CATEGORIES: TaskCategory[] = ['Work', 'Personal', 'Health', 'Errands', 'Study'];
export const PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];
export const LEAD_TIME_OPTIONS = [0, 5, 10, 15, 30, 60] as const;
export type LeadTimeMinutes = (typeof LEAD_TIME_OPTIONS)[number];

export const TONE_OPTIONS: { value: AlarmTone; label: string; description: string }[] = [
  { value: 'chime', label: 'Classic Chime', description: 'Warm ascending two-tone bell' },
  { value: 'marimba', label: 'Soft Marimba', description: 'Gentle rhythmic wooden mallet motif' },
  { value: 'bell', label: 'Crisp Bell', description: 'Clear bright reminder ping' },
  { value: 'pulse', label: 'Radar Pulse', description: 'Focused triple alert beep' },
];

export const REPEAT_OPTIONS: { value: AlarmRepeat; label: string }[] = [
  { value: 'once', label: 'Once' },
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Weekdays (Mon–Fri)' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'custom', label: 'Specific days' },
];

export const DAY_OPTIONS: { value: number; short: string; label: string }[] = [
  { value: 0, short: 'S', label: 'Sun' },
  { value: 1, short: 'M', label: 'Mon' },
  { value: 2, short: 'T', label: 'Tue' },
  { value: 3, short: 'W', label: 'Wed' },
  { value: 4, short: 'T', label: 'Thu' },
  { value: 5, short: 'F', label: 'Fri' },
  { value: 6, short: 'S', label: 'Sat' },
];

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  notes: string;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  alarmEnabled: boolean;
  alarmLeadMinutes: LeadTimeMinutes;
  alarmTone: AlarmTone;
  repeat: AlarmRepeat;
  repeatDays: number[]; // 0=Sun..6=Sat
  excludedDates: string[]; // skipped YYYY-MM-DD dates for repeating series
  alarmAtMs: number;
  lastTriggeredKey: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaskDraft {
  title: string;
  notes: string;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string;
  dueTime: string;
  alarmEnabled: boolean;
  alarmLeadMinutes: LeadTimeMinutes;
  alarmTone: AlarmTone;
  repeat: AlarmRepeat;
  repeatDays: number[];
}

export interface UserPreferences {
  ownerId: string;
  defaultTone: AlarmTone;
  defaultLeadMinutes: LeadTimeMinutes;
  vibrate: boolean;
  theme: ThemePreference;
  updatedAt?: unknown;
}

export function formatLeadTime(minutes: number): string {
  if (minutes === 0) return 'At time';
  if (minutes === 60) return '1 hr before';
  return `${minutes} min before`;
}

export function formatRepeat(repeat: AlarmRepeat, repeatDays?: number[]): string {
  switch (repeat) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Weekdays';
    case 'weekly':
      return 'Weekly';
    case 'custom': {
      const sorted = Array.from(new Set(repeatDays ?? [])).sort((a, b) => a - b);
      if (sorted.length === 0) return 'Once';
      if (sorted.length === 7) return 'Every day';
      if (sorted.length === 5 && sorted.every((d, i) => d === i + 1)) return 'Weekdays';
      if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) return 'Weekends';
      return sorted
        .map((d) => DAY_OPTIONS.find((opt) => opt.value === d)?.label ?? '')
        .filter(Boolean)
        .join(', ');
    }
    default:
      return 'Once';
  }
}

export function formatToneLabel(tone: AlarmTone): string {
  return TONE_OPTIONS.find((t) => t.value === tone)?.label ?? 'Classic Chime';
}
