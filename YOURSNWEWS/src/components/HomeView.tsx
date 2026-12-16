import {
  ArrowRight,
  Flame,
  Globe,
  Play,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  Tv,
} from 'lucide-react';
import { useState } from 'react';
import { ALL_SPORTS_CATALOG, NEWS_CATEGORIES } from '../data/options';
import type {
  FavoriteSport,
  FavoriteTeam,
  FootballMatch,
  LiveMediaChannel,
  NavPage,
  NewsArticle,
  NewsCategory,
  NewsRegion,
  SportCenterResponse,
} from '../types';
import { NewsCard, formatRelativeTime } from './NewsCard';

interface HomeViewProps {
  articles: NewsArticle[];
  breaking: NewsArticle[];
  trending: NewsArticle[];
  matches: FootballMatch[];
  liveChannels: LiveMediaChannel[];
  otherSportsHighlight: SportCenterResponse[];
  newsProvider: string;
  sportsProvider: string;
  lastUpdatedIso: string;
  loading: boolean;
  region: NewsRegion;
  favoriteTeams: FavoriteTeam[];
  favoriteSports: FavoriteSport[];
  bookmarkedIds: Set<string>;
  onRefresh: () => void;
  onNavigate: (page: NavPage, opts?: { category?: NewsCategory; sportSlug?: string }) => void;
  onQuickSearch: (query: string) => void;
  onToggleBookmark: (article: NewsArticle) => void;
  onOpenArticle: (article: NewsArticle) => void;
  onOpenMatch: (match: FootballMatch) => void;
  onOpenLiveChannel: (channelId: string) => void;
}

