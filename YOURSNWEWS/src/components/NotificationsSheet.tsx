import { Bell, X } from 'lucide-react';
import type { AppNotification, NavPage } from '../types';
import { formatRelativeTime } from './NewsCard';

interface NotificationsSheetProps {
  open: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onOpenFullPage: () => void;
  onOpenTarget: (page?: NavPage) => void;
}

export function NotificationsSheet({
  open,
  notifications,
  onClose,
  onOpenFullPage,
  onOpenTarget,
}: NotificationsSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Recent alerts"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-white dark:bg-[#121620] border-l border-stone-200 dark:border-white/10 flex flex-col"
      >
        <div className="px-5 py-4 border-b border-stone-200 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
              Live Alerts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alerts drawer"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-stone-500 hover:text-stone-950 dark:text-stone-400 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length > 0 ? (
            notifications.slice(0, 15).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  onOpenTarget(n.targetPage);
                  onClose();
                }}
                className="w-full text-left p-3.5 rounded-2xl bg-stone-50 dark:bg-white/5 border border-stone-200 dark:border-white/10 hover:border-rose-500/40"
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="uppercase font-bold text-rose-600 dark:text-rose-400">
                    {n.type}
                  </span>
                  <span className="text-stone-500">{formatRelativeTime(n.createdAt)}</span>
                </div>
                <p className="text-xs font-bold text-stone-950 dark:text-white">
                  {n.title}
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 line-clamp-2">
                  {n.body}
                </p>
              </button>
            ))
          ) : (
            <p className="text-xs text-stone-500 dark:text-stone-400 text-center py-8">
              No recent alerts yet.
            </p>
          )}
        </div>

        <div className="p-4 border-t border-stone-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullPage();
            }}
            className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
          >
            Open Full Notifications &amp; Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
