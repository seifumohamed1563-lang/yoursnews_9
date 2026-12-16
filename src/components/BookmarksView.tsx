import { Bookmark, Shield, Star, Trash2, Trophy } from 'lucide-react';
import type {
  FavoriteSport,
  FavoriteTeam,
  NavPage,
  NewsArticle,
} from '../types';
import { NewsCard } from './NewsCard';

interface BookmarksViewProps {
  bookmarks: NewsArticle[];
  favoriteTeams: FavoriteTeam[];
  favoriteSports: FavoriteSport[];
  isSignedIn: boolean;
  onToggleBookmark: (article: NewsArticle) => void;
  onRemoveTeam: (team: FavoriteTeam) => void;
  onRemoveSport: (sport: FavoriteSport) => void;
  onOpenArticle: (article: NewsArticle) => void;
  onNavigate: (page: NavPage, opts?: { sportSlug?: string }) => void;
}

export function BookmarksView({
  bookmarks,
  favoriteTeams,
  favoriteSports,
  isSignedIn,
  onToggleBookmark,
  onRemoveTeam,
  onRemoveSport,
  onOpenArticle,
  onNavigate,
}: BookmarksViewProps) {
  return (
    <div className="space-y-8 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold mb-1">
            <Bookmark className="w-3.5 h-3.5" />
            <span>Personal Library</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
            Bookmarks &amp; Favourites
          </h1>
          <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-1">
            {isSignedIn
              ? 'Synced securely to your YOURSNWEWS account database.'
              : 'Guest mode (saved locally on this device). Sign in under Profile to sync across devices.'}
          </p>
        </div>
      </header>

      {/* Favourite Sports */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" />
          <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
            Favourite Sports ({favoriteSports.length})
          </h2>
        </div>

        {favoriteSports.length > 0 ? (
          <div className="flex flex-wrap gap-2.5">
            {favoriteSports.map((sp) => (
              <div
                key={sp.slug}
                className="flex items-center gap-2 rounded-xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 pl-3.5 pr-1.5 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('other-sports', { sportSlug: sp.slug })}
                  className="text-xs font-semibold text-stone-900 dark:text-white hover:text-rose-600 dark:hover:text-rose-400"
                >
                  {sp.name}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveSport(sp)}
                  aria-label={`Unfollow ${sp.name}`}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center text-stone-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            No favourite sports followed yet. Visit Other Sports or Live Sports to star your favourite sports.
          </p>
        )}
      </section>

      {/* Favourite Teams */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-500" />
          <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
            Favourite Teams ({favoriteTeams.length})
          </h2>
        </div>

        {favoriteTeams.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {favoriteTeams.map((t) => (
              <div
                key={t.teamId}
                className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-950 dark:text-white truncate inline-flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                    <span className="truncate">{t.teamName}</span>
                  </p>
                  <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 truncate">
                    {t.sport} {t.league ? `· ${t.league}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveTeam(t)}
                  aria-label={`Remove ${t.teamName}`}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-stone-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            No favourite clubs followed yet. Tap the star icon on any match in Football Center to follow a team.
          </p>
        )}
      </section>

      {/* Saved Articles */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
          Saved Articles ({bookmarks.length})
        </h2>

        {bookmarks.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {bookmarks.map((art) => (
              <NewsCard
                key={art.id}
                article={art}
                isBookmarked={true}
                onToggleBookmark={onToggleBookmark}
                onOpenArticle={onOpenArticle}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl p-8 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-center space-y-2">
            <p className="text-sm font-semibold text-stone-900 dark:text-white">
              Your reading list is empty
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Tap the bookmark icon on any story in Home or World News to save it here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
