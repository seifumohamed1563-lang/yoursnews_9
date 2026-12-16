import { CheckCircle2, Download, Moon, Settings, Sun } from 'lucide-react';
import {
  COUNTRY_OPTIONS,
  LANGUAGE_OPTIONS,
  NEWS_REGIONS,
} from '../data/options';
import type { HealthResponse, UserPreferences } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  preferences: UserPreferences;
  health: HealthResponse | null;
  isSignedIn: boolean;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
}

export function SettingsView({
  preferences,
  health,
  isSignedIn,
  onUpdatePreferences,
}: SettingsViewProps) {
  return (
    <div className="space-y-6 pb-8">
      <header>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold mb-1">
          <Settings className="w-3.5 h-3.5" />
          <span>Preferences &amp; System Configuration</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
          Settings
        </h1>
        <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-1">
          {isSignedIn
            ? 'Synced to your account preferences in database.'
            : 'Saved locally on your device.'}
        </p>
      </header>

      {/* Appearance & Regional Defaults */}
      <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-stone-950 dark:text-white">
              Theme Appearance
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Switch between Dark Newsroom and Crisp Light Edition.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-white/5 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => onUpdatePreferences({ theme: 'dark' })}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                preferences.theme === 'dark'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdatePreferences({ theme: 'light' })}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                preferences.theme === 'light'
                  ? 'bg-white text-stone-950 shadow-sm'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-stone-100 dark:border-white/5">
          <div>
            <label className="block text-xs font-mono text-stone-500 dark:text-stone-400 mb-1.5">
              Default Region
            </label>
            <select
              value={preferences.region}
              onChange={(e) =>
                onUpdatePreferences({
                  region: e.target.value as UserPreferences['region'],
                })
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-sm text-stone-900 dark:text-white"
            >
              {NEWS_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono text-stone-500 dark:text-stone-400 mb-1.5">
              Default Country
            </label>
            <select
              value={preferences.country}
              onChange={(e) => onUpdatePreferences({ country: e.target.value })}
              className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-sm text-stone-900 dark:text-white"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono text-stone-500 dark:text-stone-400 mb-1.5">
              Feed Language
            </label>
            <select
              value={preferences.language}
              onChange={(e) => onUpdatePreferences({ language: e.target.value })}
              className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-sm text-stone-900 dark:text-white"
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-stone-100 dark:border-white/5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-stone-950 dark:text-white">
              Live Auto-Refresh (60s)
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Automatically polls live scores and breaking world headlines every minute.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({ autoRefresh: !preferences.autoRefresh })
            }
            className={`min-h-[40px] px-4 rounded-xl text-xs font-mono font-bold ${
              preferences.autoRefresh
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-200 dark:bg-white/10 text-stone-700 dark:text-stone-300'
            }`}
          >
            {preferences.autoRefresh ? 'ENABLED' : 'PAUSED'}
          </button>
        </div>
      </section>

      {/* Install & Cloudflare Package Download */}
      <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5 space-y-4">
        <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
          Mobile App &amp; Project Package
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton />
          <a
            href="/api/download/yoursnwews.zip"
            download="YOURSNWEWS.zip"
            className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download YOURSNWEWS.zip (Cloudflare Full-Stack)</span>
          </a>
        </div>
      </section>

      {/* Server Provider Status */}
      {health && (
        <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
            Connected Data Providers
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-white/5 border border-stone-200 dark:border-white/10 space-y-1">
              <p className="font-mono text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                News Engine
              </p>
              <p className="text-stone-700 dark:text-stone-300">{health.providers.news}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-white/5 border border-stone-200 dark:border-white/10 space-y-1">
              <p className="font-mono text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Football Engine
              </p>
              <p className="text-stone-700 dark:text-stone-300">{health.providers.football}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-white/5 border border-stone-200 dark:border-white/10 space-y-1">
              <p className="font-mono text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                All-Sports Engine
              </p>
              <p className="text-stone-700 dark:text-stone-300">{health.providers.sports}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-white/5 border border-stone-200 dark:border-white/10 space-y-1">
              <p className="font-mono text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Live TV &amp; Video
              </p>
              <p className="text-stone-700 dark:text-stone-300">
                {health.providers.media || 'Official HLS, DASH, YouTube Live & Broadcasters'}
              </p>
              <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 pt-0.5">
                YouTube API Key:{' '}
                {health.configuredKeys.youtube ? 'Configured' : 'Public Live Mode'}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