export function HomeView({
  articles,
  breaking,
  trending,
  matches,
  liveChannels,
  otherSportsHighlight,
  newsProvider,
  sportsProvider,
  lastUpdatedIso,
  loading,
  region,
  favoriteTeams,
  favoriteSports,
  bookmarkedIds,
  onRefresh,
  onNavigate,
  onQuickSearch,
  onToggleBookmark,
  onOpenArticle,
  onOpenMatch,
  onOpenLiveChannel,
}: HomeViewProps) {
  const [searchInput, setSearchInput] = useState('');

  const heroArticle = breaking[0] || articles[0] || null;
  const latestWorldNews = articles
    .filter((a) => a.id !== heroArticle?.id)
    .slice(0, 6);

  // Recommended news prioritizes user's region or favorite sport keywords without inventing items
  const recommended = articles
    .filter((a) => {
      if (a.id === heroArticle?.id) return false;
      if (region !== 'all' && a.region === region) return true;
      const favSportHit = favoriteSports.some((s) =>
        `${a.title} ${a.summary}`.toLowerCase().includes(s.name.toLowerCase())
      );
      if (favSportHit) return true;
      const favTeamHit = favoriteTeams.some((t) =>
        `${a.title} ${a.summary}`.toLowerCase().includes(t.teamName.toLowerCase())
      );
      return favTeamHit;
    })
    .slice(0, 4);

  const recommendedList =
    recommended.length > 0 ? recommended : articles.slice(1, 5);

  const liveMatches = matches.filter((m) => m.status === 'live');
  const spotlightMatches =
    liveMatches.length > 0 ? liveMatches.slice(0, 6) : matches.slice(0, 6);

  const popularCategories = NEWS_CATEGORIES.filter(
    (c) =>
      c.id !== 'all' &&
      c.id !== 'breaking' &&
      ['world', 'politics', 'business', 'technology', 'science', 'economy', 'sports', 'health'].includes(c.id)
  );

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      onQuickSearch(searchInput.trim());
    }
  };

  return (
    <div className="space-y-8 pb-6">
      {/* 1. Search Bar + Sync Context */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <form onSubmit={submitSearch} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search global news, Ethiopia, clubs, players, Formula 1, tennis..."
              aria-label="Global search"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-sm text-stone-950 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-600"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors shrink-0"
          >
            Search
          </button>
        </form>

        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs font-mono text-stone-500 dark:text-stone-400">
          <span className="truncate">
            Updated{' '}
            {lastUpdatedIso
              ? new Date(lastUpdatedIso).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '—'}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#131722] text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5 hover:border-rose-500/40 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {/* 2. Breaking News Alert Banner */}
      {breaking.length > 0 && (
        <section
          aria-label="Breaking news banner"
          className="rounded-2xl bg-rose-950/95 dark:bg-rose-950/50 border border-rose-500/30 px-4 py-3 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <button
            type="button"
            onClick={() => onOpenArticle(breaking[0])}
            className="flex items-center gap-3 text-left min-w-0 flex-1 group min-h-[40px]"
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-rose-300 shrink-0 whitespace-nowrap">
              <Radio className="w-3.5 h-3.5" />
              <span>Breaking</span>
            </span>
            <span className="text-sm font-semibold truncate group-hover:underline">
              {breaking[0].title}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('world-news', { category: 'breaking' })}
            className="text-xs font-mono text-rose-200 hover:text-white inline-flex items-center gap-1 shrink-0 self-end sm:self-center whitespace-nowrap min-h-[36px]"
          >
            <span>All breaking ({breaking.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      {/* 3. Top Headlines (Hero + Quick Headlines Column) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-950 dark:text-white">
              Top Headlines
            </h2>
            <p className="text-xs font-mono text-stone-500 dark:text-stone-400 truncate">
              Verified feed · {newsProvider}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('world-news')}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1"
          >
            <span>World News</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {heroArticle ? (
          <NewsCard
            article={heroArticle}
            variant="hero"
            isBookmarked={bookmarkedIds.has(heroArticle.id)}
            onToggleBookmark={onToggleBookmark}
            onOpenArticle={onOpenArticle}
          />
        ) : (
          <div className="rounded-3xl p-8 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-center text-sm text-stone-500">
            {loading ? 'Loading live world headlines...' : 'No headlines matched the active filter.'}
          </div>
        )}
      </section>

      {/* Live TV & Video Streaming Strip */}
      {liveChannels.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Tv className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-950 dark:text-white">
                  Live News TV &amp; Video Streams
                </h2>
                <p className="text-xs font-mono text-stone-500 dark:text-stone-400">
                  Authorized HLS &amp; YouTube Live broadcasts · Tap to watch in-app
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('live-tv')}
              className="min-h-[42px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <span>Open Live TV</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {liveChannels
              .filter((c) => c.status === 'live')
              .slice(0, 4)
              .map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onOpenLiveChannel(ch.id)}
                  className="text-left p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 space-y-2 transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="inline-flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                      <Radio className="w-3.5 h-3.5" />
                      <span>LIVE {ch.format.toUpperCase()}</span>
                    </span>
                    <Play className="w-3.5 h-3.5 text-rose-500" />
                  </div>
                  <p className="text-sm font-bold text-stone-950 dark:text-white truncate">
                    {ch.name}
                  </p>
                  <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 truncate">
                    {ch.country} · {ch.category}
                  </p>
                </button>
              ))}
          </div>
        </section>
      )}

      {/* 4. Live Sports Scoreboard Strip & 5. Football Live Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Radio className="w-5 h-5 text-emerald-500" />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-950 dark:text-white">
                Football Live &amp; Scoreboard
              </h2>
              <p className="text-xs font-mono text-stone-500 dark:text-stone-400">
                {sportsProvider} · {liveMatches.length} live now · {matches.length} fixtures
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('football')}
              className="min-h-[40px] px-3 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <span>Football Center</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('live-sports')}
              className="min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-white/15 text-xs font-semibold text-stone-700 dark:text-stone-200"
            >
              Live Sports
            </button>
          </div>
        </div>

        {spotlightMatches.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {spotlightMatches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onOpenMatch(m)}
                className="text-left p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-emerald-500/40 transition-all space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-stone-500 dark:text-stone-400 truncate">
                    {m.league}
                  </span>
                  <span
                    className={`font-bold uppercase shrink-0 inline-flex items-center gap-1 whitespace-nowrap ${
                      m.status === 'live'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : m.status === 'completed'
                        ? 'text-stone-500 dark:text-stone-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {m.status === 'live' && <Radio className="w-3 h-3" />}
                    <span>{m.statusLabel}</span>
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-950 dark:text-white truncate">
                      {m.homeTeam.shortName}
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums text-stone-950 dark:text-white">
                      {m.homeTeam.score ?? '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-950 dark:text-white truncate">
                      {m.awayTeam.shortName}
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums text-stone-950 dark:text-white">
                      {m.awayTeam.score ?? '—'}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl p-6 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-sm text-stone-500 dark:text-stone-400">
            No live or scheduled football fixtures returned for this UTC window. Open Football Center to inspect yesterday/tomorrow schedules or Bundesliga standings.
          </div>
        )}
      </section>

      {/* 6. Other Sports Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-950 dark:text-white">
                All-Sports Pulse (21 Sports)
              </h2>
              <p className="text-xs font-mono text-stone-500 dark:text-stone-400">
                Cricket, Formula 1, Baseball, Ice Hockey, Basketball, Tennis, Athletics &amp; more
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('other-sports')}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1"
          >
            <span>Explore All 21</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {ALL_SPORTS_CATALOG.filter((s) => s.slug !== 'football')
            .slice(0, 14)
            .map((sport) => (
              <button
                key={sport.slug}
                type="button"
                onClick={() => onNavigate('other-sports', { sportSlug: sport.slug })}
                className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 text-xs font-semibold text-stone-800 dark:text-stone-200 whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                {sport.hasLiveScoreboard && (
                  <Radio className="w-3.5 h-3.5 text-emerald-500" />
                )}
                <span>{sport.name}</span>
              </button>
            ))}
        </div>

        {otherSportsHighlight.length > 0 && (
          <div className="grid md:grid-cols-2 gap-3">
            {otherSportsHighlight.map((sc) => (
              <div
                key={sc.sport.slug}
                className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-stone-950 dark:text-white">
                      {sc.sport.name}
                    </h3>
                    <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
                      {sc.availabilityMessage}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('other-sports', { sportSlug: sc.sport.slug })}
                    className="text-xs font-semibold text-rose-600 dark:text-rose-400 shrink-0"
                  >
                    Open →
                  </button>
                </div>

                {sc.standingsOrResults.length > 0 ? (
                  <div className="space-y-1.5">
                    {sc.standingsOrResults.slice(0, 4).map((r) => (
                      <div
                        key={r.position + r.name}
                        className="flex items-center justify-between text-xs py-1 border-b border-stone-100 dark:border-white/5 last:border-b-0"
                      >
                        <span className="font-mono text-stone-500 w-8">{r.position}</span>
                        <span className="font-semibold text-stone-900 dark:text-stone-100 flex-1 truncate">
                          {r.name}
                        </span>
                        <span className="font-mono text-stone-500 dark:text-stone-400">
                          {r.metric}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : sc.matches.length > 0 ? (
                  <div className="space-y-1.5">
                    {sc.matches.slice(0, 3).map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between text-xs py-1 border-b border-stone-100 dark:border-white/5 last:border-b-0"
                      >
                        <span className="truncate font-medium text-stone-900 dark:text-stone-100">
                          {m.homeTeam.shortName} vs {m.awayTeam.shortName}
                        </span>
                        <span className="font-mono font-bold text-stone-700 dark:text-stone-300 shrink-0 ml-2">
                          {m.homeTeam.score !== null && m.awayTeam.score !== null
                            ? `${m.homeTeam.score}–${m.awayTeam.score}`
                            : m.statusLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : sc.dispatches[0] ? (
                  <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2">
                    {sc.dispatches[0].title}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7. Popular Categories */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          <h2 className="font-display text-lg sm:text-xl font-bold text-stone-950 dark:text-white">
            Popular Categories
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {popularCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate('world-news', { category: cat.id })}
              className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 text-left flex items-center justify-between text-sm font-semibold text-stone-900 dark:text-stone-100 transition-colors"
            >
              <span>{cat.label}</span>
              <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
            </button>
          ))}
        </div>
      </section>

      {/* 8. Latest World News + 9. Trending Stories */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-950 dark:text-white">
              Latest World News
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('world-news')}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              View All Regions →
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {latestWorldNews.map((art) => (
              <NewsCard
                key={art.id}
                article={art}
                isBookmarked={bookmarkedIds.has(art.id)}
                onToggleBookmark={onToggleBookmark}
                onOpenArticle={onOpenArticle}
              />
            ))}
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Flame className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <h3 className="font-display text-lg font-bold text-stone-950 dark:text-white">
                Trending Stories
              </h3>
            </div>
            <div>
              {trending.slice(0, 6).map((art) => (
                <NewsCard
                  key={art.id}
                  article={art}
                  variant="compact"
                  isBookmarked={bookmarkedIds.has(art.id)}
                  onToggleBookmark={onToggleBookmark}
                  onOpenArticle={onOpenArticle}
                />
              ))}
            </div>
          </div>

          {/* 10. Recommended News */}
          <div className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h3 className="font-display text-lg font-bold text-stone-950 dark:text-white">
                  Recommended For You
                </h3>
              </div>
              <span className="text-[11px] font-mono text-stone-400">
                {region === 'all' ? 'Global' : region}
              </span>
            </div>
            <div>
              {recommendedList.map((art) => (
                <div
                  key={art.id}
                  onClick={() => onOpenArticle(art)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenArticle(art);
                    }
                  }}
                  className="py-3 border-b border-stone-100 dark:border-white/5 last:border-b-0 cursor-pointer group"
                >
                  <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mb-1">
                    {art.sourceName} · {formatRelativeTime(art.publishedAt)}
                  </p>
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 group-hover:text-rose-600 dark:group-hover:text-rose-400 line-clamp-2">
                    {art.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
