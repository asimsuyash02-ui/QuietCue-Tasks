import { useMemo } from 'react';
import { CalendarX2, Trash2, X } from 'lucide-react';
import { DAY_OPTIONS, formatRepeat, type TaskItem } from '../types';
import { formatClockTime, formatFriendlyDate, getEffectiveRepeatDays } from '../utils/dateTime';

interface DeleteRepeatDialogProps {
  task: TaskItem;
  targetDate: string;
  onClose: () => void;
  onSkipSingleDate: (task: TaskItem, dateStr: string) => Promise<void>;
  onRemoveWeekday: (task: TaskItem, dayToRemove: number) => Promise<void>;
  onDeleteEveryDay: (taskId: string) => Promise<void>;
}

export function DeleteRepeatDialog({
  task,
  targetDate,
  onClose,
  onSkipSingleDate,
  onRemoveWeekday,
  onDeleteEveryDay,
}: DeleteRepeatDialogProps) {
  const activeDays = useMemo(
    () => getEffectiveRepeatDays(task.repeat, task.dueDate, task.repeatDays),
    [task.repeat, task.dueDate, task.repeatDays],
  );

  const canRemoveSingleDay = activeDays.length > 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-repeat-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] p-6 pb-safe animate-sheet-in space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="delete-repeat-title"
              className="text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]"
            >
              Delete repeating task
            </h2>
            <p className="mt-1 text-sm text-[#6B7280] dark:text-[#94A3B8] truncate">
              {task.title} · {formatClockTime(task.dueTime)} · {formatRepeat(task.repeat, task.repeatDays)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel delete"
            className="flex min-h-[44px] min-w-[44px] -mr-2 -mt-2 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2.5">
          {/* Option 1: Remove only this single date */}
          <button
            type="button"
            onClick={() => void onSkipSingleDate(task, targetDate)}
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl border border-[#E5E9F0] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] hover:border-[#1A56DB] text-left flex items-center gap-3.5 transition-colors cursor-pointer"
          >
            <CalendarX2 className="h-5 w-5 text-[#1A56DB] dark:text-[#93C5FD] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                Remove from {formatFriendlyDate(targetDate)} only
              </p>
              <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                Skips this date and keeps all other scheduled days.
              </p>
            </div>
          </button>

          {/* Option 2: Remove specific days of the week */}
          {canRemoveSingleDay && (
            <div className="rounded-2xl border border-[#E5E9F0] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] p-4 space-y-2.5">
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  Or remove a specific day of week
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                  Tap a day below to stop repeating this task on that day.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeDays.map((dayVal) => {
                  const info = DAY_OPTIONS.find((d) => d.value === dayVal);
                  if (!info) return null;
                  return (
                    <button
                      key={dayVal}
                      type="button"
                      onClick={() => void onRemoveWeekday(task, dayVal)}
                      className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#161B22] border border-[#D1D5DB] dark:border-[#30363D] text-xs font-semibold text-[#374151] dark:text-[#CBD5E1] hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{info.label}</span>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Option 3: Delete from every day */}
          <button
            type="button"
            onClick={() => void onDeleteEveryDay(task.id)}
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-left flex items-center gap-3.5 transition-colors cursor-pointer"
          >
            <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">
                Delete from every day
              </p>
              <p className="text-xs text-red-100">
                Permanently removes this entire repeating task and its alarms.
              </p>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl text-sm font-medium text-[#4B5563] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] transition-colors cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
