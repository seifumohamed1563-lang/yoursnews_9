import {
  Bookmark,
  Clock,
  ExternalLink,
  LogOut,
  Settings,
  ShieldCheck,
  Star,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { loginAccount, logoutAccount, registerAccount } from '../services/apiClient';
import { safeExternalUrl } from '../services/urlSafety';
import type {
  FavoriteSport,
  FavoriteTeam,
  NavPage,
  NewsArticle,
  ReadingHistoryItem,
  UserAccount,
} from '../types';
import { formatRelativeTime } from './NewsCard';

interface ProfileViewProps {
  user: UserAccount | null;
  bookmarks: NewsArticle[];
  favoriteTeams: FavoriteTeam[];
  favoriteSports: FavoriteSport[];
  history: ReadingHistoryItem[];
  onAuthSuccess: (user: UserAccount) => void;
  onLoggedOut: () => void;
  onNavigate: (page: NavPage) => void;
}

export function ProfileView({
  user,
  bookmarks,
  favoriteTeams,
  favoriteSports,
  history,
  onAuthSuccess,
  onLoggedOut,
  onNavigate,
}: ProfileViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (authMode === 'register') {
        const res = await registerAccount({ email, displayName, password });
        onAuthSuccess(res.user);
      } else {
        const res = await loginAccount({ email, password });
        onAuthSuccess(res.user);
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutAccount();
    onLoggedOut();
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold mb-1">
            <User className="w-3.5 h-3.5" />
            <span>Account &amp; Reading History</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
            {user ? `Welcome, ${user.displayName}` : 'YOURSNWEWS Account & Guest Access'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="min-h-[42px] px-4 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#131722] text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Settings className="w-4 h-4" />
          <span>Account Settings</span>
        </button>
      </header>

      {user ? (
        <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
              {user.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-base font-bold text-stone-950 dark:text-white">
                  {user.displayName}
                </p>
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-xs font-mono text-stone-500 dark:text-stone-400">
                {user.email} · Joined{' '}
                {new Date(user.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[42px] px-4 rounded-xl border border-stone-300 dark:border-white/15 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:border-rose-500/40 inline-flex items-center gap-2 self-start sm:self-center"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </section>
      ) : (
        <section className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-white/5 p-1 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setError('');
                }}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
                  authMode === 'login'
                    ? 'bg-rose-600 text-white'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setError('');
                }}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
                  authMode === 'register'
                    ? 'bg-rose-600 text-white'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-mono text-stone-500 dark:text-stone-400 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Abebe Bikila"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-sm text-stone-950 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-mono text-stone-500 dark:text-stone-400 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reader@example.com"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-sm text-stone-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-stone-500 dark:text-stone-400 mb-1">
                  Password (minimum 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-sm text-stone-950 dark:text-white"
                />
              </div>

              {error && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait...'
                  : authMode === 'register'
                  ? 'Register & Sync Account'
                  : 'Sign In to YOURSNWEWS'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-stone-100 dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
              Guest Browsing Active
            </h2>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
              You can read all global news, track live football scores, and follow any of the 21 sports without an account. Creating a free account saves your bookmarks, favourite clubs, reading history, and preferences to the SQLite/D1 database with salted scrypt password hashing and HttpOnly session protection.
            </p>
          </div>
        </section>
      )}

      {/* Summary Stats */}
      <section className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('bookmarks')}
          className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-left hover:border-rose-500/40"
        >
          <Bookmark className="w-4 h-4 text-rose-500 mb-2" />
          <p className="font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">
            {bookmarks.length}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">Saved Articles</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bookmarks')}
          className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-left hover:border-rose-500/40"
        >
          <Star className="w-4 h-4 text-amber-500 mb-2" />
          <p className="font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">
            {favoriteTeams.length + favoriteSports.length}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Teams &amp; Sports
          </p>
        </button>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10">
          <Clock className="w-4 h-4 text-emerald-500 mb-2" />
          <p className="font-mono text-2xl font-bold tabular-nums text-stone-950 dark:text-white">
            {history.length}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">Articles Read</p>
        </div>
      </section>

      {/* Reading History */}
      <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-500" />
          <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
            Recent Reading History ({history.length})
          </h2>
        </div>

        {history.length > 0 ? (
          <div className="divide-y divide-stone-100 dark:divide-white/5">
            {history.slice(0, 20).map((item) => {
              const safeUrl = safeExternalUrl(item.url);
              return safeUrl ? (
                <a
                  key={`${item.id}_${item.readAt}`}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3 flex items-center justify-between gap-3 group min-h-[44px]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 group-hover:text-rose-600 dark:group-hover:text-rose-400 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
                      {item.sourceName} · {item.category} · Read{' '}
                      {formatRelativeTime(item.readAt)}
                    </p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-stone-400 shrink-0" />
                </a>
              ) : (
                <div
                  key={`${item.id}_${item.readAt}`}
                  className="py-3 flex items-center justify-between gap-3 min-h-[44px]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
                      {item.sourceName} · {item.category} · Read{' '}
                      {formatRelativeTime(item.readAt)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Stories you open will appear here in your personal reading history.
          </p>
        )}
      </section>
    </div>
  );
}
