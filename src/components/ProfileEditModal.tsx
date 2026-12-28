import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { GENDER_OPTIONS, TASK_LIMITS, type GenderOption, type ProfileDetails } from '../types';
import { getTodayDateString } from '../utils/dateTime';

interface ProfileEditModalProps {
  open: boolean;
  profile: ProfileDetails;
  onClose: () => void;
  onSave: (next: ProfileDetails) => Promise<void>;
}

export function ProfileEditModal({ open, profile, onClose, onSave }: ProfileEditModalProps) {
  const [name, setName] = useState(profile.name);
  const [dob, setDob] = useState(profile.dob);
  const [gender, setGender] = useState<GenderOption>(profile.gender);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(profile.name);
    setDob(profile.dob);
    setGender(profile.gender);
    setError(null);
  }, [open, profile]);

  if (!open) return null;

  const todayStr = getTodayDateString();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name.');
      return;
    }
    if (!dob || dob > todayStr) {
      setError('Please choose a valid date of birth.');
      return;
    }
    if (!gender) {
      setError('Please select your gender.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: trimmed.slice(0, TASK_LIMITS.displayNameMax),
        dob,
        gender,
      });
      onClose();
    } catch {
      setError('Could not save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-edit-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] animate-sheet-in overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E5E9F0] dark:border-[#21262D]">
          <h2
            id="profile-edit-title"
            className="text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]"
          >
            Your Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 pb-safe space-y-4">
          <div>
            <label
              htmlFor="edit-profile-name"
              className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
            >
              Full name
            </label>
            <input
              id="edit-profile-name"
              type="text"
              required
              maxLength={TASK_LIMITS.displayNameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-[#D1D5DB] dark:border-[#30363D] bg-[#F7F9FC] dark:bg-[#0D1117] px-3.5 text-base sm:text-sm text-[#111827] dark:text-[#F1F5F9] outline-none focus:border-[#1A56DB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-profile-dob"
                className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                Date of birth
              </label>
              <input
                id="edit-profile-dob"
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
                htmlFor="edit-profile-gender"
                className="block text-sm font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                Gender
              </label>
              <select
                id="edit-profile-gender"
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

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#4B5563] dark:text-[#94A3B8] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-[#1A56DB] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
