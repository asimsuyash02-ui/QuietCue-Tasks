import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  parse,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, History, Plus } from 'lucide-react';
import type { TaskItem } from '../types';
import { doesTaskOccurOnDate, formatFriendlyDate, getTodayDateString } from '../utils/dateTime';
import { TaskRow } from './TaskRow';

interface CalendarViewProps {
  tasks: TaskItem[];
  selectedDate: string;
  nowMs: number;
  onSelectDate: (dateStr: string) => void;
  onSelectTask: (task: TaskItem) => void;
  onToggleComplete: (task: TaskItem) => void;
  onToggleAlarm: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onAddForDate: (dateStr: string) => void;
  onOpenDateTasks?: (dateStr: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarView({
  tasks,
  selectedDate,
  nowMs,
  onSelectDate,
  onSelectTask,
  onToggleComplete,
  onToggleAlarm,
  onDeleteTask,
  onAddForDate,
  onOpenDateTasks,
}: CalendarViewProps) {
  const [viewMonth, setViewMonth] = useState(() => {
    const parsed = parse(selectedDate, 'yyyy-MM-dd', new Date());
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  });
  const [showPastDates, setShowPastDates] = useState(false);
  const tasksSectionRef = useRef<HTMLDivElement>(null);
  const todayStr = getTodayDateString();
  const currentMonthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd');
  const isViewingCurrentMonth = format(startOfMonth(viewMonth), 'yyyy-MM-dd') === currentMonthStart;

  useEffect(() => {
    const parsed = parse(selectedDate, 'yyyy-MM-dd', new Date());
    if (!Number.isNaN(parsed.getTime()) && !isSameMonth(parsed, viewMonth)) {
      setViewMonth(parsed);
    }
    // Only react to external selectedDate changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const handleDateClick = (str: string) => {
    onSelectDate(str);
    window.setTimeout(() => {
      tasksSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewMonth));
    const end = endOfWeek(endOfMonth(viewMonth));
    const allDays = eachDayOfInterval({ start, end });
    if (showPastDates || !isViewingCurrentMonth) {
      return allDays;
    }
    const thisWeekStartStr = format(startOfWeek(new Date()), 'yyyy-MM-dd');
    return allDays.filter((d) => format(d, 'yyyy-MM-dd') >= thisWeekStartStr);
  }, [viewMonth, showPastDates, isViewingCurrentMonth]);

  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const day of days) {
      const str = format(day, 'yyyy-MM-dd');
      let count = 0;
      for (const t of tasks) {
        if (!t.completed && doesTaskOccurOnDate(t, str)) {
          count += 1;
        }
      }
      if (count > 0) map.set(str, count);
    }
    return map;
  }, [tasks, days]);

  const pastSavedCount = useMemo(
    () => tasks.filter((t) => t.dueDate < todayStr).length,
    [tasks, todayStr],
  );

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((t) => doesTaskOccurOnDate(t, selectedDate))
        .sort((a, b) => a.dueTime.localeCompare(b.dueTime)),
    [tasks, selectedDate],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F1F5F9]">
          {format(viewMonth, 'MMMM yyyy')}
        </h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const next = !showPastDates;
              setShowPastDates(next);
              if (!next && format(startOfMonth(viewMonth), 'yyyy-MM-dd') < currentMonthStart) {
                setViewMonth(new Date());
                onSelectDate(todayStr);
              }
            }}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer mr-1 ${
              showPastDates
                ? 'bg-[#DBEAFE] text-[#1E3A8A] dark:bg-[#1E3A8A]/60 dark:text-[#BFDBFE]'
                : 'text-[#6B7280] dark:text-[#94A3B8] hover:bg-[#EEF2F6] dark:hover:bg-[#1E293B]'
            }`}
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            {showPastDates ? 'Hide past' : `Past history${pastSavedCount > 0 ? ` (${pastSavedCount})` : ''}`}
          </button>
          {(showPastDates || !isViewingCurrentMonth) && (
            <button
              type="button"
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
              aria-label="Previous month"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#EEF2F6] dark:hover:bg-[#1E293B] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setViewMonth(now);
              onSelectDate(format(now, 'yyyy-MM-dd'));
            }}
            className="min-h-[44px] px-3 rounded-xl text-sm font-medium text-[#1A56DB] dark:text-[#93C5FD] hover:bg-[#EFF4FF] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setViewMonth((m) => addMonths(m, 1))}
            aria-label="Next month"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#EEF2F6] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] p-4 sm:p-5">
        <div className="grid grid-cols-7 mb-2">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2 text-center text-xs font-medium text-[#6B7280] dark:text-[#94A3B8]"
            >
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const str = format(day, 'yyyy-MM-dd');
            const isPastDay = str < todayStr;
            if (!showPastDates && isPastDay) {
              return <div key={str} className="min-h-[48px] sm:min-h-[54px]" aria-hidden="true" />;
            }
            const isSelected = str === selectedDate;
            const inMonth = isSameMonth(day, viewMonth);
            const today = isToday(day);
            const count = countByDate.get(str) ?? 0;

            return (
              <button
                key={str}
                type="button"
                onClick={() => handleDateClick(str)}
                className={`min-h-[48px] sm:min-h-[54px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#1A56DB] text-white'
                    : today
                      ? 'bg-[#EFF4FF] dark:bg-[#1E293B] text-[#1A56DB] dark:text-[#93C5FD]'
                      : isPastDay
                        ? 'text-[#9CA3AF] dark:text-[#64748B] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D]'
                        : inMonth
                          ? 'text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D]'
                          : 'text-[#9CA3AF] dark:text-[#475569] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D]'
                }`}
              >
                <span className="font-mono text-sm font-medium tabular-nums">
                  {format(day, 'd')}
                </span>
                <span
                  className={`font-mono text-[10px] leading-none tabular-nums h-2.5 ${
                    count > 0
                      ? isSelected
                        ? 'text-blue-100'
                        : 'text-[#1A56DB] dark:text-[#93C5FD]'
                      : 'text-transparent'
                  }`}
                >
                  {count > 0 ? count : '0'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div ref={tasksSectionRef} className="space-y-3 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#F1F5F9]">
            {formatFriendlyDate(selectedDate)}
          </h2>
          <div className="flex items-center gap-2">
            {onOpenDateTasks && (
              <button
                type="button"
                onClick={() => onOpenDateTasks(selectedDate)}
                className="min-h-[44px] px-3.5 rounded-xl border border-[#E5E9F0] dark:border-[#30363D] text-xs font-semibold text-[#374151] dark:text-[#CBD5E1] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] transition-colors cursor-pointer"
              >
                Open in Tasks
              </button>
            )}
            <button
              type="button"
              onClick={() => onAddForDate(selectedDate)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] px-4 text-sm font-medium text-[#1A56DB] dark:text-[#93C5FD] hover:bg-[#DBEAFE] dark:hover:bg-[#334155] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Event
            </button>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] overflow-hidden">
          {dayTasks.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-[#6B7280] dark:text-[#94A3B8]">
              No events scheduled for {formatFriendlyDate(selectedDate)}.
            </p>
          ) : (
            dayTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                nowMs={nowMs}
                onSelect={onSelectTask}
                onToggleComplete={onToggleComplete}
                onToggleAlarm={onToggleAlarm}
                onDelete={onDeleteTask}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
