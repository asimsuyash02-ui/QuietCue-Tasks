import { useEffect, useState, type FormEvent } from 'react';
import { Bell, CalendarPlus, Trash2, Volume2, X } from 'lucide-react';
import {
  CATEGORIES,
  DAY_OPTIONS,
  LEAD_TIME_OPTIONS,
  PRIORITIES,
  REPEAT_OPTIONS,
  TASK_LIMITS,
  TONE_OPTIONS,
  formatLeadTime,
  formatRepeat,
  type AlarmRepeat,
  type AlarmTone,
  type LeadTimeMinutes,
  type TaskCategory,
  type TaskDraft,
  type TaskItem,
  type TaskPriority,
} from '../types';
import { playAlarmToneOnce, unlockAudio } from '../utils/alarmAudio';
import {
  alignDueDateToRepeat,
  computeAlarmAtMs,
  getSuggestedTimeString,
  getTodayDateString,
  parseDueDateTime,
} from '../utils/dateTime';
import { downloadTaskIcs } from '../utils/icsExport';

interface TaskSheetProps {
  open: boolean;
  editingTask: TaskItem | null;
  defaultDate?: string;
  defaultTone: AlarmTone;
  defaultLeadMinutes: LeadTimeMinutes;
  onClose: () => void;
  onSave: (draft: TaskDraft, taskId?: string) => Promise<void>;
  onDelete?: (taskId: string) => Promise<void>;
}

