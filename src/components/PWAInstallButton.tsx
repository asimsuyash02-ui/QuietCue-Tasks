import { useState } from 'react';
import { BellRing, Download, Share, Smartphone, SquarePlus, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
  className?: string;
}

export function PWAInstallButton({
  compact = false,
  fullWidth = false,
  className = '',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isIOSSafari, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1A56DB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          fullWidth ? 'w-full' : ''
        } ${className}`}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E5E9F0] dark:border-[#30363D] bg-white dark:bg-[#161B22] px-4 py-2 text-sm font-medium text-[#111827] dark:text-[#F1F5F9] hover:bg-[#EFF4FF] dark:hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            fullWidth ? 'w-full' : ''
          } ${className}`}
        >
          <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{compact ? 'Install' : 'Add to iPhone / iPad'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#30363D] p-6 pb-safe animate-sheet-in">
              <div className="sm:hidden pb-3 -mt-2 flex justify-center">
                <span className="h-1.5 w-10 rounded-full bg-[#CBD5E1] dark:bg-[#334155]" />
              </div>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3
                    id="ios-install-title"
                    className="text-lg font-semibold text-[#111827] dark:text-[#F1F5F9]"
                  >
                    Install on iPhone &amp; iPad
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#94A3B8]">
                    {isIOSSafari
                      ? 'Add QuietCue to your Home Screen in 3 quick taps.'
                      : 'Open in Safari for the smoothest install, or use the Share menu here.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="flex min-h-[44px] min-w-[44px] -mr-2 -mt-2 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F3F4F6] dark:hover:bg-[#21262D] cursor-pointer shrink-0"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#374151] dark:text-[#CBD5E1]">
                <li className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-[#1A56DB] dark:text-[#93C5FD]">
                    <Share className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    Tap the <strong className="font-semibold text-[#111827] dark:text-[#F1F5F9]">Share</strong> button in {isIOSSafari ? 'Safari\u2019s toolbar' : 'the address bar'}.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-[#1A56DB] dark:text-[#93C5FD]">
                    <SquarePlus className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    Scroll down and tap <strong className="font-semibold text-[#111827] dark:text-[#F1F5F9]">Add to Home Screen</strong>, then tap <strong className="font-semibold text-[#111827] dark:text-[#F1F5F9]">Add</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFF4FF] dark:bg-[#1E293B] text-[#1A56DB] dark:text-[#93C5FD]">
                    <BellRing className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    Launch QuietCue from your Home Screen to enable iOS notifications and offline access.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 min-h-[44px] w-full rounded-xl bg-[#1A56DB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
