import { Calendar, RefreshCw, Search, Shield, Table2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FOOTBALL_LEAGUES } from '../data/options';
import { fetchFootball, fetchFootballStandings } from '../services/apiClient';
import { safeExternalUrl } from '../services/urlSafety';
import type {
  FavoriteTeam,
  FootballMatch,
  StandingsResponse,
} from '../types';
import { MatchCard } from './MatchCard';

interface FootballCenterViewProps {
  initialMatches: FootballMatch[];
  initialLeagueSlug?: string;
  favoriteTeamIds: Set<string>;
  onToggleFavoriteTeam: (team: FavoriteTeam) => void;
  onOpenMatch: (match: FootballMatch) => void;
}

function summarizeCounts(list: FootballMatch[]) {
  return {
    live: list.filter((m) => m.status === 'live').length,
    upcoming: list.filter((m) => m.status === 'upcoming').length,
    completed: list.filter((m) => m.status === 'completed').length,
  };
}

export function FootballCenterView({
  initialMatches,
  initialLeagueSlug,
  favoriteTeamIds,
  onToggleFavoriteTeam,
  onOpenMatch,
}: FootballCenterViewProps) {
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [leagueSlug, setLeagueSlug] = useState(initialLeagueSlug || 'all');
  const [sectionTab, setSectionTab] = useState<'matches' | 'standings'>('matches');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'completed'>('all');
  const [dateStr, setDateStr] = useState(todayStr);
  const [teamQuery, setTeamQuery] = useState('');

  const [matches, setMatches] = useState<FootballMatch[]>(initialMatches);
  const [provider, setProvider] = useState('BBC Sport Live & OpenLigaDB');
  const [counts, setCounts] = useState(() => summarizeCounts(initialMatches));
  const [loading, setLoading] = useState(false);

  const [standingsLeague, setStandingsLeague] = useState(
    initialLeagueSlug && initialLeagueSlug !== 'all' ? initialLeagueSlug : 'bundesliga'
  );
  const [standings, setStandings] = useState<StandingsResponse | null>(null);
  const [loadingStandings, setLoadingStandings] = useState(false);
  const isFirstMountRef = useRef(true);

  useEffect(() => {
    if (initialLeagueSlug) {
      setLeagueSlug(initialLeagueSlug);
      if (initialLeagueSlug !== 'all') {
        setStandingsLeague(initialLeagueSlug);
      }
    }
  }, [initialLeagueSlug]);

  const loadMatches = async (force = false) => {
    setLoading(true);
    try {
      const res = await fetchFootball({
        date: dateStr,
        league: leagueSlug,
        filter: statusFilter,
        force,
      });
      setMatches(res.matches);
      setProvider(res.provider);
      setCounts(res.counts);
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (
      isFirstMountRef.current &&
      initialMatches.length > 0 &&
      leagueSlug === 'all' &&
      statusFilter === 'all' &&
      dateStr === todayStr
    ) {
      isFirstMountRef.current = false;
      setMatches(initialMatches);
      setCounts(summarizeCounts(initialMatches));
      return;
    }
    isFirstMountRef.current = false;
    loadMatches(false);
  }, [dateStr, leagueSlug, statusFilter]);

  useEffect(() => {
    if (sectionTab !== 'standings') return;
    let cancelled = false;
    setLoadingStandings(true);
    fetchFootballStandings(standingsLeague)
      .then((res) => {
        if (!cancelled) setStandings(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingStandings(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sectionTab, standingsLeague]);

  const qLower = teamQuery.trim().toLowerCase();
  const visibleMatches = qLower
    ? matches.filter((m) =>
        `${m.league} ${m.country} ${m.homeTeam.name} ${m.awayTeam.name} ${m.events
          .map((e) => e.player)
          .join(' ')}`
          .toLowerCase()
          .includes(qLower)
      )
    : matches;

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold mb-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Football Center</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
            Leagues, Live Scores, Fixtures &amp; Tables
          </h1>
          <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-1">
            {provider} · {counts.live} live · {counts.upcoming} upcoming · {counts.completed} finished
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSectionTab('matches')}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              sectionTab === 'matches'
                ? 'bg-rose-600 text-white'
                : 'bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Matches</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('standings')}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              sectionTab === 'standings'
                ? 'bg-rose-600 text-white'
                : 'bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-200'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Standings</span>
          </button>
          <button
            type="button"
            onClick={() => loadMatches(true)}
            disabled={loading}
            aria-label="Refresh football scores"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 flex items-center justify-center text-stone-700 dark:text-stone-200"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {sectionTab === 'matches' ? (
        <>
          <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-white/5 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'live', label: `Live (${counts.live})` },
                    { id: 'upcoming', label: `Fixtures (${counts.upcoming})` },
                    { id: 'completed', label: `Results (${counts.completed})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStatusFilter(t.id)}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      statusFilter === t.id
                        ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-950'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial">
                <div className="relative flex-1 sm:w-52">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={teamQuery}
                    onChange={(e) => setTeamQuery(e.target.value)}
                    placeholder="Team, scorer, or club..."
                    aria-label="Filter matches by club or scorer"
                    className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-xs text-stone-900 dark:text-white"
                  />
                </div>
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  aria-label="Match date"
                  className="min-h-[40px] px-3 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-xs font-mono text-stone-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {FOOTBALL_LEAGUES.map((l) => (
                <button
                  key={l.slug}
                  type="button"
                  onClick={() => {
                    setLeagueSlug(l.slug);
                    if (l.slug !== 'all') setStandingsLeague(l.slug);
                  }}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    leagueSlug === l.slug
                      ? 'bg-rose-600 text-white'
                      : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </section>

          {visibleMatches.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {visibleMatches.map((m) => (
                <MatchCard
                  key={m.id}
                  match={m}
                  favoriteTeamIds={favoriteTeamIds}
                  onToggleFavoriteTeam={onToggleFavoriteTeam}
                  onOpenMatch={onOpenMatch}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl p-8 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-center space-y-2">
              <p className="text-sm font-semibold text-stone-900 dark:text-white">
                {loading
                  ? 'Fetching live football matches...'
                  : 'No verified matches found for this league and date filter.'}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Try switching to All Leagues or another matchday date. Ethiopian Football &amp; CAF fixtures appear automatically when scheduled or when API_FOOTBALL_KEY is configured.
              </p>
            </div>
          )}
        </>
      ) : (
        <section className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {FOOTBALL_LEAGUES.filter((l) => l.slug !== 'all').map((l) => (
              <button
                key={l.slug}
                type="button"
                onClick={() => setStandingsLeague(l.slug)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  standingsLeague === l.slug
                    ? 'bg-rose-600 text-white'
                    : 'bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-300'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          {loadingStandings ? (
            <div className="rounded-2xl p-8 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-center text-sm text-stone-500">
              Loading official standings table...
            </div>
          ) : standings && standings.available && standings.rows.length > 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 overflow-hidden">
              <div className="px-4 py-3 border-b border-stone-200 dark:border-white/10 flex items-center justify-between text-xs font-mono text-stone-500 dark:text-stone-400">
                <span className="font-bold text-stone-900 dark:text-white">
                  {standings.leagueName} ({standings.season})
                </span>
                <span>{standings.provider}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-stone-50 dark:bg-white/5 font-mono text-[11px] text-stone-500 dark:text-stone-400 uppercase">
                    <tr>
                      <th className="px-3 py-2.5">#</th>
                      <th className="px-3 py-2.5">Club</th>
                      <th className="px-2.5 py-2.5 text-center">P</th>
                      <th className="px-2.5 py-2.5 text-center">W</th>
                      <th className="px-2.5 py-2.5 text-center">D</th>
                      <th className="px-2.5 py-2.5 text-center">L</th>
                      <th className="px-2.5 py-2.5 text-center">GD</th>
                      <th className="px-3 py-2.5 text-right">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-white/5 font-mono tabular-nums">
                    {standings.rows.map((r) => (
                      <tr key={r.teamId} className="hover:bg-stone-50 dark:hover:bg-white/5">
                        <td className="px-3 py-2.5 font-bold text-stone-500">{r.position}</td>
                        <td className="px-3 py-2.5 font-sans font-semibold text-stone-950 dark:text-white">
                          <div className="flex items-center gap-2">
                            {safeExternalUrl(r.logoUrl) && (
                              <img
                                src={safeExternalUrl(r.logoUrl)!}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-4 h-4 object-contain"
                              />
                            )}
                            <span>{r.teamName}</span>
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5 text-center">{r.played}</td>
                        <td className="px-2.5 py-2.5 text-center">{r.won}</td>
                        <td className="px-2.5 py-2.5 text-center">{r.drawn}</td>
                        <td className="px-2.5 py-2.5 text-center">{r.lost}</td>
                        <td className="px-2.5 py-2.5 text-center">{r.goalDiff}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-stone-950 dark:text-white">
                          {r.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl p-6 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 space-y-2">
              <p className="text-sm font-bold text-stone-950 dark:text-white">
                {standings?.leagueName || 'League Standings'}
              </p>
              <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                {standings?.message ||
                  'Select Bundesliga for immediate live OpenLigaDB standings, or configure FOOTBALL_DATA_API_KEY in server secrets for Premier League, La Liga, Serie A, Ligue 1, and Champions League tables.'}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
