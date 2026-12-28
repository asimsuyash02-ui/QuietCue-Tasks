import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Calendar,
  CheckSquare,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { AlarmRingingModal } from './components/AlarmRingingModal';
import { AlarmsView } from './components/AlarmsView';
import { CalendarView } from './components/CalendarView';
import { DeleteRepeatDialog } from './components/DeleteRepeatDialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InspectorPanel } from './components/InspectorPanel';
import { OnboardingView } from './components/OnboardingView';
import { ProfileEditModal } from './components/ProfileEditModal';
import { ProfileMenu } from './components/ProfileMenu';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { TaskRow } from './components/TaskRow';
import { TaskSheet } from './components/TaskSheet';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  TASK_LIMITS,
  formatLeadTime,
  type NavTab,
  type ProfileDetails,
  type TaskDraft,
  type TaskFilter,
  type TaskItem,
  type UserPreferences,
} from './types';
import {
  showAlarmNotification,
  startAlarmLoop,
  stopAlarmLoop,
  unlockAudio,
} from './utils/alarmAudio';
import {
  alignDueDateToRepeat,
  buildAlarmTriggerKey,
  buildWeekStrip,
  computeAlarmAtMs,
  computeNextDueDate,
  doesTaskOccurOnDate,
  formatCountdown,
  formatFriendlyDate,
  getEffectiveRepeatDays,
  getTodayDateString,
} from './utils/dateTime';

const DEFAULT_PREFERENCES: Omit<UserPreferences, 'ownerId'> = {
  defaultTone: 'chime',
  defaultLeadMinutes: 5,
  vibrate: true,
  theme: 'system',
};

const TASKS_STORAGE_KEY = 'chimetask_guest_tasks';
const PREFS_STORAGE_KEY = 'chimetask_guest_prefs';
const PROFILE_DETAILS_KEY = 'quietcue_profile_details';

const EMPTY_PROFILE: ProfileDetails = {
  name: '',
  dob: '',
  gender: '',
};

function isProfileComplete(profile: ProfileDetails): boolean {
  return Boolean(profile.name.trim() && profile.dob && profile.gender);
}

function loadProfileDetails(): ProfileDetails {
  try {
    const raw = localStorage.getItem(PROFILE_DETAILS_KEY);
    if (!raw) return EMPTY_PROFILE;
    const parsed = JSON.parse(raw) as Partial<ProfileDetails>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, TASK_LIMITS.displayNameMax) : '',
      dob: typeof parsed.dob === 'string' ? parsed.dob.slice(0, 10) : '',
      gender:
        parsed.gender === 'Female' ||
        parsed.gender === 'Male' ||
        parsed.gender === 'Non-binary' ||
        parsed.gender === 'Prefer not to say'
          ? parsed.gender
          : '',
    };
  } catch {
    return EMPTY_PROFILE;
  }
}

function saveProfileDetails(profile: ProfileDetails): void {
  try {
    localStorage.setItem(PROFILE_DETAILS_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        const t = item as Partial<TaskItem>;
        if (!t.id || !t.title || !t.dueDate || !t.dueTime) return null;
        return {
          ...t,
          ownerId: 'local',
          notes: typeof t.notes === 'string' ? t.notes : '',
          repeatDays: Array.isArray(t.repeatDays) ? t.repeatDays : [],
          excludedDates: Array.isArray(t.excludedDates) ? t.excludedDates : [],
          lastTriggeredKey: typeof t.lastTriggeredKey === 'string' ? t.lastTriggeredKey : '',
          completed: Boolean(t.completed),
          alarmEnabled: typeof t.alarmEnabled === 'boolean' ? t.alarmEnabled : true,
        } as TaskItem;
      })
      .filter((x): x is TaskItem => x !== null)
      .sort((a, b) => a.alarmAtMs - b.alarmAtMs);
  } catch {
    return [];
  }
}

function saveLocalTasks(next: TaskItem[]): void {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ownerId: 'local', ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ownerId: 'local',
      defaultTone: parsed.defaultTone ?? 'chime',
      defaultLeadMinutes: parsed.defaultLeadMinutes ?? 5,
      vibrate: typeof parsed.vibrate === 'boolean' ? parsed.vibrate : true,
      theme: parsed.theme ?? 'system',
    };
  } catch {
    return { ownerId: 'local', ...DEFAULT_PREFERENCES };
  }
}

function saveLocalPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function makeTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  }
  return `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function QuietCueWorkspace() {
  const isOnline = useOnlineStatus();
  const [profile, setProfile] = useState<ProfileDetails>(() => loadProfileDetails());
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [tasks, setTasks] = useState<TaskItem[]>(() => loadLocalTasks());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadLocalPreferences());

  const [activeTab, setActiveTab] = useState<NavTab>('tasks');
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('today');
  const [dateFilter, setDateFilter] = useState<string | null>(null);
  const [showPastDone, setShowPastDone] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [sheetDefaultDate, setSheetDefaultDate] = useState<string | undefined>(undefined);

  const [ringingTask, setRingingTask] = useState<TaskItem | null>(null);
  const [deleteDialogTarget, setDeleteDialogTarget] = useState<{
    task: TaskItem;
    targetDate: string;
  } | null>(null);
  const triggeredKeysRef = useRef<Set<string>>(new Set());

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const hasCompletedProfile = isProfileComplete(profile);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  // Apply light/dark theme to <html>
  useEffect(() => {
    const apply = (pref: UserPreferences['theme']) => {
      const root = document.documentElement;
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldDark = pref === 'dark' || (pref === 'system' && systemDark);
      root.classList.toggle('dark', shouldDark);
    };
    apply(preferences.theme);

    if (preferences.theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => apply('system');
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [preferences.theme]);

  // Global 1-second clock tick for live alarm countdowns and scheduler
  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Unlock Web Audio on the first tap/click so chimes play reliably on iOS Safari
  useEffect(() => {
    const primeAudio = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', primeAudio);
      window.removeEventListener('touchstart', primeAudio);
    };
    window.addEventListener('pointerdown', primeAudio, { passive: true });
    window.addEventListener('touchstart', primeAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', primeAudio);
      window.removeEventListener('touchstart', primeAudio);
    };
  }, []);

  // Re-check Notification.permission when returning from iOS/Android system settings
  useEffect(() => {
    const syncPermission = () => {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setNotificationPermission(Notification.permission);
      }
    };
    document.addEventListener('visibilitychange', syncPermission);
    return () => document.removeEventListener('visibilitychange', syncPermission);
  }, []);

  // Real-time Alarm Scheduler (fires when alarmAtMs <= nowMs within a 10-minute live window)
  useEffect(() => {
    if (!hasCompletedProfile || ringingTask) return;
    const dueAlarm = tasks.find((t) => {
      if (t.completed || !t.alarmEnabled) return false;
      const delta = nowMs - t.alarmAtMs;
      if (delta < 0 || delta > 10 * 60_000) return false;
      const key = buildAlarmTriggerKey(t.id, t.alarmAtMs);
      if (t.lastTriggeredKey === key || triggeredKeysRef.current.has(key)) {
        return false;
      }
      return true;
    });

    if (!dueAlarm) return;
    const triggerKey = buildAlarmTriggerKey(dueAlarm.id, dueAlarm.alarmAtMs);
    triggeredKeysRef.current.add(triggerKey);
    setRingingTask(dueAlarm);
    startAlarmLoop(dueAlarm.alarmTone, preferences.vibrate);
    void showAlarmNotification(
      dueAlarm.title,
      `${dueAlarm.category} · ${formatLeadTime(dueAlarm.alarmLeadMinutes)}`,
      triggerKey,
    );
  }, [tasks, nowMs, ringingTask, hasCompletedProfile, preferences.vibrate]);

  // Ensure looping alarm stops on unmount
  useEffect(() => {
    return () => stopAlarmLoop();
  }, []);

  const commitTasks = (updater: (prev: TaskItem[]) => TaskItem[]) => {
    setTasks((prev) => {
      const next = updater(prev).sort((a, b) => a.alarmAtMs - b.alarmAtMs);
      saveLocalTasks(next);
      return next;
    });
  };

  const handleCompleteOnboarding = (next: ProfileDetails) => {
    unlockAudio();
    setProfile(next);
    saveProfileDetails(next);
    showToast(`Welcome, ${next.name}`);
  };

  const handleSaveProfile = async (next: ProfileDetails) => {
    setProfile(next);
    saveProfileDetails(next);
    showToast('Profile saved');
  };

  const handleResetProfile = () => {
    stopAlarmLoop();
    setRingingTask(null);
    setTasks([]);
    setProfile(EMPTY_PROFILE);
    setPreferences({ ownerId: 'local', ...DEFAULT_PREFERENCES });
    setSelectedTaskId(null);
    setActiveTab('tasks');
    try {
      localStorage.removeItem(TASKS_STORAGE_KEY);
      localStorage.removeItem(PREFS_STORAGE_KEY);
      localStorage.removeItem(PROFILE_DETAILS_KEY);
    } catch {
      // Ignore
    }
    showToast('Profile deleted');
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    unlockAudio();
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        showToast('Alarm notifications enabled');
      }
    } catch {
      showToast('Could not request notification permission');
    }
  };

  const handleUpdatePreferences = async (
    patch: Partial<Pick<UserPreferences, 'defaultTone' | 'defaultLeadMinutes' | 'vibrate' | 'theme'>>,
  ) => {
    const merged: UserPreferences = {
      ...preferences,
      ...patch,
      ownerId: 'local',
    };
    setPreferences(merged);
    saveLocalPreferences(merged);
  };

  const handleToggleQuickTheme = () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    void handleUpdatePreferences({ theme: isCurrentlyDark ? 'light' : 'dark' });
  };

  const handleSaveTask = async (draft: TaskDraft, taskId?: string) => {
    const normalizedDays =
      draft.repeat === 'custom' ? [...draft.repeatDays].sort((a, b) => a - b) : [];
    const effectiveDueDate = alignDueDateToRepeat(draft.dueDate, draft.repeat, normalizedDays);
    const alarmAtMs = computeAlarmAtMs(effectiveDueDate, draft.dueTime, draft.alarmLeadMinutes);

    if (taskId) {
      commitTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                title: draft.title.slice(0, TASK_LIMITS.titleMax),
                notes: draft.notes.slice(0, TASK_LIMITS.notesMax),
                category: draft.category,
                priority: draft.priority,
                dueDate: effectiveDueDate,
                dueTime: draft.dueTime,
                alarmEnabled: draft.alarmEnabled,
                alarmLeadMinutes: draft.alarmLeadMinutes,
                alarmTone: draft.alarmTone,
                repeat: draft.repeat,
                repeatDays: normalizedDays,
                alarmAtMs,
                lastTriggeredKey: '',
                completed: false,
              }
            : t,
        ),
      );
      showToast('Task and alarm updated');
      return;
    }

    const newId = makeTaskId();
    const newTask: TaskItem = {
      id: newId,
      ownerId: 'local',
      title: draft.title.slice(0, TASK_LIMITS.titleMax),
      notes: draft.notes.slice(0, TASK_LIMITS.notesMax),
      category: draft.category,
      priority: draft.priority,
      dueDate: effectiveDueDate,
      dueTime: draft.dueTime,
      alarmEnabled: draft.alarmEnabled,
      alarmLeadMinutes: draft.alarmLeadMinutes,
      alarmTone: draft.alarmTone,
      repeat: draft.repeat,
      repeatDays: normalizedDays,
      excludedDates: [],
      alarmAtMs,
      lastTriggeredKey: '',
      completed: false,
    };
    commitTasks((prev) => [...prev, newTask]);
    setSelectedTaskId(newId);
    const isFutureDate = effectiveDueDate > getTodayDateString();
    showToast(
      isFutureDate
        ? `Saved to Upcoming (${formatFriendlyDate(effectiveDueDate)})`
        : draft.alarmEnabled
          ? 'Task created with alarm armed'
          : 'Task created',
    );
  };

  const handleToggleComplete = async (task: TaskItem) => {
    unlockAudio();
    if (!task.completed && task.repeat !== 'once') {
      const nextDue = computeNextDueDate(
        task.dueDate,
        task.repeat,
        task.repeatDays,
        task.excludedDates,
      );
      if (nextDue) {
        const nextAlarmAtMs = computeAlarmAtMs(nextDue, task.dueTime, task.alarmLeadMinutes);
        commitTasks((prev) =>
          prev.map((t) =>
            t.id === task.id
              ? {
                  ...t,
                  dueDate: nextDue,
                  alarmAtMs: nextAlarmAtMs,
                  lastTriggeredKey: '',
                  completed: false,
                }
              : t,
          ),
        );
        showToast(`Completed — next alarm set for ${nextDue}`);
        return;
      }
    }
    commitTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: !t.completed } : t)),
    );
  };

  const handleToggleAlarm = async (task: TaskItem) => {
    unlockAudio();
    commitTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, alarmEnabled: !t.alarmEnabled } : t)),
    );
    showToast(!task.alarmEnabled ? 'Alarm armed' : 'Alarm muted');
  };

  const handleSnoozeTask = async (task: TaskItem, minutes: number) => {
    stopAlarmLoop();
    setRingingTask(null);
    const nextAlarmMs = Math.max(Date.now(), task.alarmAtMs) + minutes * 60_000;
    commitTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, alarmAtMs: nextAlarmMs, lastTriggeredKey: '' } : t,
      ),
    );
    showToast(`Snoozed for ${minutes} minutes`);
  };

  const handleDismissAlarm = async (task: TaskItem) => {
    stopAlarmLoop();
    setRingingTask(null);
    const triggerKey = buildAlarmTriggerKey(task.id, task.alarmAtMs);
    triggeredKeysRef.current.add(triggerKey);

    if (task.repeat !== 'once') {
      const nextDue = computeNextDueDate(
        task.dueDate,
        task.repeat,
        task.repeatDays,
        task.excludedDates,
      );
      if (nextDue) {
        const nextAlarmAtMs = computeAlarmAtMs(nextDue, task.dueTime, task.alarmLeadMinutes);
        commitTasks((prev) =>
          prev.map((t) =>
            t.id === task.id
              ? {
                  ...t,
                  dueDate: nextDue,
                  alarmAtMs: nextAlarmAtMs,
                  lastTriggeredKey: triggerKey,
                  completed: false,
                }
              : t,
          ),
        );
        showToast(`Stopped for now — next alarm on ${nextDue}`);
        return;
      }
    }
    commitTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, lastTriggeredKey: triggerKey } : t)),
    );
    showToast('Alarm stopped for now');
  };

  const handleDeleteTask = async (taskId: string) => {
    setDeleteDialogTarget(null);
    commitTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (selectedTaskId === taskId) setSelectedTaskId(null);
    showToast('Task deleted');
  };

  const requestDeleteTask = (task: TaskItem, targetDate?: string) => {
    if (task.repeat !== 'once' && !task.completed) {
      setDeleteDialogTarget({
        task,
        targetDate: targetDate || task.dueDate,
      });
      return;
    }
    void handleDeleteTask(task.id);
  };

  const handleSkipSingleDate = async (task: TaskItem, dateStr: string) => {
    setDeleteDialogTarget(null);
    const nextExcluded = Array.from(new Set([...(task.excludedDates ?? []), dateStr])).slice(-60);
    const nextDue =
      dateStr === task.dueDate
        ? computeNextDueDate(task.dueDate, task.repeat, task.repeatDays, nextExcluded) ??
          task.dueDate
        : alignDueDateToRepeat(task.dueDate, task.repeat, task.repeatDays, nextExcluded);
    const nextAlarmAtMs = computeAlarmAtMs(nextDue, task.dueTime, task.alarmLeadMinutes);

    commitTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              excludedDates: nextExcluded,
              dueDate: nextDue,
              alarmAtMs: nextAlarmAtMs,
              lastTriggeredKey: '',
            }
          : t,
      ),
    );
    showToast(`Removed from ${dateStr} only`);
  };

  const handleRemoveWeekday = async (task: TaskItem, dayToRemove: number) => {
    setDeleteDialogTarget(null);
    const remaining = getEffectiveRepeatDays(task.repeat, task.dueDate, task.repeatDays).filter(
      (d) => d !== dayToRemove,
    );
    if (remaining.length === 0) {
      await handleDeleteTask(task.id);
      return;
    }
    const nextDue = alignDueDateToRepeat(
      task.dueDate,
      'custom',
      remaining,
      task.excludedDates ?? [],
    );
    const nextAlarmAtMs = computeAlarmAtMs(nextDue, task.dueTime, task.alarmLeadMinutes);

    commitTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              repeat: 'custom',
              repeatDays: remaining,
              dueDate: nextDue,
              alarmAtMs: nextAlarmAtMs,
              lastTriggeredKey: '',
            }
          : t,
      ),
    );
    showToast('Updated repeating days');
  };

  const openNewSheet = (dateOverride?: string) => {
    unlockAudio();
    setEditingTask(null);
    setSheetDefaultDate(dateOverride);
    setSheetOpen(true);
  };

  const openEditSheet = (task: TaskItem) => {
    unlockAudio();
    setEditingTask(task);
    setSheetDefaultDate(undefined);
    setSheetOpen(true);
  };

  const todayStr = getTodayDateString();
  const weekStrip = useMemo(() => buildWeekStrip(todayStr), [todayStr]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.category.toLowerCase().includes(q) &&
        !t.notes.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (dateFilter) {
        return doesTaskOccurOnDate(t, dateFilter);
      }
      switch (taskFilter) {
        case 'today':
          return !t.completed && doesTaskOccurOnDate(t, todayStr);
        case 'upcoming':
          return !t.completed && t.dueDate > todayStr;
        case 'overdue':
          return !t.completed && t.alarmAtMs < nowMs;
        case 'done':
          return t.completed && (showPastDone || t.dueDate >= todayStr);
        default:
          return !t.completed;
      }
    });
    if (dateFilter || taskFilter === 'today') {
      return [...list].sort((a, b) => a.dueTime.localeCompare(b.dueTime));
    }
    return list;
  }, [tasks, taskFilter, dateFilter, showPastDone, searchQuery, todayStr, nowMs]);

  const pastCompletedCount = useMemo(
    () => tasks.filter((t) => t.completed && t.dueDate < todayStr).length,
    [tasks, todayStr],
  );

  const todayTasks = useMemo(
    () => tasks.filter((t) => doesTaskOccurOnDate(t, todayStr)),
    [tasks, todayStr],
  );
  const todayCompleted = useMemo(() => todayTasks.filter((t) => t.completed).length, [todayTasks]);
  const activeAlarmCount = useMemo(
    () => tasks.filter((t) => !t.completed && t.alarmEnabled).length,
    [tasks],
  );
  const overdueCount = useMemo(
    () => tasks.filter((t) => !t.completed && t.alarmAtMs < nowMs).length,
    [tasks, nowMs],
  );
  const nextAlarm = useMemo(() => {
    const upcoming = tasks
      .filter((t) => !t.completed && t.alarmEnabled && t.alarmAtMs >= nowMs)
      .sort((a, b) => a.alarmAtMs - b.alarmAtMs);
    return upcoming[0] ?? null;
  }, [tasks, nowMs]);
  const nextTodayAlarm = useMemo(() => {
    const upcomingToday = tasks
      .filter(
        (t) =>
          !t.completed &&
          t.alarmEnabled &&
          doesTaskOccurOnDate(t, todayStr) &&
          t.alarmAtMs >= nowMs,
      )
      .sort((a, b) => a.alarmAtMs - b.alarmAtMs);
    return upcomingToday[0] ?? null;
  }, [tasks, todayStr, nowMs]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? filteredTasks[0] ?? null,
    [tasks, selectedTaskId, filteredTasks],
  );

  if (!hasCompletedProfile) {
    return (
      <OnboardingView
        initialProfile={profile}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  const navItems: { id: NavTab; label: string; icon: typeof CheckSquare }[] = [
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'alarms', label: 'Alarms', icon: AlarmClock },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const filterTabs: { id: TaskFilter; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'overdue', label: 'Past Due' },
    { id: 'done', label: 'Done' },
    { id: 'all', label: 'All' },
  ];

  const profileInitial = (profile.name.trim().slice(0, 1) || 'U').toUpperCase();

  return (
    <div className="min-h-[100dvh] bg-[#F7F9FC] dark:bg-[#0D1117] text-[#111827] dark:text-[#F1F5F9] flex">
      {/* Desktop Material 3 Navigation Rail */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-[#E5E9F0] dark:border-[#21262D] bg-white dark:bg-[#161B22] px-4 py-6 sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="px-3">
            <span className="font-display text-xl font-bold tracking-tight text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap">
              QuietCue
            </span>
          </div>

          <button
            type="button"
            onClick={() => openNewSheet()}
            className="w-full min-h-[48px] rounded-2xl bg-[#1A56DB] text-white text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            New Task
          </button>

          <nav className="space-y-1" aria-label="Main navigation">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#DBEAFE] text-[#1E3A8A] dark:bg-[#1E3A8A]/60 dark:text-[#BFDBFE]'
                      : 'text-[#4B5563] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D]'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                  {id === 'alarms' && activeAlarmCount > 0 && (
                    <span className="ml-auto font-mono text-xs tabular-nums opacity-80">
                      {activeAlarmCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-[#E5E9F0] dark:border-[#21262D]">
          <PWAInstallButton fullWidth />
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] transition-colors text-left cursor-pointer"
          >
            <div className="h-8 w-8 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A] text-[#1A56DB] dark:text-[#BFDBFE] flex items-center justify-center text-xs font-semibold shrink-0">
              {profileInitial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9] truncate">
                {profile.name}
              </p>
              <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] truncate">
                {profile.gender || 'Edit profile'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top App Bar (56px + iOS notch safe-area inset) */}
        <header className="lg:hidden sticky top-0 z-30 min-h-[3.5rem] pt-safe px-4 bg-[#F7F9FC]/92 dark:bg-[#0D1117]/92 backdrop-blur-md border-b border-[#E5E9F0] dark:border-[#21262D] flex items-center justify-between gap-3">
          <span className="font-display text-lg font-bold tracking-tight text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap shrink-0">
            QuietCue
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {activeTab === 'tasks' && (
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Toggle search"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#EEF2F6] dark:hover:bg-[#1E293B] cursor-pointer"
              >
                {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleQuickTheme}
              aria-label="Toggle dark mode"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#EEF2F6] dark:hover:bg-[#1E293B] cursor-pointer"
            >
              <Sun className="h-5 w-5 hidden dark:block" aria-hidden="true" />
              <Moon className="h-5 w-5 block dark:hidden" aria-hidden="true" />
            </button>
            <ProfileMenu
              profile={profile}
              onEditProfile={() => setProfileModalOpen(true)}
              onResetProfile={handleResetProfile}
            />
          </div>
        </header>

        {/* Desktop Minimal Top Bar */}
        <header className="hidden lg:flex h-16 px-8 border-b border-[#E5E9F0] dark:border-[#21262D] bg-[#F7F9FC] dark:bg-[#0D1117] items-center justify-between gap-8">
          <div className="relative w-full max-w-md">
            <Search
              className="h-4 w-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, categories, or notes"
              className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] pl-10 pr-4 text-sm text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#9CA3AF] focus:border-[#1A56DB] outline-none"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleQuickTheme}
              aria-label="Toggle dark mode"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#EEF2F6] dark:hover:bg-[#1E293B] cursor-pointer"
            >
              <Sun className="h-4 w-4 hidden dark:block" aria-hidden="true" />
              <Moon className="h-4 w-4 block dark:hidden" aria-hidden="true" />
            </button>
            <ProfileMenu
              profile={profile}
              onEditProfile={() => setProfileModalOpen(true)}
              onResetProfile={handleResetProfile}
            />
          </div>
        </header>

        {/* Mobile expandable search */}
        {searchOpen && activeTab === 'tasks' && (
          <div className="lg:hidden px-4 py-2.5 bg-white dark:bg-[#161B22] border-b border-[#E5E9F0] dark:border-[#21262D]">
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks or notes..."
              className="w-full min-h-[44px] rounded-xl bg-[#F7F9FC] dark:bg-[#0D1117] border border-[#E5E9F0] dark:border-[#30363D] px-4 text-base sm:text-sm outline-none focus:border-[#1A56DB]"
            />
          </div>
        )}

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-28 lg:pb-10">
          {!isOnline && (
            <div className="mb-5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-4 py-3 flex items-center gap-2.5 text-sm text-amber-900 dark:text-amber-200">
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Offline mode — your tasks and alarms continue working locally.</span>
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              <div className="lg:col-span-8 space-y-5 min-w-0">
                {/* Mobile Next-Alarm Strip (scoped to Today's alarms only) */}
                {taskFilter === 'today' && !dateFilter && nextTodayAlarm && (
                  <button
                    type="button"
                    onClick={() => openEditSheet(nextTodayAlarm)}
                    className="lg:hidden w-full rounded-2xl bg-[#1A56DB] text-white px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99] transition-transform"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-blue-100">Next alarm today</p>
                      <p className="text-sm font-semibold truncate">{nextTodayAlarm.title}</p>
                    </div>
                    <span className="font-mono text-base font-semibold tabular-nums shrink-0">
                      {formatCountdown(nextTodayAlarm.alarmAtMs, nowMs)}
                    </span>
                  </button>
                )}

                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111827] dark:text-[#F1F5F9]">
                      Your Tasks
                    </h1>
                    <p className="mt-1 text-sm text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
                      {todayCompleted}/{todayTasks.length} done today · {activeAlarmCount} armed{' '}
                      {activeAlarmCount === 1 ? 'alarm' : 'alarms'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewSheet()}
                    className="hidden sm:inline-flex lg:hidden min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1A56DB] px-4 text-sm font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    New Task
                  </button>
                </div>

                {/* Horizontal Date Scroller */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                  {weekStrip.map((day) => {
                    const active = dateFilter
                      ? day.dateStr === dateFilter
                      : day.dateStr === selectedDate && taskFilter === 'today';
                    return (
                      <button
                        key={day.dateStr}
                        type="button"
                        onClick={() => {
                          setSelectedDate(day.dateStr);
                          setDateFilter((prev) => (prev === day.dateStr ? null : day.dateStr));
                        }}
                        aria-pressed={dateFilter === day.dateStr}
                        className={`min-w-[54px] min-h-[60px] rounded-2xl flex flex-col items-center justify-center gap-0.5 shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#111827] text-white dark:bg-[#1A56DB]'
                            : day.isToday
                              ? 'bg-[#EFF4FF] text-[#1A56DB] dark:bg-[#1E293B] dark:text-[#93C5FD]'
                              : 'bg-white text-[#4B5563] border border-[#E5E9F0] dark:bg-[#161B22] dark:text-[#94A3B8] dark:border-[#21262D] hover:border-[#1A56DB]'
                        }`}
                      >
                        <span className="text-[11px] font-medium">{day.dayShort}</span>
                        <span className="font-mono text-base font-semibold tabular-nums">
                          {day.dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Segmented Filter Tabs */}
                <div
                  className="flex items-center gap-1 p-1 rounded-2xl bg-[#EEF2F6] dark:bg-[#161B22] overflow-x-auto"
                  role="tablist"
                  aria-label="Filter tasks"
                >
                  {filterTabs.map((tab) => {
                    const active = !dateFilter && taskFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setDateFilter(null);
                          setTaskFilter(tab.id);
                        }}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-[#0D1117] text-[#1A56DB] dark:text-[#93C5FD]'
                            : 'text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                        }`}
                      >
                        {tab.label}
                        {tab.id === 'overdue' && overdueCount > 0 ? ` (${overdueCount})` : ''}
                      </button>
                    );
                  })}
                </div>

                {/* Active Date Heading */}
                {dateFilter && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                      Tasks for {formatFriendlyDate(dateFilter)}{' '}
                      <span className="font-normal text-[#6B7280] dark:text-[#94A3B8] tabular-nums">
                        · {filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'}
                      </span>
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openNewSheet(dateFilter)}
                        className="min-h-[36px] px-3 rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-xs font-semibold text-[#1A56DB] dark:text-[#93C5FD] hover:bg-[#DBEAFE] dark:hover:bg-[#334155] cursor-pointer"
                      >
                        + Add for date
                      </button>
                      <button
                        type="button"
                        onClick={() => setDateFilter(null)}
                        className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] hover:bg-[#EEF2F6] dark:hover:bg-[#21262D] cursor-pointer"
                      >
                        Show all
                      </button>
                    </div>
                  </div>
                )}

                {/* Optional History Toggle for Past Completed Tasks */}
                {!dateFilter && taskFilter === 'done' && pastCompletedCount > 0 && (
                  <div className="flex items-center justify-between gap-2 px-1">
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                      {showPastDone
                        ? 'Showing completed history from past dates (saved on this device).'
                        : `${pastCompletedCount} older completed ${pastCompletedCount === 1 ? 'task' : 'tasks'} hidden — safely saved.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowPastDone((prev) => !prev)}
                      className="min-h-[34px] px-3 rounded-xl text-xs font-semibold text-[#1A56DB] dark:text-[#93C5FD] hover:bg-[#EFF4FF] dark:hover:bg-[#1E293B] shrink-0 cursor-pointer"
                    >
                      {showPastDone ? 'Hide older' : 'Show older'}
                    </button>
                  </div>
                )}

                {/* Notification Permission Prompt Banner (non-intrusive) */}
                {notificationPermission === 'default' && tasks.length > 0 && (
                  <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-[#DBEAFE] dark:border-[#334155] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[#374151] dark:text-[#CBD5E1]">
                      Turn on notifications so alarms alert you on iOS, Android, or desktop when locked or switching tabs.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleRequestNotifications()}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-xs font-semibold text-[#1A56DB] dark:text-[#93C5FD] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Allow Notifications
                    </button>
                  </div>
                )}

                {/* Task List Surface */}
                <div className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] overflow-hidden">
                  {filteredTasks.length === 0 ? (
                    <div className="px-6 py-14 text-center space-y-3">
                      <AlarmClock className="mx-auto h-9 w-9 text-[#9CA3AF]" aria-hidden="true" />
                      <h2 className="text-base font-semibold text-[#111827] dark:text-[#F1F5F9]">
                        {searchQuery
                          ? 'No matching tasks'
                          : dateFilter
                            ? `No tasks for ${formatFriendlyDate(dateFilter)}`
                            : taskFilter === 'today'
                              ? 'No tasks for today'
                              : taskFilter === 'upcoming'
                                ? 'No upcoming tasks'
                                : taskFilter === 'done'
                                  ? 'No completed tasks yet'
                                  : taskFilter === 'overdue'
                                    ? 'Nothing past due'
                                    : 'All clear for now'}
                      </h2>
                      <p className="text-sm text-[#6B7280] dark:text-[#94A3B8]">
                        {searchQuery
                          ? 'Try a different keyword or clear the search filter.'
                          : dateFilter
                            ? 'Add a task for this date and QuietCue will schedule its alarm.'
                            : taskFilter === 'today'
                              ? 'Add a task for today, or check Upcoming for future dates.'
                              : taskFilter === 'upcoming'
                                ? 'Tasks scheduled for future dates will appear here.'
                                : 'Add a task and QuietCue will automatically set an alarm for it.'}
                      </p>
                      {!searchQuery && (dateFilter || taskFilter !== 'done') && (
                        <button
                          type="button"
                          onClick={() => openNewSheet(dateFilter ?? undefined)}
                          className="mt-2 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#1A56DB] px-5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          {dateFilter ? 'Add Task for Date' : 'Create Task'}
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        nowMs={nowMs}
                        selected={selectedTask?.id === task.id}
                        onSelect={(t) => {
                          setSelectedTaskId(t.id);
                          if (window.innerWidth < 1024) {
                            openEditSheet(t);
                          }
                        }}
                        onToggleComplete={(t) => void handleToggleComplete(t)}
                        onToggleAlarm={(t) => void handleToggleAlarm(t)}
                        onDelete={() =>
                          requestDeleteTask(
                            task,
                            dateFilter ?? (taskFilter === 'today' ? todayStr : undefined),
                          )
                        }
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Desktop Right Inspector Column */}
              <div className="hidden lg:block lg:col-span-4 sticky top-6">
                <InspectorPanel
                  nextAlarm={nextAlarm}
                  selectedTask={selectedTask}
                  todayTotal={todayTasks.length}
                  todayCompleted={todayCompleted}
                  activeAlarmCount={activeAlarmCount}
                  overdueCount={overdueCount}
                  nowMs={nowMs}
                  onEditTask={openEditSheet}
                  onDeleteTask={(id) => {
                    const target = tasks.find((t) => t.id === id);
                    if (target) {
                      requestDeleteTask(target);
                    } else {
                      void handleDeleteTask(id);
                    }
                  }}
                  onNewTask={() => openNewSheet()}
                />
              </div>
            </div>
          )}

          {activeTab === 'alarms' && (
            <AlarmsView
              tasks={tasks}
              nowMs={nowMs}
              notificationPermission={notificationPermission}
              onRequestNotifications={() => void handleRequestNotifications()}
              onToggleAlarm={(t) => void handleToggleAlarm(t)}
              onSnoozeTask={(t, mins) => void handleSnoozeTask(t, mins)}
              onEditTask={openEditSheet}
              onDeleteTask={(id) => {
                const target = tasks.find((t) => t.id === id);
                if (target) {
                  requestDeleteTask(target);
                } else {
                  void handleDeleteTask(id);
                }
              }}
              onPreviewAlarmModal={(t) => {
                unlockAudio();
                setRingingTask(t);
                startAlarmLoop(t.alarmTone, preferences.vibrate);
              }}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              tasks={tasks}
              selectedDate={selectedDate}
              nowMs={nowMs}
              onSelectDate={setSelectedDate}
              onSelectTask={openEditSheet}
              onToggleComplete={(t) => void handleToggleComplete(t)}
              onToggleAlarm={(t) => void handleToggleAlarm(t)}
              onDeleteTask={(id) => {
                const target = tasks.find((t) => t.id === id);
                if (target) {
                  requestDeleteTask(target, selectedDate);
                } else {
                  void handleDeleteTask(id);
                }
              }}
              onAddForDate={(date) => openNewSheet(date)}
              onOpenDateTasks={(date) => {
                setSelectedDate(date);
                setDateFilter(date);
                setActiveTab('tasks');
              }}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              profile={profile}
              preferences={preferences}
              notificationPermission={notificationPermission}
              onUpdatePreferences={handleUpdatePreferences}
              onRequestNotifications={() => void handleRequestNotifications()}
              onEditProfile={() => setProfileModalOpen(true)}
              onResetProfile={handleResetProfile}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Action Button (thumb zone) */}
      {activeTab !== 'settings' && (
        <button
          type="button"
          onClick={() => openNewSheet()}
          aria-label="Create new task with alarm"
          className="lg:hidden fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] z-30 h-14 w-14 rounded-2xl bg-[#1A56DB] text-white shadow-lg shadow-blue-900/25 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
        </button>
      )}

      {/* Mobile Material 3 Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md border-t border-[#E5E9F0] dark:border-[#21262D] pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] cursor-pointer"
              >
                <span
                  className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors ${
                    active
                      ? 'bg-[#DBEAFE] text-[#1A56DB] dark:bg-[#1E3A8A] dark:text-[#BFDBFE]'
                      : 'text-[#6B7280] dark:text-[#94A3B8]'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span
                  className={`text-[11px] font-medium tracking-tight ${
                    active
                      ? 'text-[#1A56DB] dark:text-[#93C5FD]'
                      : 'text-[#6B7280] dark:text-[#94A3B8]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Task Creation / Edit Bottom Sheet */}
      <TaskSheet
        open={sheetOpen}
        editingTask={editingTask}
        defaultDate={sheetDefaultDate}
        defaultTone={preferences.defaultTone}
        defaultLeadMinutes={preferences.defaultLeadMinutes}
        onClose={() => setSheetOpen(false)}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />

      {/* Full-Focus Active Alarm Ringing Alert */}
      {ringingTask && (
        <AlarmRingingModal
          task={ringingTask}
          onSnooze={(mins) => void handleSnoozeTask(ringingTask, mins)}
          onComplete={() => {
            stopAlarmLoop();
            const t = ringingTask;
            setRingingTask(null);
            void handleToggleComplete(t);
          }}
          onDismiss={() => void handleDismissAlarm(ringingTask)}
        />
      )}

      {/* Daywise / Every-day Delete Options for Repeating Tasks */}
      {deleteDialogTarget && (
        <DeleteRepeatDialog
          task={deleteDialogTarget.task}
          targetDate={deleteDialogTarget.targetDate}
          onClose={() => setDeleteDialogTarget(null)}
          onSkipSingleDate={handleSkipSingleDate}
          onRemoveWeekday={handleRemoveWeekday}
          onDeleteEveryDay={handleDeleteTask}
        />
      )}

      {/* Edit Profile Dialog */}
      <ProfileEditModal
        open={profileModalOpen}
        profile={profile}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveProfile}
      />

      {/* Brief Transient Snackbar Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0D1117] px-4 py-2.5 text-sm font-medium shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QuietCueWorkspace />
    </ErrorBoundary>
  );
}
