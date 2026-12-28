import { Bell, BellOff, Check, Trash2 } from 'lucide-react';
import { formatLeadTime, formatRepeat, type TaskItem } from '../types';
import { formatClockTime, formatCountdown, formatFriendlyDate } from '../utils/dateTime';

interface TaskRowProps {
  task: TaskItem;
  nowMs: number;
  selected?: boolean;
  onSelect: (task: TaskItem) => void;
  onToggleComplete: (task: TaskItem) => void;
  onToggleAlarm: (task: TaskItem) => void;
  onDelete: (taskId: string) => void;
}

export function TaskRow({
  task,
  nowMs,
  selected = false,
  onSelect,
  onToggleComplete,
  onToggleAlarm,
  onDelete,
}: TaskRowProps) {
  const isOverdue = !task.completed && task.alarmAtMs < nowMs;
  const countdown =
    !task.completed && task.alarmEnabled && !isOverdue
      ? formatCountdown(task.alarmAtMs, nowMs)
      : null;

  const priorityLabelColor =
    task.priority === 'High'
      ? 'text-red-700 dark:text-red-400'
      : task.priority === 'Medium'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-[#6B7280] dark:text-[#94A3B8]';

  return (
    <div
      className={`group flex items-center gap-1 px-2 sm:px-3 py-2.5 min-h-[68px] border-b border-[#E5E9F0] dark:border-[#21262D] last:border-b-0 transition-colors ${
        selected
          ? 'bg-[#EFF4FF] dark:bg-[#1E293B]/70'
          : 'hover:bg-[#F7F9FC] dark:hover:bg-[#161B22]/80'
      }`}
    >
      {/* 44x44 minimum touch target for Material checkbox */}
      <button
        type="button"
        onClick={() => onToggleComplete(task)}
        aria-label={task.completed ? `Mark ${task.title} incomplete` : `Mark ${task.title} done`}
        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl hover:bg-[#DBEAFE]/60 dark:hover:bg-[#1E3A8A]/40 transition-colors cursor-pointer"
      >
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors ${
            task.completed
              ? 'border-[#1A56DB] bg-[#1A56DB] text-white'
              : task.priority === 'High'
                ? 'border-red-500 dark:border-red-400'
                : 'border-[#94A3B8] dark:border-[#64748B] group-hover:border-[#1A56DB]'
          }`}
        >
          {task.completed && <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />}
        </span>
      </button>

      {/* Main clickable task area */}
      <button
        type="button"
        onClick={() => onSelect(task)}
        className="flex-1 min-w-0 py-1 text-left cursor-pointer"
      >
        <div className="flex items-baseline justify-between gap-3">
          <p
            className={`text-[15px] font-medium truncate ${
              task.completed
                ? 'line-through text-[#9CA3AF] dark:text-[#64748B]'
                : 'text-[#111827] dark:text-[#F1F5F9]'
            }`}
          >
            {task.title}
          </p>
          <span
            className={`font-mono text-xs font-medium tabular-nums shrink-0 ${
              isOverdue
                ? 'text-red-700 dark:text-red-400'
                : task.completed
                  ? 'text-[#9CA3AF] dark:text-[#64748B]'
                  : 'text-[#1A56DB] dark:text-[#93C5FD]'
            }`}
          >
            {isOverdue ? 'Past due' : countdown ?? formatClockTime(task.dueTime)}
          </span>
        </div>

        {/* Zero-pill unboxed metadata with middle dot separators */}
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#6B7280] dark:text-[#94A3B8]">
          <span className="tabular-nums">
            {formatFriendlyDate(task.dueDate)}, {formatClockTime(task.dueTime)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{task.category}</span>
          <span aria-hidden="true">·</span>
          <span className={task.completed ? '' : priorityLabelColor}>{task.priority}</span>
          <span aria-hidden="true">·</span>
          <span>{formatLeadTime(task.alarmLeadMinutes)}</span>
          {task.repeat !== 'once' && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatRepeat(task.repeat, task.repeatDays)}</span>
            </>
          )}
        </div>
      </button>

      {/* 44x44 minimum touch targets for alarm toggle and delete */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => onToggleAlarm(task)}
          disabled={task.completed}
          aria-label={task.alarmEnabled ? `Mute alarm for ${task.title}` : `Enable alarm for ${task.title}`}
          title={task.alarmEnabled ? 'Alarm active — tap to mute' : 'Alarm muted — tap to enable'}
          className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            task.alarmEnabled && !task.completed
              ? 'text-[#1A56DB] dark:text-[#93C5FD] hover:bg-[#DBEAFE]/60 dark:hover:bg-[#1E3A8A]/40'
              : 'text-[#9CA3AF] dark:text-[#64748B] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D]'
          }`}
        >
          {task.alarmEnabled ? (
            <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <BellOff className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onDelete(task.id)}
          aria-label={`Delete ${task.title}`}
          title="Delete task"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#9CA3AF] dark:text-[#64748B] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
        >
          <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
