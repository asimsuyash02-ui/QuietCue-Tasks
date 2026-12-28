import { addDays, format, isToday, isTomorrow, isYesterday, parse } from 'date-fns';
import type { AlarmRepeat, TaskItem } from '../types';

export function getTodayDateString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function getSuggestedTimeString(offsetMinutes = 30): string {
  const target = new Date(Date.now() + offsetMinutes * 60_000);
  // Round to nearest 5 minutes
  const mins = Math.ceil(target.getMinutes() / 5) * 5;
  target.setMinutes(mins, 0, 0);
  return format(target, 'HH:mm');
}

export function parseDueDateTime(dueDate: string, dueTime: string): Date {
  const parsed = parse(`${dueDate} ${dueTime}`, 'yyyy-MM-dd HH:mm', new Date());
  if (Number.isNaN(parsed.getTime())) {
    return new Date();
  }
  return parsed;
}

export function computeAlarmAtMs(
  dueDate: string,
  dueTime: string,
  leadMinutes: number,
): number {
  const due = parseDueDateTime(dueDate, dueTime);
  return due.getTime() - leadMinutes * 60_000;
}

export function getEffectiveRepeatDays(
  repeat: AlarmRepeat,
  dueDate: string,
  repeatDays: number[] = [],
): number[] {
  switch (repeat) {
    case 'daily':
      return [0, 1, 2, 3, 4, 5, 6];
    case 'weekdays':
      return [1, 2, 3, 4, 5];
    case 'weekly': {
      const start = parse(dueDate, 'yyyy-MM-dd', new Date());
      return Number.isNaN(start.getTime()) ? [1] : [start.getDay()];
    }
    case 'custom':
      return Array.from(new Set(repeatDays)).sort((a, b) => a - b);
    default:
      return [];
  }
}

export function computeNextDueDate(
  currentDueDate: string,
  repeat: AlarmRepeat,
  repeatDays: number[] = [],
  excludedDates: string[] = [],
): string | null {
  if (repeat === 'once') return null;
  const current = parse(currentDueDate, 'yyyy-MM-dd', new Date());
  if (Number.isNaN(current.getTime())) return null;

  const excluded = new Set(excludedDates);
  const allowed =
    repeat === 'custom'
      ? new Set(repeatDays)
      : repeat === 'weekdays'
        ? new Set([1, 2, 3, 4, 5])
        : repeat === 'weekly'
          ? new Set([current.getDay()])
          : new Set([0, 1, 2, 3, 4, 5, 6]);

  if (allowed.size === 0) return null;

  let cursor = addDays(current, 1);
  for (let i = 0; i < 366; i += 1) {
    const str = format(cursor, 'yyyy-MM-dd');
    if (allowed.has(cursor.getDay()) && !excluded.has(str)) {
      return str;
    }
    cursor = addDays(cursor, 1);
  }
  return null;
}

export function alignDueDateToRepeat(
  startDateStr: string,
  repeat: AlarmRepeat,
  repeatDays: number[] = [],
  excludedDates: string[] = [],
): string {
  const start = parse(startDateStr, 'yyyy-MM-dd', new Date());
  if (Number.isNaN(start.getTime())) return startDateStr;

  const excluded = new Set(excludedDates);
  if (repeat === 'once') return startDateStr;

  const allowed =
    repeat === 'custom'
      ? new Set(repeatDays)
      : repeat === 'weekdays'
        ? new Set([1, 2, 3, 4, 5])
        : repeat === 'weekly'
          ? new Set([start.getDay()])
          : new Set([0, 1, 2, 3, 4, 5, 6]);

  if (allowed.size === 0) return startDateStr;

  let cursor = start;
  for (let i = 0; i < 366; i += 1) {
    const str = format(cursor, 'yyyy-MM-dd');
    if (allowed.has(cursor.getDay()) && !excluded.has(str)) {
      return str;
    }
    cursor = addDays(cursor, 1);
  }

  return startDateStr;
}

export function doesTaskOccurOnDate(task: TaskItem, targetDateStr: string): boolean {
  if ((task.excludedDates ?? []).includes(targetDateStr)) return false;
  if (task.dueDate === targetDateStr) return true;
  if (task.completed || task.repeat === 'once') return false;
  if (targetDateStr < task.dueDate) return false;

  const target = parse(targetDateStr, 'yyyy-MM-dd', new Date());
  const start = parse(task.dueDate, 'yyyy-MM-dd', new Date());
  if (Number.isNaN(target.getTime()) || Number.isNaN(start.getTime())) return false;

  const targetDay = target.getDay();
  switch (task.repeat) {
    case 'daily':
      return true;
    case 'weekdays':
      return targetDay >= 1 && targetDay <= 5;
    case 'weekly':
      return targetDay === start.getDay();
    case 'custom':
      return (task.repeatDays ?? []).includes(targetDay);
    default:
      return false;
  }
}

export function formatFriendlyDate(dateStr: string): string {
  const parsed = parse(dateStr, 'yyyy-MM-dd', new Date());
  if (Number.isNaN(parsed.getTime())) return dateStr;
  if (isToday(parsed)) return 'Today';
  if (isTomorrow(parsed)) return 'Tomorrow';
  if (isYesterday(parsed)) return 'Yesterday';
  return format(parsed, 'EEE, MMM d');
}

export function formatClockTime(time24: string): string {
  const parsed = parse(time24, 'HH:mm', new Date());
  if (Number.isNaN(parsed.getTime())) return time24;
  return format(parsed, 'h:mm a');
}

export function formatAlarmTimestamp(ms: number): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  if (isToday(d)) return `Today, ${format(d, 'h:mm a')}`;
  if (isTomorrow(d)) return `Tomorrow, ${format(d, 'h:mm a')}`;
  return format(d, 'MMM d, h:mm a');
}

export function formatCountdown(targetMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  if (diffSec === 0) return 'Now';
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function buildWeekStrip(centerDateStr: string): {
  dateStr: string;
  dayShort: string;
  dayNum: string;
  isToday: boolean;
}[] {
  const base = parse(centerDateStr, 'yyyy-MM-dd', new Date());
  const start = Number.isNaN(base.getTime()) ? new Date() : base;
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    return {
      dateStr: format(d, 'yyyy-MM-dd'),
      dayShort: format(d, 'EEE'),
      dayNum: format(d, 'd'),
      isToday: isToday(d),
    };
  });
}

export function buildAlarmTriggerKey(taskId: string, alarmAtMs: number): string {
  return `${taskId}_${Math.floor(alarmAtMs / 60_000)}`.slice(0, 40);
}
