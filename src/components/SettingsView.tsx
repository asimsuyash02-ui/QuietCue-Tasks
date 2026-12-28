import { useState } from 'react';
import { BellRing, Laptop, Moon, Smartphone, Sun, Volume2 } from 'lucide-react';
import {
  LEAD_TIME_OPTIONS,
  TONE_OPTIONS,
  formatLeadTime,
  type AlarmTone,
  type LeadTimeMinutes,
  type ProfileDetails,
  type ThemePreference,
  type UserPreferences,
} from '../types';
import { playAlarmToneOnce, unlockAudio } from '../utils/alarmAudio';
import { formatFriendlyDate } from '../utils/dateTime';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  profile: ProfileDetails;
  preferences: UserPreferences;
  notificationPermission: NotificationPermission | 'unsupported';
  onUpdatePreferences: (patch: Partial<Pick<UserPreferences, 'defaultTone' | 'defaultLeadMinutes' | 'vibrate' | 'theme'>>) => Promise<void>;
  onRequestNotifications: () => void;
  onEditProfile: () => void;
  onResetProfile: () => void;
}

export function SettingsView({
  profile,
  preferences,
  notificationPermission,
  onUpdatePreferences,
  onRequestNotifications,
  onEditProfile,
  onResetProfile,
}: SettingsViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const themeChoices: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Laptop },
  ];

  const { isIOS, isInstalled } = usePWAInstall();
  const displayName = profile.name.trim() || 'Your Profile';
  const initial = displayName.slice(0, 1).toUpperCase() || 'U';

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F1F5F9]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#6B7280] dark:text-[#94A3B8]">
          Default alarm behavior, theme, and iOS &amp; Android device alerts.
        </p>
      </div>

      {/* Profile Card */}
      <section className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-12 w-12 rounded-full bg-[#EFF4FF] dark:bg-[#1E3A8A] text-[#1A56DB] dark:text-[#93C5FD] flex items-center justify-center font-semibold text-base shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9] truncate">
                {displayName}
              </p>
              <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] truncate">
                {[
                  profile.dob && `Born ${formatFriendlyDate(profile.dob)}`,
                  profile.gender,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Saved on this device'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEditProfile}
              className="min-h-[44px] px-4 rounded-xl border border-[#E5E9F0] dark:border-[#30363D] text-sm font-medium text-[#374151] dark:text-[#CBD5E1] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] cursor-pointer"
            >
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete((prev) => !prev)}
              className="min-h-[44px] px-3.5 rounded-xl border border-red-200 dark:border-red-900/60 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
            >
              Delete Profile
            </button>
          </div>
        </div>

        {confirmDelete && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs leading-relaxed text-red-800 dark:text-red-200">
              This clears your profile and all saved tasks from this device and returns you to setup.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] text-xs font-medium text-[#374151] dark:text-[#CBD5E1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onResetProfile();
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Alarm Defaults */}
      <section className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] divide-y divide-[#E5E9F0] dark:divide-[#21262D]">
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                Default alarm tone
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                Applied automatically to new tasks you create.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                playAlarmToneOnce(preferences.defaultTone);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-xs font-semibold text-[#1A56DB] dark:text-[#93C5FD] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              Test Sound
            </button>
          </div>
          <select
            aria-label="Default alarm tone"
            value={preferences.defaultTone}
            onChange={(e) =>
              void onUpdatePreferences({ defaultTone: e.target.value as AlarmTone })
            }
            className="w-full min-h-[46px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3.5 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
          >
            {TONE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label} — {t.description}
              </option>
            ))}
          </select>
        </div>

        <div className="p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              Default reminder lead time
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
              How early alarms ring before an event starts.
            </p>
          </div>
          <select
            aria-label="Default reminder lead time"
            value={preferences.defaultLeadMinutes}
            onChange={(e) =>
              void onUpdatePreferences({
                defaultLeadMinutes: Number(e.target.value) as LeadTimeMinutes,
              })
            }
            className="w-full min-h-[46px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3.5 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
          >
            {LEAD_TIME_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {formatLeadTime(m)}
              </option>
            ))}
          </select>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              Device vibration
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
              {isIOS
                ? 'Supported on Android devices. On iPhone and iPad, alerts use sound and notifications.'
                : 'Pulse device vibration when an alarm triggers.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.vibrate}
            onClick={() => void onUpdatePreferences({ vibrate: !preferences.vibrate })}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              preferences.vibrate ? 'bg-[#1A56DB]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                preferences.vibrate ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BellRing className="h-4 w-4 text-[#1A56DB] dark:text-[#93C5FD] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                System Notifications
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                {notificationPermission === 'granted'
                  ? 'Allowed — QuietCue can display alarm alerts.'
                  : notificationPermission === 'denied'
                    ? isIOS
                      ? 'Blocked. Enable notifications in iOS Settings > Notifications > QuietCue.'
                      : 'Blocked in browser settings. Enable notifications in site permissions.'
                    : notificationPermission === 'unsupported'
                      ? isIOS && !isInstalled
                        ? 'On iPhone & iPad, add QuietCue to your Home Screen first to enable iOS notifications.'
                        : 'Notifications are not supported in this browser view.'
                      : 'Permission not requested yet.'}
              </p>
            </div>
          </div>
          {notificationPermission === 'default' && (
            <button
              type="button"
              onClick={onRequestNotifications}
              className="min-h-[44px] px-4 rounded-xl bg-[#1A56DB] text-white text-sm font-medium hover:bg-[#1E40AF] shrink-0 cursor-pointer"
            >
              Allow Alerts
            </button>
          )}
        </div>
      </section>

      {/* Theme Selector */}
      <section className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
          Appearance
        </h2>
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#EEF2F6] dark:bg-[#0D1117]">
          {themeChoices.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => void onUpdatePreferences({ theme: value })}
              className={`min-h-[44px] rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                preferences.theme === value
                  ? 'bg-white dark:bg-[#161B22] text-[#1A56DB] dark:text-[#93C5FD]'
                  : 'text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* iOS & Android PWA Install Card */}
      <section className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] p-5 space-y-3">
        <div className="flex items-start gap-3">
          <Smartphone className="h-5 w-5 text-[#1A56DB] dark:text-[#93C5FD] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {isInstalled ? 'Installed on Home Screen' : 'Install on iOS & Android Home Screen'}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#6B7280] dark:text-[#94A3B8]">
              {isInstalled
                ? 'QuietCue is running as a standalone app with offline access to your tasks.'
                : 'Add QuietCue from Safari on iPhone/iPad (Share → Add to Home Screen) or Chrome on Android for full-screen navigation and offline access.'}
            </p>
          </div>
        </div>
        <PWAInstallButton />
      </section>
    </div>
  );
}
