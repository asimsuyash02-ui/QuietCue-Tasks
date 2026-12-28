import { BellRing, Check, Clock, VolumeX } from 'lucide-react';
import { formatLeadTime, type TaskItem } from '../types';
import { formatClockTime, formatFriendlyDate } from '../utils/dateTime';

interface AlarmRingingModalProps {
  task: TaskItem;
  onSnooze: (minutes: number) => void;
  onComplete: () => void;
  onDismiss: () => void;
}

export function AlarmRingingModal({
  task,
  onSnooze,
  onComplete,
  onDismiss,
}: AlarmRingingModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0D1117]/75 backdrop-blur-sm p-0 sm:p-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ringing-alarm-title"
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] p-7 pb-safe sm:p-8 animate-sheet-in text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DBEAFE] dark:bg-[#1E3A8A] text-[#1A56DB] dark:text-[#93C5FD] animate-alarm-bell">
          <BellRing className="h-8 w-8" aria-hidden="true" />
        </div>

        <p className="font-mono text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F1F5F9] tabular-nums">
          {formatClockTime(task.dueTime)}
        </p>

        <h2
          id="ringing-alarm-title"
          className="mt-3 text-xl font-semibold text-[#111827] dark:text-[#F1F5F9]"
        >
          {task.title}
        </h2>

        <p className="mt-1.5 text-sm text-[#6B7280] dark:text-[#94A3B8]">
          {formatFriendlyDate(task.dueDate)} · {task.category} · {formatLeadTime(task.alarmLeadMinutes)}
        </p>

        {task.notes && (
          <p className="mt-4 rounded-2xl bg-[#F7F9FC] dark:bg-[#0D1117] px-4 py-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#CBD5E1] text-left">
            {task.notes}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSnooze(5)}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-[#1A56DB] dark:text-[#93C5FD] text-sm font-semibold hover:bg-[#DBEAFE] dark:hover:bg-[#334155] transition-colors cursor-pointer"
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            Snooze 5m
          </button>
          <button
            type="button"
            onClick={() => onSnooze(10)}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-[#1A56DB] dark:text-[#93C5FD] text-sm font-semibold hover:bg-[#DBEAFE] dark:hover:bg-[#334155] transition-colors cursor-pointer"
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            Snooze 10m
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors cursor-pointer"
          >
            <VolumeX className="h-4 w-4" aria-hidden="true" />
            Stop for now
          </button>
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A56DB] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Mark Done
          </button>
        </div>

        <p className="mt-3 text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {task.repeat === 'once'
            ? 'Stop for now silences this alarm without deleting the task.'
            : 'Stop for now silences today and keeps future scheduled days armed.'}
        </p>
      </div>
    </div>
  );
}
