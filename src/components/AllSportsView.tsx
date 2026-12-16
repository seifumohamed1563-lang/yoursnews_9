import { ExternalLink, Info, Radio, RefreshCw, Star, Trophy, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ALL_SPORTS_CATALOG } from '../data/options';
import { fetchLiveMediaChannels, fetchSportCenter } from '../services/apiClient';
import { safeExternalUrl } from '../services/urlSafety';
import type {
  FavoriteTeam,
  FootballMatch,
  LiveMediaChannel,
  SportCenterResponse,
} from '../types';
import { MatchCard } from './MatchCard';
import { formatRelativeTime } from './NewsCard';

interface AllSportsViewProps {
  mode: 'live-sports' | 'other-sports';
  selectedSportSlug: string;
  favoriteSportSlugs: Set<string>;
  favoriteTeamIds: Set<string>;
  onSelectSport: (slug: string) => void;
  onToggleFavoriteSport: (slug: string, name: string) => void;
  onToggleFavoriteTeam: (team: FavoriteTeam) => void;
  onOpenMatch: (match: FootballMatch) => void;
  onOpenLiveChannel: (channelId: string) => void;
}

export function AllSportsView({
  mode,
  selectedSportSlug,
  favoriteSportSlugs,
  favoriteTeamIds,
  onSelectSport,
  onToggleFavoriteSport,
  onToggleFavoriteTeam,
  onOpenMatch,
  onOpenLiveChannel,
}: AllSportsViewProps) {
  const [center, setCenter] = useState<SportCenterResponse | null>(null);
  const [sportsChannels, setSportsChannels] = useState<LiveMediaChannel[]>([]);
  const [loading, setLoading] = useState(false);
  const [countryFilter, setCountryFilter] = useState('ALL');

  const visibleCatalog =
    mode === 'live-sports'
      ? ALL_SPORTS_CATALOG.filter((s) => s.hasLiveScoreboard)
      : ALL_SPORTS_CATALOG;

  const activeSlug =
    mode === 'live-sports' &&
    !visibleCatalog.some((s) => s.slug === selectedSportSlug)
      ? 'football'
      : selectedSportSlug;

  const loadCenter = async () => {
    setLoading(true);
    try {
      const [data, mediaData] = await Promise.all([
        fetchSportCenter(activeSlug),
        fetchLiveMediaChannels({ category: 'sports' }).catch(() => null),
      ]);
      setCenter(data);
      if (mediaData) {
        setSportsChannels(mediaData.channels);
      }
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCenter();
  }, [activeSlug]);

  const isFavSport = favoriteSportSlugs.has(activeSlug);
  const currentDef =
    ALL_SPORTS_CATALOG.find((s) => s.slug === activeSlug) ||
    ALL_SPORTS_CATALOG[0];

  const countries = Array.from(
    new Set((center?.matches ?? []).map((m) => m.country).filter(Boolean))
  );

  const filteredMatches =
    countryFilter === 'ALL'
      ? center?.matches ?? []
      : (center?.matches ?? []).filter((m) => m.country === countryFilter);

  const matchingStreams = sportsChannels.filter(
    (ch) =>
      ch.sport === activeSlug ||
      ch.sport === 'multi' ||
      ch.name.toLowerCase().includes(currentDef.name.toLowerCase()) ||
      ch.description.toLowerCase().includes(currentDef.name.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-600 dark:text-amber-400 font-semibold mb-1">
            {mode === 'live-sports' ? (
              <Radio className="w-3.5 h-3.5" />
            ) : (
              <Trophy className="w-3.5 h-3.5" />
            )}
            <span>
              {mode === 'live-sports' ? 'Live Sports Arena' : 'All 21 Sports Hub'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
            {currentDef.name}
          </h1>
          <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-1">
            {center?.provider || currentDef.providerNote}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavoriteSport(currentDef.slug, currentDef.name)}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border ${
              isFavSport
                ? 'border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                : 'border-stone-200 dark:border-white/10 bg-white dark:bg-[#131722] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isFavSport ? 'fill-current' : ''}`} />
            <span>{isFavSport ? 'Favorite Sport' : 'Follow Sport'}</span>
          </button>
          <button
            type="button"
            onClick={loadCenter}
            disabled={loading}
            className="min-h-[42px] px-3.5 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {/* Sport Switcher Grid */}
      <section className="flex gap-2 overflow-x-auto sm:flex-wrap no-scrollbar pb-1">
        {visibleCatalog.map((sport) => (
          <button
            key={sport.slug}
            type="button"
            onClick={() => {
              setCountryFilter('ALL');
              onSelectSport(sport.slug);
            }}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeSlug === sport.slug
                ? 'bg-rose-600 text-white'
                : 'bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-200 hover:border-rose-500/40'
            }`}
          >
            {sport.hasLiveScoreboard && (
              <Radio
                className={`w-3.5 h-3.5 ${
                  activeSlug === sport.slug ? 'text-white' : 'text-emerald-500'
                }`}
              />
            )}
            <span>{sport.name}</span>
          </button>
        ))}
      </section>

      {/* Availability Status Notice (Never Fakes Scores) */}
      {center && (
        <div className="rounded-2xl bg-stone-100 dark:bg-[#131722] border border-stone-200 dark:border-white/10 px-4 py-3 flex items-start gap-3 text-xs text-stone-700 dark:text-stone-300">
          <Info className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{center.availabilityMessage}</p>
        </div>
      )}

      {/* Results / Standings Table (e.g., Formula 1 Official Race Classification) */}
      {center && center.standingsOrResults.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 dark:border-white/10 text-xs font-mono font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300">
            Official Race Classification
          </div>
          <div className="divide-y divide-stone-100 dark:divide-white/5">
            {center.standingsOrResults.map((row) => (
              <div
                key={row.position + row.name}
                className="px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400 w-8 shrink-0">
                    {row.position}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-950 dark:text-white truncate">
                      {row.name}
                    </p>
                    <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 truncate">
                      {row.detail}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-stone-700 dark:text-stone-300 shrink-0">
                  {row.metric}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live / Upcoming / Completed Matches */}
      {center && center.matches.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg sm:text-xl font-bold text-stone-950 dark:text-white">
              Scoreboard &amp; Fixtures ({filteredMatches.length})
            </h2>
            {countries.length > 1 && (
              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                aria-label="Filter matches by country"
                className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-xs text-stone-900 dark:text-white"
              >
                <option value="ALL">All Countries / Regions</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredMatches.map((m) => (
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

      {/* Official Authorized Sports Broadcasters & Live Video */}
      {matchingStreams.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg sm:text-xl font-bold text-stone-950 dark:text-white">
              Official {currentDef.name} Broadcasters &amp; Live Streams
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchingStreams.map((ch) => {
              const safeOfficial = safeExternalUrl(ch.officialUrl);
              return (
                <div
                  key={ch.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span
                        className={`inline-flex items-center gap-1 font-bold uppercase ${
                          ch.status === 'live'
                            ? 'text-rose-600 dark:text-rose-400'
                            : ch.status === 'upcoming'
                            ? 'text-amber-600 dark:text-amber-300'
                            : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {ch.status === 'live' && <Radio className="w-3 h-3" />}
                        <span>
                          {ch.status === 'broadcaster_portal'
                            ? 'Official Broadcaster'
                            : ch.status}
                        </span>
                      </span>
                      <span className="text-stone-500 dark:text-stone-400 truncate">
                        {ch.broadcasterName}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-stone-950 dark:text-white leading-snug">
                      {ch.name}
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                      {ch.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenLiveChannel(ch.id)}
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Tv className="w-3.5 h-3.5" />
                      <span>Open Player</span>
                    </button>
                    {safeOfficial && (
                      <a
                        href={safeOfficial}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-white/10 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-white/5 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>Official</span>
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

      {/* Verified Dispatches */}
      <section className="space-y-3">
        <h2 className="font-display text-lg sm:text-xl font-bold text-stone-950 dark:text-white">
          Verified {currentDef.name} Dispatches
        </h2>
        {center && center.dispatches.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {center.dispatches.map((item) => {
              const safeDispatchUrl = safeExternalUrl(item.url);
              return safeDispatchUrl ? (
                <a
                  key={item.id}
                  href={safeDispatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 flex flex-col justify-between gap-2.5 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-stone-500 dark:text-stone-400">
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        {item.sourceName}
                      </span>
                      <span>{formatRelativeTime(item.publishedAt)}</span>
                    </div>
                    <h3 className="text-sm font-bold text-stone-950 dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                      {item.summary}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                    <span>Open full dispatch</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </a>
              ) : (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-stone-500 dark:text-stone-400">
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {item.sourceName}
                    </span>
                    <span>{formatRelativeTime(item.publishedAt)}</span>
                  </div>
                  <h3 className="text-sm font-bold text-stone-950 dark:text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                    {item.summary}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl p-6 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-xs text-stone-500 dark:text-stone-400">
            {loading ? `Loading ${currentDef.name} updates...` : `No recent dispatches returned for ${currentDef.name} right now.`}
          </div>
        )}
      </section>
    </div>
  );
}
