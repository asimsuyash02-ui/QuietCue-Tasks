import { AlarmClock, Bell, Pencil, Plus, Trash2, Volume2 } from 'lucide-react';
import {
  formatLeadTime,
  formatRepeat,
  formatToneLabel,
  type TaskItem,
} from '../types';
import { playAlarmToneOnce, unlockAudio } from '../utils/alarmAudio';
import {
  formatAlarmTimestamp,
  formatClockTime,
  formatCountdown,
  formatFriendlyDate,
} from '../utils/dateTime';

interface InspectorPanelProps {
  nextAlarm: TaskItem | null;
  selectedTask: TaskItem | null;
  todayTotal: number;
  todayCompleted: number;
  activeAlarmCount: number;
  overdueCount: number;
  nowMs: number;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onNewTask: () => void;
}

export function InspectorPanel({
  nextAlarm,
  selectedTask,
  todayTotal,
  todayCompleted,
  activeAlarmCount,
  overdueCount,
  nowMs,
  onEditTask,
  onDeleteTask,
  onNewTask,
}: InspectorPanelProps) {
  const ratio = todayTotal > 0 ? Math.min(1, todayCompleted / todayTotal) : 0;
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <aside className="space-y-5">
      {/* Next Alarm Live Countdown */}
      <div className="rounded-3xl bg-[#1A56DB] text-white p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-blue-100">Next Scheduled Alarm</span>
          <AlarmClock className="h-4 w-4 text-blue-100" aria-hidden="true" />
        </div>

        {nextAlarm ? (
          <div className="mt-4">
            <p className="font-mono text-3xl font-semibold tracking-tight tabular-nums">
              {formatCountdown(nextAlarm.alarmAtMs, nowMs)}
            </p>
            <p className="mt-2 text-base font-semibold leading-snug text-white line-clamp-2">
              {nextAlarm.title}
            </p>
            <p className="mt-1 text-xs text-blue-100 tabular-nums">
              {formatAlarmTimestamp(nextAlarm.alarmAtMs)} · {formatLeadTime(nextAlarm.alarmLeadMinutes)}
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  playAlarmToneOnce(nextAlarm.alarmTone);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                Test Tone
              </button>
              <button
                type="button"
                onClick={() => onEditTask(nextAlarm)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white text-[#1E3A8A] hover:bg-blue-50 px-3.5 text-xs font-semibold transition-colors cursor-pointer"
              >
                Edit Alarm
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-sm leading-relaxed text-blue-100">
              No upcoming alarms armed. Add a task to keep your schedule on track.
            </p>
            <button
              type="button"
              onClick={onNewTask}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white text-[#1E3A8A] hover:bg-blue-50 px-4 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Schedule Event
            </button>
          </div>
        )}
      </div>

      {/* Daily Progress Ring */}
      <div className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] p-5">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 68 68" aria-hidden="true">
              <circle
                cx="34"
                cy="34"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-[#E5E9F0] dark:text-[#21262D]"
              />
              <circle
                cx="34"
                cy="34"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="text-[#1A56DB] dark:text-[#60A5FA] transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-semibold tabular-nums text-[#111827] dark:text-[#F1F5F9]">
              {Math.round(ratio * 100)}%
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              Today&apos;s Progress
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
              {todayCompleted} of {todayTotal} tasks completed
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[#E5E9F0] dark:border-[#21262D] grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">Armed Alarms</p>
            <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#111827] dark:text-[#F1F5F9]">
              {activeAlarmCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">Past Due</p>
            <p
              className={`mt-0.5 font-mono text-xl font-semibold tabular-nums ${
                overdueCount > 0
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-[#111827] dark:text-[#F1F5F9]'
              }`}
            >
              {overdueCount}
            </p>
          </div>
        </div>
      </div>

      {/* Selected Task Detail Inspector */}
      {selectedTask && (
        <div className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                {selectedTask.category} · {selectedTask.priority} priority
              </p>
              <h3 className="mt-1 text-base font-semibold text-[#111827] dark:text-[#F1F5F9] leading-snug">
                {selectedTask.title}
              </h3>
            </div>
            <Bell
              className={`h-4 w-4 shrink-0 mt-1 ${
                selectedTask.alarmEnabled
                  ? 'text-[#1A56DB] dark:text-[#93C5FD]'
                  : 'text-[#9CA3AF]'
              }`}
              aria-hidden="true"
            />
          </div>

          <dl className="space-y-2 text-xs border-t border-[#E5E9F0] dark:border-[#21262D] pt-3">
            <div className="flex justify-between gap-2">
              <dt className="text-[#6B7280] dark:text-[#94A3B8]">Scheduled</dt>
              <dd className="font-mono tabular-nums text-[#111827] dark:text-[#F1F5F9]">
                {formatFriendlyDate(selectedTask.dueDate)}, {formatClockTime(selectedTask.dueTime)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6B7280] dark:text-[#94A3B8]">Alarm alert</dt>
              <dd className="text-[#111827] dark:text-[#F1F5F9]">
                {selectedTask.alarmEnabled
                  ? `${formatLeadTime(selectedTask.alarmLeadMinutes)} · ${formatToneLabel(selectedTask.alarmTone)}`
                  : 'Muted'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#6B7280] dark:text-[#94A3B8]">Repeat</dt>
              <dd className="text-[#111827] dark:text-[#F1F5F9]">
                {formatRepeat(selectedTask.repeat, selectedTask.repeatDays)}
              </dd>
            </div>
          </dl>

          {selectedTask.notes && (
            <p className="text-sm leading-relaxed text-[#4B5563] dark:text-[#CBD5E1] pt-1">
              {selectedTask.notes}
            </p>
          )}

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => onEditTask(selectedTask)}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-[#1A56DB] dark:text-[#93C5FD] text-xs font-semibold hover:bg-[#DBEAFE] dark:hover:bg-[#334155] transition-colors cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Task
            </button>
            <button
              type="button"
              onClick={() => onDeleteTask(selectedTask.id)}
              aria-label="Delete selected task"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
