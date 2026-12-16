import { Bell, CheckCheck, Trash2, Volume2, VolumeX } from 'lucide-react';
import { getBrowserPushStatus } from '../services/pushNotifications';
import type { AppNotification, NavPage, UserPreferences } from '../types';
import { formatRelativeTime } from './NewsCard';

interface NotificationsViewProps {
  notifications: AppNotification[];
  preferences: UserPreferences;
  soundMuted: boolean;
  onToggleSound: () => void;
  onEnablePush: () => void;
  onTogglePref: (
    key: 'notifyBreaking' | 'notifyMatches' | 'notifyResults' | 'notifyArticles'
  ) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onOpenTarget: (page?: NavPage) => void;
}

export function NotificationsView({
  notifications,
  preferences,
  soundMuted,
  onToggleSound,
  onEnablePush,
  onTogglePref,
  onMarkAllRead,
  onClearAll,
  onOpenTarget,
}: NotificationsViewProps) {
  const pushStatus = getBrowserPushStatus();

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold mb-1">
            <Bell className="w-3.5 h-3.5" />
            <span>Real-Time Alert Center</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
            Notifications &amp; Match Alerts
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className="min-h-[42px] px-3.5 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#131722] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-stone-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-500" />
            )}
            <span>{soundMuted ? 'Sound Muted' : 'Sound On'}</span>
          </button>

          {pushStatus !== 'unsupported' && (
            <button
              type="button"
              onClick={onEnablePush}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold ${
                pushStatus === 'granted'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 hover:bg-rose-700 text-white'
              }`}
            >
              {pushStatus === 'granted'
                ? 'Browser Push Enabled'
                : pushStatus === 'denied'
                ? 'Push Blocked in Browser'
                : 'Enable Browser Push'}
            </button>
          )}
        </div>
      </header>

      {/* Alert Categories */}
      <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-4 space-y-3">
        <h2 className="text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400 font-bold">
          Alert Channels
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(
            [
              { key: 'notifyBreaking', label: 'Breaking News Alerts' },
              { key: 'notifyMatches', label: 'Match Kickoff Alerts' },
              { key: 'notifyResults', label: 'Goal & Final Results' },
              { key: 'notifyArticles', label: 'New Topic Articles' },
            ] as const
          ).map((item) => {
            const active = preferences[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onTogglePref(item.key)}
                className={`min-h-[44px] px-3.5 rounded-xl border text-left flex items-center justify-between text-xs font-semibold transition-colors ${
                  active
                    ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/25 text-emerald-700 dark:text-emerald-300'
                    : 'border-stone-200 dark:border-white/10 text-stone-500 dark:text-stone-400'
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono">{active ? 'ON' : 'OFF'}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Feed Actions */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-stone-500 dark:text-stone-400">
          {notifications.filter((n) => !n.read).length} unread alerts
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-white/10 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark all read</span>
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-white/10 text-xs font-semibold text-stone-500 hover:text-rose-600 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {notifications.length > 0 ? (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onOpenTarget(n.targetPage)}
              className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                n.read
                  ? 'bg-white dark:bg-[#131722] border-stone-200 dark:border-white/10'
                  : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-500/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-1">
                <span className="uppercase font-bold text-rose-600 dark:text-rose-400">
                  {n.type}
                </span>
                <span className="text-stone-500 dark:text-stone-400">
                  {formatRelativeTime(n.createdAt)}
                </span>
              </div>
              <p className="text-sm font-bold text-stone-950 dark:text-white">
                {n.title}
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">
                {n.body}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl p-8 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-center space-y-2">
          <p className="text-sm font-semibold text-stone-900 dark:text-white">
            No alerts recorded yet
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            New breaking headlines and live match score changes will appear here automatically as auto-refresh runs.
          </p>
        </div>
      )}
    </div>
  );
}