export function TaskSheet({
  open,
  editingTask,
  defaultDate,
  defaultTone,
  defaultLeadMinutes,
  onClose,
  onSave,
  onDelete,
}: TaskSheetProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Work');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState(getTodayDateString());
  const [dueTime, setDueTime] = useState(getSuggestedTimeString(30));
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [alarmLeadMinutes, setAlarmLeadMinutes] = useState<LeadTimeMinutes>(defaultLeadMinutes);
  const [alarmTone, setAlarmTone] = useState<AlarmTone>(defaultTone);
  const [repeat, setRepeat] = useState<AlarmRepeat>('once');
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (editingTask) {
      setTitle(editingTask.title);
      setNotes(editingTask.notes);
      setCategory(editingTask.category);
      setPriority(editingTask.priority);
      setDueDate(editingTask.dueDate);
      setDueTime(editingTask.dueTime);
      setAlarmEnabled(editingTask.alarmEnabled);
      setAlarmLeadMinutes(editingTask.alarmLeadMinutes);
      setAlarmTone(editingTask.alarmTone);
      setRepeat(editingTask.repeat);
      setRepeatDays(editingTask.repeatDays ?? []);
    } else {
      setTitle('');
      setNotes('');
      setCategory('Work');
      setPriority('Medium');
      setDueDate(defaultDate || getTodayDateString());
      setDueTime(getSuggestedTimeString(30));
      setAlarmEnabled(true);
      setAlarmLeadMinutes(defaultLeadMinutes);
      setAlarmTone(defaultTone);
      setRepeat('once');
      setRepeatDays([]);
    }
  }, [open, editingTask, defaultDate, defaultTone, defaultLeadMinutes]);

  const toggleRepeatDay = (dayValue: number) => {
    setRepeatDays((prev) => {
      const next = prev.includes(dayValue)
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue].sort((a, b) => a - b);
      return next;
    });
  };

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Please enter a task title.');
      return;
    }
    if (trimmed.length > TASK_LIMITS.titleMax) {
      setFormError(`Title must be ${TASK_LIMITS.titleMax} characters or fewer.`);
      return;
    }
    if (!TASK_LIMITS.dueDateRegex.test(dueDate)) {
      setFormError('Please pick a valid due date.');
      return;
    }
    if (!TASK_LIMITS.dueTimeRegex.test(dueTime)) {
      setFormError('Please pick a valid alarm time.');
      return;
    }

    if (repeat === 'custom' && repeatDays.length === 0) {
      setFormError('Please select at least one day of the week to repeat.');
      return;
    }

    const normalizedDays = repeat === 'custom' ? [...repeatDays].sort((a, b) => a - b) : [];
    const effectiveDueDate = alignDueDateToRepeat(dueDate, repeat, normalizedDays);
    const now = Date.now();
    const dueMs = parseDueDateTime(effectiveDueDate, dueTime).getTime();
    const alarmMs = computeAlarmAtMs(effectiveDueDate, dueTime, alarmLeadMinutes);

    if (dueMs <= now) {
      setFormError('You cannot set a task or alarm for a past time. Please choose a future time.');
      return;
    }
    if (alarmEnabled && alarmMs <= now) {
      setFormError(
        `With "${formatLeadTime(alarmLeadMinutes)}", this alarm would ring in the past. Pick a later time or shorter reminder.`,
      );
      return;
    }

    setSubmitting(true);
    setFormError(null);
    unlockAudio();
    try {
      await onSave(
        {
          title: trimmed,
          notes: notes.trim().slice(0, TASK_LIMITS.notesMax),
          category,
          priority,
          dueDate,
          dueTime,
          alarmEnabled,
          alarmLeadMinutes,
          alarmTone,
          repeat,
          repeatDays: repeat === 'custom' ? [...repeatDays].sort((a, b) => a - b) : [],
        },
        editingTask?.id,
      );
      onClose();
    } catch {
      setFormError('Could not save task right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-sheet-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] animate-sheet-in overflow-hidden">
        {/* Mobile Bottom Sheet Drag Handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="h-1.5 w-10 rounded-full bg-[#CBD5E1] dark:bg-[#334155]" />
        </div>

        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E5E9F0] dark:border-[#21262D] shrink-0">
          <h2
            id="task-sheet-heading"
            className="text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]"
          >
            {editingTask ? 'Edit Task & Alarm' : 'New Task & Alarm'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task form"
            className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            <div>
              <label
                htmlFor="task-title-input"
                className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                What needs to be done?
              </label>
              <input
                id="task-title-input"
                type="text"
                autoFocus
                required
                maxLength={TASK_LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Submit quarterly report"
                className="w-full min-h-[48px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-4 text-base sm:text-[15px] text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#9CA3AF] focus:border-[#1A56DB] focus:bg-white dark:focus:bg-[#0D1117] outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="task-date-input"
                  className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
                >
                  Date
                </label>
                <input
                  id="task-date-input"
                  type="date"
                  required
                  min={getTodayDateString()}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3.5 text-base sm:text-sm font-mono tabular-nums text-[#111827] dark:text-[#F1F5F9] focus:border-[#1A56DB] outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="task-time-input"
                  className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
                >
                  Event time
                </label>
                <input
                  id="task-time-input"
                  type="time"
                  required
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3.5 text-base sm:text-sm font-mono tabular-nums text-[#111827] dark:text-[#F1F5F9] focus:border-[#1A56DB] outline-none"
                />
              </div>
            </div>

            {/* Repeat Schedule Group (Every day or specific days of week) */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="task-repeat-select"
                  className="text-sm font-medium text-[#374151] dark:text-[#CBD5E1]"
                >
                  Repeat
                </label>
                {repeat !== 'once' && (
                  <span className="text-xs text-[#1A56DB] dark:text-[#93C5FD]">
                    {formatRepeat(repeat, repeatDays)}
                  </span>
                )}
              </div>
              <select
                id="task-repeat-select"
                value={repeat}
                onChange={(e) => {
                  const nextRepeat = e.target.value as AlarmRepeat;
                  setRepeat(nextRepeat);
                  if (nextRepeat === 'custom' && repeatDays.length === 0) {
                    const parsedDay = new Date(`${dueDate}T12:00:00`).getDay();
                    setRepeatDays(Number.isNaN(parsedDay) ? [1] : [parsedDay]);
                  }
                }}
                className="w-full min-h-[46px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3.5 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
              >
                {REPEAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {repeat === 'custom' && (
                <div className="pt-1 space-y-2.5">
                  <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Select days of week">
                    {DAY_OPTIONS.map((day) => {
                      const active = repeatDays.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          aria-pressed={active}
                          aria-label={day.label}
                          onClick={() => toggleRepeatDay(day.value)}
                          className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1A56DB] text-white'
                              : 'bg-[#EEF2F6] dark:bg-[#0D1117] text-[#4B5563] dark:text-[#94A3B8] hover:bg-[#DBEAFE] dark:hover:bg-[#1E293B]'
                          }`}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setRepeatDays([0, 1, 2, 3, 4, 5, 6])}
                      className="text-[#1A56DB] dark:text-[#93C5FD] hover:underline font-medium cursor-pointer"
                    >
                      All days
                    </button>
                    <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#475569]">·</span>
                    <button
                      type="button"
                      onClick={() => setRepeatDays([1, 2, 3, 4, 5])}
                      className="text-[#1A56DB] dark:text-[#93C5FD] hover:underline font-medium cursor-pointer"
                    >
                      Mon–Fri
                    </button>
                    <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#475569]">·</span>
                    <button
                      type="button"
                      onClick={() => setRepeatDays([0, 6])}
                      className="text-[#1A56DB] dark:text-[#93C5FD] hover:underline font-medium cursor-pointer"
                    >
                      Weekends
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Alarm Configuration Group */}
            <div className="rounded-2xl bg-[#F7F9FC] dark:bg-[#0D1117] p-4 space-y-4 border border-[#E5E9F0] dark:border-[#21262D]">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 text-[#1A56DB] dark:text-[#93C5FD]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                    Event Alarm
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={alarmEnabled}
                  onClick={() => setAlarmEnabled((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    alarmEnabled ? 'bg-[#1A56DB]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                      alarmEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {alarmEnabled && (
                <div className="space-y-4 pt-1">
                  <div>
                    <label
                      htmlFor="alarm-lead-select"
                      className="block text-xs font-medium text-[#4B5563] dark:text-[#94A3B8] mb-1.5"
                    >
                      Remind me
                    </label>
                    <select
                      id="alarm-lead-select"
                      value={alarmLeadMinutes}
                      onChange={(e) => setAlarmLeadMinutes(Number(e.target.value) as LeadTimeMinutes)}
                      className="w-full min-h-[44px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-white dark:bg-[#161B22] px-3 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
                    >
                      {LEAD_TIME_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {formatLeadTime(m)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="alarm-tone-select"
                      className="block text-xs font-medium text-[#4B5563] dark:text-[#94A3B8] mb-1.5"
                    >
                      Alarm tone
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        id="alarm-tone-select"
                        value={alarmTone}
                        onChange={(e) => setAlarmTone(e.target.value as AlarmTone)}
                        className="flex-1 min-h-[44px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-white dark:bg-[#161B22] px-3 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
                      >
                        {TONE_OPTIONS.map((tone) => (
                          <option key={tone.value} value={tone.value}>
                            {tone.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          unlockAudio();
                          playAlarmToneOnce(alarmTone);
                        }}
                        aria-label="Preview alarm tone"
                        className="min-h-[44px] px-4 rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-white dark:bg-[#161B22] text-sm font-medium text-[#1A56DB] dark:text-[#93C5FD] hover:bg-[#EFF4FF] dark:hover:bg-[#1E293B] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        Test
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5">
                  Category
                </span>
                <select
                  aria-label="Task category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TaskCategory)}
                  className="w-full min-h-[44px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5">
                  Priority
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF2F6] dark:bg-[#0D1117]">
                  {PRIORITIES.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        priority === p
                          ? 'bg-white dark:bg-[#161B22] text-[#1A56DB] dark:text-[#93C5FD]'
                          : 'text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="task-notes-input"
                className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                Notes
              </label>
              <textarea
                id="task-notes-input"
                rows={3}
                maxLength={TASK_LIMITS.notesMax}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional details, location, or checklist items..."
                className="w-full rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] p-3.5 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#9CA3AF] focus:border-[#1A56DB] outline-none resize-none"
              />
            </div>

            {editingTask && (
              <div className="rounded-2xl bg-[#EFF4FF] dark:bg-[#1E293B]/60 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                    Need it to ring when closed?
                  </p>
                  <p className="text-[11px] text-[#4B5563] dark:text-[#94A3B8]">
                    Export as a calendar alarm (.ics) for Apple Calendar or Android Calendar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadTaskIcs(editingTask)}
                  className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#161B22] border border-[#DBEAFE] dark:border-[#334155] text-xs font-semibold text-[#1A56DB] dark:text-[#93C5FD] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#DBEAFE]/40 transition-colors"
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  Export .ics
                </button>
              </div>
            )}

            {formError && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {formError}
              </p>
            )}
          </div>

          <div className="px-6 py-4 pb-safe border-t border-[#E5E9F0] dark:border-[#21262D] flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-[#161B22]">
            {editingTask && onDelete ? (
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setSubmitting(true);
                  try {
                    await onDelete(editingTask.id);
                    onClose();
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#4B5563] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 rounded-xl bg-[#1A56DB] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Saving...' : editingTask ? 'Save Changes' : 'Save Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
