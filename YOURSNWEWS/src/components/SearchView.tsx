import { ArrowRight, ExternalLink, Globe, Play, Search, Shield, Trophy, Tv, Youtube } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  FOOTBALL_LEAGUES,
  NEWS_CATEGORIES,
  NEWS_REGIONS,
} from '../data/options';
import { fetchGlobalSearch } from '../services/apiClient';
import { safeExternalUrl } from '../services/urlSafety';
import type {
  FavoriteTeam,
  FootballMatch,
  NavPage,
  NewsArticle,
  NewsCategory,
  NewsRegion,
  SearchResponse,
  YouTubeLiveResult,
} from '../types';
import { MatchCard } from './MatchCard';
import { NewsCard } from './NewsCard';

interface SearchViewProps {
  initialQuery: string;
  country: string;
  language: string;
  bookmarkedIds: Set<string>;
  favoriteTeamIds: Set<string>;
  onToggleBookmark: (article: NewsArticle) => void;
  onToggleFavoriteTeam: (team: FavoriteTeam) => void;
  onOpenArticle: (article: NewsArticle) => void;
  onOpenMatch: (match: FootballMatch) => void;
  onOpenLiveChannel: (channelId: string) => void;
  onOpenYouTubeStream?: (yt: YouTubeLiveResult) => void;
  onNavigate: (
    page: NavPage,
    opts?: {
      region?: NewsRegion;
      category?: NewsCategory;
      sportSlug?: string;
      leagueSlug?: string;
    }
  ) => void;
}

const SUGGESTIONS = [
  'Ethiopia',
  'Premier League',
  'Champions League',
  'Formula 1',
  'Technology',
  'Climate',
  'Basketball',
  'Munich',
];

