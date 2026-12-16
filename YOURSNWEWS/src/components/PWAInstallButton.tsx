import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({
  compact = false,
  className = '',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 ${
          compact ? 'min-h-[40px] px-3 text-xs' : 'min-h-[44px] px-4 text-xs'
        } ${className}`}
      >
        {isIOS ? (
          <Share className="w-3.5 h-3.5" />
        ) : (
          <Download className="w-3.5 h-3.5" />
        )}
        <span>{isIOS ? 'Install iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Install YOURSNWEWS app"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#131720] border border-stone-200 dark:border-white/15 p-6 text-stone-950 dark:text-stone-100 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src="/icon.svg"
                  alt=""
                  aria-hidden="true"
                  className="w-7 h-7 rounded-lg"
                />
                <h3 className="text-base font-display font-bold tracking-tight">
                  Install YOURSNWEWS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-stone-700 dark:text-stone-300 leading-relaxed list-decimal list-inside">
                <li>
                  Open this page in <strong>Safari</strong>.
                </li>
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>, then
                  tap <strong>Add</strong>.
                </li>
              </ol>
            ) : (
              <div className="space-y-2.5 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-stone-100 dark:bg-white/5 border border-stone-200 dark:border-white/10">
                  <Smartphone className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    On Android Chrome, tap the browser menu and select{' '}
                    <strong>Install app</strong> to run YOURSNWEWS like a native
                    Android app with offline reading.
                  </p>
                </div>
                <ol className="space-y-2 text-sm list-decimal list-inside">
                  <li>
                    Tap the browser menu (<strong>⋮</strong> in Chrome).
                  </li>
                  <li>
                    Select <strong>Install app</strong> or{' '}
                    <strong>Add to Home screen</strong>.
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
