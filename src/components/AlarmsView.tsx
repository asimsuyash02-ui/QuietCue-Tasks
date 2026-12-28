import { AlarmClock, Bell, BellRing, Clock, Trash2, Volume2 } from 'lucide-react';
import {
  formatLeadTime,
  formatRepeat,
  formatToneLabel,
  type TaskItem,
} from '../types';
import { playAlarmToneOnce, unlockAudio } from '../utils/alarmAudio';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  formatAlarmTimestamp,
  formatClockTime,
  formatCountdown,
  formatFriendlyDate,
} from '../utils/dateTime';

interface AlarmsViewProps {
  tasks: TaskItem[];
  nowMs: number;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotifications: () => void;
  onToggleAlarm: (task: TaskItem) => void;
  onSnoozeTask: (task: TaskItem, minutes: number) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onPreviewAlarmModal: (task: TaskItem) => void;
}

export function AlarmsView({
  tasks,
  nowMs,
  notificationPermission,
  onRequestNotifications,
  onToggleAlarm,
  onSnoozeTask,
  onEditTask,
  onDeleteTask,
  onPreviewAlarmModal,
}: AlarmsViewProps) {
  const { isIOS, isInstalled } = usePWAInstall();
  const pending = tasks
    .filter((t) => !t.completed)
    .sort((a, b) => a.alarmAtMs - b.alarmAtMs);
  const armedCount = pending.filter((t) => t.alarmEnabled).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F1F5F9]">
            Event Alarms
          </h1>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-[#94A3B8]">
            {armedCount} active {armedCount === 1 ? 'alarm' : 'alarms'} scheduled across {pending.length} pending {pending.length === 1 ? 'event' : 'events'}.
          </p>
        </div>
      </div>

      {notificationPermission === 'default' && (
        <div className="rounded-2xl bg-[#EFF4FF] dark:bg-[#1E293B] border border-[#DBEAFE] dark:border-[#334155] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BellRing className="h-5 w-5 text-[#1A56DB] dark:text-[#93C5FD] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                Enable mobile &amp; browser alerts
              </p>
              <p className="mt-0.5 text-xs text-[#4B5563] dark:text-[#94A3B8]">
                Allow notifications so QuietCue can alert you on iOS, Android, or desktop when another tab is open.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestNotifications}
            className="min-h-[44px] px-4 rounded-xl bg-[#1A56DB] text-white text-sm font-medium hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enable Alerts
          </button>
        </div>
      )}

      {notificationPermission === 'unsupported' && isIOS && !isInstalled && (
        <div className="rounded-2xl bg-[#EFF4FF] dark:bg-[#1E293B] border border-[#DBEAFE] dark:border-[#334155] p-4 flex items-start gap-3">
          <BellRing className="h-5 w-5 text-[#1A56DB] dark:text-[#93C5FD] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              Turn on alerts on iPhone &amp; iPad
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
              Tap <strong className="font-semibold">Share → Add to Home Screen</strong> in Safari and launch QuietCue from your Home Screen to enable iOS notifications. For alarms when the app is closed, export any task as <strong className="font-semibold">.ics</strong> to Apple Calendar.
            </p>
          </div>
        </div>
      )}

      {pending.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] px-6 py-14 text-center">
          <AlarmClock className="mx-auto h-10 w-10 text-[#9CA3AF]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#111827] dark:text-[#F1F5F9]">
            No alarms scheduled
          </h2>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-[#94A3B8]">
            Create a task to automatically arm a timed alarm reminder.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] divide-y divide-[#E5E9F0] dark:divide-[#21262D] overflow-hidden">
          {pending.map((task) => {
            const isPast = task.alarmAtMs < nowMs;
            return (
              <div
                key={task.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-[#111827] dark:text-[#F1F5F9]">
                      {formatClockTime(task.dueTime)}
                    </span>
                    <span
                      className={`font-mono text-xs font-medium tabular-nums ${
                        isPast
                          ? 'text-red-700 dark:text-red-400'
                          : task.alarmEnabled
                            ? 'text-[#1A56DB] dark:text-[#93C5FD]'
                            : 'text-[#9CA3AF]'
                      }`}
                    >
                      {!task.alarmEnabled
                        ? 'Muted'
                        : isPast
                          ? 'Past due'
                          : `in ${formatCountdown(task.alarmAtMs, nowMs)}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="mt-1 text-left text-[15px] font-medium text-[#111827] dark:text-[#F1F5F9] hover:text-[#1A56DB] dark:hover:text-[#93C5FD] transition-colors cursor-pointer truncate block max-w-full"
                  >
                    {task.title}
                  </button>

                  <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#94A3B8]">
                    {formatFriendlyDate(task.dueDate)} · {formatLeadTime(task.alarmLeadMinutes)} · {formatToneLabel(task.alarmTone)} · {formatRepeat(task.repeat, task.repeatDays)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#9CA3AF] dark:text-[#64748B]">
                    Triggers {formatAlarmTimestamp(task.alarmAtMs)}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        playAlarmToneOnce(task.alarmTone);
                      }}
                      aria-label={`Play tone for ${task.title}`}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#4B5563] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] transition-colors cursor-pointer"
                      title="Test tone"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSnoozeTask(task, 10)}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-[#1A56DB] dark:text-[#93C5FD] hover:bg-[#EFF4FF] dark:hover:bg-[#1E293B] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title="Push alarm forward by 10 minutes"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      +10m
                    </button>
                    <button
                      type="button"
                      onClick={() => onPreviewAlarmModal(task)}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title="Test full alarm alert"
                    >
                      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      Ring
                    </button>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={task.alarmEnabled}
                    aria-label={task.alarmEnabled ? `Disable alarm for ${task.title}` : `Enable alarm for ${task.title}`}
                    onClick={() => onToggleAlarm(task)}
                    className={`relative ml-1 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      task.alarmEnabled ? 'bg-[#1A56DB]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                        task.alarmEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                    title="Delete task"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#9CA3AF] dark:text-[#64748B] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
