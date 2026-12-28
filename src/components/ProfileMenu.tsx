import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import type { ProfileDetails } from '../types';
import { formatFriendlyDate } from '../utils/dateTime';

interface ProfileMenuProps {
  profile: ProfileDetails;
  onEditProfile: () => void;
  onResetProfile: () => void;
}

export function ProfileMenu({
  profile,
  onEditProfile,
  onResetProfile,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const displayName = profile.name.trim() || 'Profile';
  const initial = displayName.slice(0, 1).toUpperCase() || 'U';

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open profile menu"
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:ring-2 hover:ring-[#DBEAFE] dark:hover:ring-[#1E3A8A] transition-all cursor-pointer overflow-hidden shrink-0"
      >
        <span className="h-8 w-8 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A] text-[#1A56DB] dark:text-[#BFDBFE] flex items-center justify-center text-xs font-semibold">
          {initial}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] shadow-xl p-4 z-50 animate-sheet-in space-y-3"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-[#E5E9F0] dark:border-[#21262D]">
            <div className="h-10 w-10 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A] text-[#1A56DB] dark:text-[#BFDBFE] flex items-center justify-center text-sm font-semibold shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9] truncate">
                {displayName}
              </p>
              <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] truncate">
                Local profile
              </p>
            </div>
          </div>

          {(profile.dob || profile.gender) && (
            <div className="text-xs text-[#4B5563] dark:text-[#94A3B8] space-y-1 px-1">
              {profile.dob && (
                <p>
                  Born:{' '}
                  <span className="font-mono tabular-nums text-[#111827] dark:text-[#F1F5F9]">
                    {formatFriendlyDate(profile.dob)}
                  </span>
                </p>
              )}
              {profile.gender && (
                <p>
                  Gender:{' '}
                  <span className="text-[#111827] dark:text-[#F1F5F9]">{profile.gender}</span>
                </p>
              )}
            </div>
          )}

          <div className="space-y-1 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onEditProfile();
              }}
              className="w-full min-h-[40px] px-3 rounded-xl text-left text-sm font-medium text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] inline-flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Pencil className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
              Edit Profile
            </button>

            {!confirmReset ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[40px] px-3 rounded-xl text-left text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete Profile
              </button>
            ) : (
              <div className="mt-1 rounded-xl bg-red-50 dark:bg-red-950/40 p-3 space-y-2">
                <p className="text-xs leading-snug text-red-800 dark:text-red-200">
                  This deletes your profile and all saved tasks from this device.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[36px] rounded-lg bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] text-xs font-medium text-[#374151] dark:text-[#CBD5E1] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      setOpen(false);
                      onResetProfile();
                    }}
                    className="flex-1 min-h-[36px] rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
