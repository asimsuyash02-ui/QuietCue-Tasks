import type { TaskItem } from '../types';

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function buildLocalStamp(dateStr: string, timeStr: string, addMinutes = 0): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, (mm || 0) + addMinutes, 0);
  return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
}

function buildRRule(task: TaskItem): string | null {
  switch (task.repeat) {
    case 'daily':
      return 'RRULE:FREQ=DAILY';
    case 'weekdays':
      return 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
    case 'weekly':
      return 'RRULE:FREQ=WEEKLY';
    case 'custom': {
      const days = Array.from(new Set(task.repeatDays ?? []))
        .sort((a, b) => a - b)
        .map((d) => ICS_DAYS[d])
        .filter(Boolean);
      if (days.length === 0) return null;
      return `RRULE:FREQ=WEEKLY;BYDAY=${days.join(',')}`;
    }
    default:
      return null;
  }
}

export function downloadTaskIcs(task: TaskItem): void {
  const dtStart = buildLocalStamp(task.dueDate, task.dueTime, 0);
  const dtEnd = buildLocalStamp(task.dueDate, task.dueTime, 30);
  const rrule = buildRRule(task);
  const exdates = (task.excludedDates ?? [])
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .map((d) => buildLocalStamp(d, task.dueTime, 0));

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//QuietCue//Cross-Platform Alarm Export//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:quietcue-${task.id}@local`,
    `DTSTAMP:${buildLocalStamp(task.dueDate, task.dueTime, 0)}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(task.title)}`,
  ];

  if (task.notes) {
    lines.push(`DESCRIPTION:${escapeIcsText(task.notes)}`);
  }
  if (rrule) {
    lines.push(rrule);
  }
  if (exdates.length > 0) {
    lines.push(`EXDATE:${exdates.join(',')}`);
  }

  lines.push(
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(task.title)}`,
    `TRIGGER:-PT${Math.max(0, task.alarmLeadMinutes)}M`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  );

  const blob = new Blob([`${lines.join('\r\n')}\r\n`], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${task.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'event'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revocation so iOS Safari finishes opening the calendar sheet before the blob URL disappears
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