export function SearchView({
  initialQuery,
  country,
  language,
  bookmarkedIds,
  favoriteTeamIds,
  onToggleBookmark,
  onToggleFavoriteTeam,
  onOpenArticle,
  onOpenMatch,
  onOpenLiveChannel,
  onOpenYouTubeStream,
  onNavigate,
}: SearchViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [resultTab, setResultTab] = useState<'all' | 'news' | 'matches' | 'media' | 'topics'>('all');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const runSearch = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults(null);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchGlobalSearch({ q: trimmed, country, lang: language });
      setResults(data);
    } catch {
      // ignore error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      runSearch(initialQuery);
    }
  }, [initialQuery]);

  const qLower = query.trim().toLowerCase();
  const matchedRegions = qLower
    ? NEWS_REGIONS.filter(
        (r) => r.id !== 'all' && r.label.toLowerCase().includes(qLower)
      )
    : [];
  const matchedCategories = qLower
    ? NEWS_CATEGORIES.filter(
        (c) => c.id !== 'all' && c.label.toLowerCase().includes(qLower)
      )
    : [];
  const matchedLeagues = qLower
    ? FOOTBALL_LEAGUES.filter(
        (l) =>
          l.slug !== 'all' &&
          `${l.label} ${l.country}`.toLowerCase().includes(qLower)
      )
    : [];

  const topicCount =
    (results?.sports.length ?? 0) +
    matchedRegions.length +
    matchedCategories.length +
    matchedLeagues.length;

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold">
          <Search className="w-3.5 h-3.5" />
          <span>Global Search Engine</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
          Search News, Countries, Clubs, Players &amp; Sports
        </h1>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try Ethiopia, Arsenal, Harry Kane, Bundesliga, Technology, F1..."
            aria-label="Global search query"
            className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-sm text-stone-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-600"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="min-h-[46px] px-5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shrink-0"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setQuery(s);
              runSearch(s);
            }}
            className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-xs font-medium text-stone-700 dark:text-stone-300 hover:border-rose-500/40"
          >
            {s}
          </button>
        ))}
      </div>

      {results && (
        <div className="space-y-5">
          <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-white/5 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
            {(
              [
                {
                  id: 'all',
                  label: `All (${
                    results.news.length +
                    results.matches.length +
                    (results.channels?.length ?? 0) +
                    (results.youtubeLive?.length ?? 0) +
                    topicCount
                  })`,
                },
                { id: 'news', label: `News (${results.news.length})` },
                { id: 'matches', label: `Matches (${results.matches.length})` },
                {
                  id: 'media',
                  label: `TV & Live (${
                    (results.channels?.length ?? 0) + (results.youtubeLive?.length ?? 0)
                  })`,
                },
                { id: 'topics', label: `Topics (${topicCount})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setResultTab(t.id)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  resultTab === t.id
                    ? 'bg-rose-600 text-white'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {(resultTab === 'all' || resultTab === 'topics') && topicCount > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
                Sports, Regions &amp; Competitions
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {results.sports.map((sp) => (
                  <button
                    key={sp.slug}
                    type="button"
                    onClick={() => onNavigate('other-sports', { sportSlug: sp.slug })}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <Trophy className="w-4 h-4 text-amber-500" />
                      <div>
                        <p className="text-sm font-bold text-stone-950 dark:text-white">
                          {sp.name}
                        </p>
                        <p className="text-[11px] font-mono text-stone-500">Sport Hub</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400" />
                  </button>
                ))}
                {matchedRegions.map((reg) => (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => onNavigate('world-news', { region: reg.id })}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <Globe className="w-4 h-4 text-rose-500" />
                      <div>
                        <p className="text-sm font-bold text-stone-950 dark:text-white">
                          {reg.label}
                        </p>
                        <p className="text-[11px] font-mono text-stone-500">News Region</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400" />
                  </button>
                ))}
                {matchedCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onNavigate('world-news', { category: cat.id })}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 flex items-center justify-between text-left"
                  >
                    <div>
                      <p className="text-sm font-bold text-stone-950 dark:text-white">
                        {cat.label}
                      </p>
                      <p className="text-[11px] font-mono text-stone-500">News Category</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400" />
                  </button>
                ))}
                {matchedLeagues.map((lg) => (
                  <button
                    key={lg.slug}
                    type="button"
                    onClick={() => onNavigate('football', { leagueSlug: lg.slug })}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-emerald-500/40 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <Shield className="w-4 h-4 text-emerald-500" />
                      <div>
                        <p className="text-sm font-bold text-stone-950 dark:text-white">
                          {lg.label}
                        </p>
                        <p className="text-[11px] font-mono text-stone-500">
                          Football · {lg.country}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {(resultTab === 'all' || resultTab === 'matches') &&
            results.matches.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
                  Matches, Clubs &amp; Scorers ({results.matches.length})
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {results.matches.map((m) => (
                    <MatchCard
                      key={m.id}
                      match={m}
                      favoriteTeamIds={favoriteTeamIds}
                      onToggleFavoriteTeam={onToggleFavoriteTeam}
                      onOpenMatch={onOpenMatch}
                    />
                  ))}
                </div>
              </section>
            )}

          {(resultTab === 'all' || resultTab === 'news') &&
            results.news.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
                  Global News Results ({results.news.length})
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.news.map((art) => (
                    <NewsCard
                      key={art.id}
                      article={art}
                      isBookmarked={bookmarkedIds.has(art.id)}
                      onToggleBookmark={onToggleBookmark}
                      onOpenArticle={onOpenArticle}
                    />
                  ))}
                </div>
              </section>
            )}

          {(resultTab === 'all' || resultTab === 'media') &&
            ((results.channels?.length ?? 0) > 0 ||
              (results.youtubeLive?.length ?? 0) > 0) && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
                  Live TV Channels &amp; YouTube Live Streams
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(results.channels ?? []).map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onOpenLiveChannel(ch.id)}
                      className="text-left p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Tv className="w-5 h-5 text-rose-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-stone-950 dark:text-white truncate">
                            {ch.name}
                          </p>
                          <p className="text-[11px] font-mono text-stone-500 truncate">
                            {ch.country} · {ch.format.toUpperCase()} · {ch.status}
                          </p>
                        </div>
                      </div>
                      <Play className="w-4 h-4 text-rose-500 shrink-0" />
                    </button>
                  ))}
                  {(results.youtubeLive ?? []).map((yt) => {
                    const safeWatch = safeExternalUrl(yt.watchUrl);
                    return (
                      <div
                        key={yt.videoId}
                        className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Youtube className="w-5 h-5 text-rose-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-stone-950 dark:text-white truncate">
                              {yt.title}
                            </p>
                            <p className="text-[11px] font-mono text-stone-500 truncate">
                              {yt.channelTitle} · YouTube Live
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {onOpenYouTubeStream && (
                            <button
                              type="button"
                              onClick={() => onOpenYouTubeStream(yt)}
                              className="flex-1 min-h-[40px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Play Live</span>
                            </button>
                          )}
                          {safeWatch && (
                            <a
                              href={safeWatch}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-white/10 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-white/5 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <span>YouTube</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

          {results.news.length === 0 &&
            results.matches.length === 0 &&
            (results.channels?.length ?? 0) === 0 &&
            (results.youtubeLive?.length ?? 0) === 0 &&
            topicCount === 0 && (
              <div className="rounded-2xl p-8 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-center space-y-2">
                <p className="text-sm font-bold text-stone-950 dark:text-white">
                  No verified matches, streams, or stories found for &ldquo;{results.query}&rdquo;
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Try another city, club, player name, TV channel, or sport from the quick suggestions above.
                </p>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
