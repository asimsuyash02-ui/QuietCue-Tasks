import { useState, type FormEvent } from 'react';
import { AlarmClock, BellRing, CheckCircle2, Smartphone } from 'lucide-react';
import { GENDER_OPTIONS, TASK_LIMITS, type GenderOption, type ProfileDetails } from '../types';
import { getTodayDateString } from '../utils/dateTime';
import { PWAInstallButton } from './PWAInstallButton';

interface OnboardingViewProps {
  initialProfile: ProfileDetails;
  onComplete: (profile: ProfileDetails) => void;
}

const HERO_IMAGE = '/src/assets/images/signin_hero_chime_1798494381296.jpg';

export function OnboardingView({ initialProfile, onComplete }: OnboardingViewProps) {
  const [name, setName] = useState(initialProfile.name);
  const [dob, setDob] = useState(initialProfile.dob);
  const [gender, setGender] = useState<GenderOption>(initialProfile.gender);
  const [formError, setFormError] = useState<string | null>(null);

  const todayStr = getTodayDateString();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim().slice(0, TASK_LIMITS.displayNameMax);
    if (!trimmedName) {
      setFormError('Please enter your name to get started.');
      return;
    }
    if (!dob || dob > todayStr) {
      setFormError('Please enter a valid date of birth.');
      return;
    }
    if (!gender) {
      setFormError('Please select your gender.');
      return;
    }

    setFormError(null);
    onComplete({
      name: trimmedName,
      dob,
      gender,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#F7F9FC] dark:bg-[#0D1117] text-[#111827] dark:text-[#F1F5F9] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 pt-[max(1.25rem,env(safe-area-inset-top,0px))] flex items-center justify-between gap-8">
        <span className="font-display text-xl font-bold tracking-tight text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap shrink-0">
          QuietCue
        </span>
        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton compact />
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 lg:py-14 pb-safe grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <section className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-sm font-medium text-[#1A56DB] dark:text-[#93C5FD]">
              Tasks and alarms for iOS, Android, and web
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1] text-[#111827] dark:text-[#F1F5F9]">
              Every task scheduled with an alarm you will hear.
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#4B5563] dark:text-[#94A3B8] max-w-xl">
              Set up your profile once to start organizing daily tasks, timed chimes, and repeating schedules.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] p-5 sm:p-6 space-y-4 max-w-lg"
          >
            <div>
              <h2 className="text-base font-semibold text-[#111827] dark:text-[#F1F5F9]">
                Tell us about yourself
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#94A3B8]">
                Saved privately on this device. You can edit this anytime in Settings.
              </p>
            </div>

            <div>
              <label
                htmlFor="onboarding-name"
                className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                Full name
              </label>
              <input
                id="onboarding-name"
                type="text"
                autoFocus
                required
                maxLength={TASK_LIMITS.displayNameMax}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full min-h-[46px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3.5 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#9CA3AF] outline-none focus:border-[#1A56DB]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="onboarding-dob"
                  className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
                >
                  Date of birth
                </label>
                <input
                  id="onboarding-dob"
                  type="date"
                  required
                  max={todayStr}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3.5 text-base sm:text-sm font-mono tabular-nums text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
                />
              </div>

              <div>
                <label
                  htmlFor="onboarding-gender"
                  className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
                >
                  Gender
                </label>
                <select
                  id="onboarding-gender"
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderOption)}
                  className="w-full min-h-[46px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
                >
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#1A56DB] text-white text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.99] transition-all cursor-pointer"
            >
              Get Started
            </button>
          </form>

          <div className="pt-1 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#1A56DB] dark:text-[#93C5FD]">
                <AlarmClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  Future-safe alarms
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#6B7280] dark:text-[#94A3B8]">
                Blocks past alarm times and rings with Stop &amp; Snooze.
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#1A56DB] dark:text-[#93C5FD]">
                <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  Day-wise repeat
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#6B7280] dark:text-[#94A3B8]">
                Schedule daily or specific days and skip single dates.
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#1A56DB] dark:text-[#93C5FD]">
                <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">
                  Installable PWA
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#6B7280] dark:text-[#94A3B8]">
                Add to your home screen with .ics calendar export.
              </p>
            </div>
          </div>
        </section>

        <section className="hidden lg:block lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl bg-[#EFF4FF] dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] aspect-[4/3] flex items-center justify-center">
            <img
              src={HERO_IMAGE}
              alt="Minimalist Material Design 3 schedule cards with an alarm clock and checkmark"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center -z-10">
              <CheckCircle2 className="h-12 w-12 text-[#1A56DB]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
                QuietCue schedule and alarm engine
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
