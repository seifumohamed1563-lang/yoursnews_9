import { Award, Calendar, ExternalLink, Radio, Star, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { safeExternalUrl } from '../services/urlSafety';
import type { FavoriteTeam, FootballMatch } from '../types';

interface MatchDetailModalProps {
  match: FootballMatch | null;
  allMatches: FootballMatch[];
  favoriteTeamIds: Set<string>;
  onToggleFavoriteTeam: (team: FavoriteTeam) => void;
  onClose: () => void;
}

export function MatchDetailModal({
  match,
  allMatches,
  favoriteTeamIds,
  onToggleFavoriteTeam,
  onClose,
}: MatchDetailModalProps) {
  const [tab, setTab] = useState<'timeline' | 'stats' | 'profiles'>('timeline');
  const [selectedTeamSide, setSelectedTeamSide] = useState<'home' | 'away'>('home');

  useEffect(() => {
    setTab('timeline');
    setSelectedTeamSide('home');
  }, [match?.id]);

  useEffect(() => {
    if (!match) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match, onClose]);

  if (!match) return null;

  const safeMatchUrl = safeExternalUrl(match.matchUrl);
  const safeHomeLogo = safeExternalUrl(match.homeTeam.logoUrl);
  const safeAwayLogo = safeExternalUrl(match.awayTeam.logoUrl);

  const homeFav = favoriteTeamIds.has(match.homeTeam.id);
  const awayFav = favoriteTeamIds.has(match.awayTeam.id);

  const activeTeam = selectedTeamSide === 'home' ? match.homeTeam : match.awayTeam;
  const activeTeamMatches = allMatches.filter(
    (m) =>
      m.homeTeam.name.toLowerCase() === activeTeam.name.toLowerCase() ||
      m.awayTeam.name.toLowerCase() === activeTeam.name.toLowerCase()
  );

  const recordedPlayers = Array.from(
    new Map(
      match.events
        .filter((e) => e.team === selectedTeamSide)
        .map((e) => [
          e.player,
          {
            player: e.player,
            events: match.events.filter(
              (ev) => ev.team === selectedTeamSide && ev.player === e.player
            ),
          },
        ])
    ).values()
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${match.homeTeam.name} vs ${match.awayTeam.name}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#121620] border border-stone-200 dark:border-white/15 shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3.5 bg-white/95 dark:bg-[#121620]/95 backdrop-blur-md border-b border-stone-200 dark:border-white/10">
          <div className="min-w-0">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 truncate">
              {match.league} {match.stage ? `· ${match.stage}` : ''}
            </p>
            <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
              {match.country} ·{' '}
              {new Date(match.kickoffIso).toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match details"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-stone-500 hover:text-stone-950 dark:text-stone-400 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Scoreboard Header */}
          <div className="rounded-2xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 p-5">
            <div className="text-center mb-3">
              <span
                className={`inline-flex items-center justify-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider ${
                  match.status === 'live'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : match.status === 'completed'
                    ? 'text-stone-500 dark:text-stone-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {match.status === 'live' && <Radio className="w-3.5 h-3.5" />}
                <span>
                  {match.status === 'live' ? `LIVE · ${match.statusLabel}` : match.statusLabel}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-11 items-center gap-2">
              <div className="col-span-4 flex flex-col items-center text-center gap-2">
                {safeHomeLogo ? (
                  <img
                    src={safeHomeLogo}
                    alt={match.homeTeam.name}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 object-contain"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-stone-200 dark:bg-white/10 flex items-center justify-center font-mono text-xs font-bold">
                    {match.homeTeam.shortName.slice(0, 3).toUpperCase()}
                  </div>
                )}
                <p className="text-sm font-bold text-stone-950 dark:text-white leading-tight">
                  {match.homeTeam.name}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onToggleFavoriteTeam({
                      teamId: match.homeTeam.id,
                      teamName: match.homeTeam.name,
                      sport: match.sport,
                      league: match.league,
                    })
                  }
                  className={`min-h-[40px] px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border whitespace-nowrap ${
                    homeFav
                      ? 'border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-300'
                      : 'border-stone-200 dark:border-white/10 text-stone-500 dark:text-stone-400'
                  }`}
                >
                  <Star className={`w-3 h-3 ${homeFav ? 'fill-current' : ''}`} />
                  <span>{homeFav ? 'Following' : 'Follow'}</span>
                </button>
              </div>

              <div className="col-span-3 text-center">
                <div className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-stone-950 dark:text-white">
                  {match.homeTeam.score !== null && match.awayTeam.score !== null
                    ? `${match.homeTeam.score} : ${match.awayTeam.score}`
                    : 'vs'}
                </div>
                {match.homeTeam.halftimeScore !== undefined &&
                  match.homeTeam.halftimeScore !== null &&
                  match.awayTeam.halftimeScore !== null && (
                    <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 mt-1">
                      HT {match.homeTeam.halftimeScore}–{match.awayTeam.halftimeScore}
                    </p>
                  )}
              </div>

              <div className="col-span-4 flex flex-col items-center text-center gap-2">
                {safeAwayLogo ? (
                  <img
                    src={safeAwayLogo}
                    alt={match.awayTeam.name}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 object-contain"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-stone-200 dark:bg-white/10 flex items-center justify-center font-mono text-xs font-bold">
                    {match.awayTeam.shortName.slice(0, 3).toUpperCase()}
                  </div>
                )}
                <p className="text-sm font-bold text-stone-950 dark:text-white leading-tight">
                  {match.awayTeam.name}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onToggleFavoriteTeam({
                      teamId: match.awayTeam.id,
                      teamName: match.awayTeam.name,
                      sport: match.sport,
                      league: match.league,
                    })
                  }
                  className={`min-h-[40px] px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border whitespace-nowrap ${
                    awayFav
                      ? 'border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-300'
                      : 'border-stone-200 dark:border-white/10 text-stone-500 dark:text-stone-400'
                  }`}
                >
                  <Star className={`w-3 h-3 ${awayFav ? 'fill-current' : ''}`} />
                  <span>{awayFav ? 'Following' : 'Follow'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Detail Tabs */}
          <div className="flex gap-1.5 bg-stone-100 dark:bg-white/5 p-1 rounded-xl">
            {(
              [
                { id: 'timeline', label: 'Match Events' },
                { id: 'stats', label: 'Statistics' },
                { id: 'profiles', label: 'Team & Player Profiles' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  tab === t.id
                    ? 'bg-rose-600 text-white'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'timeline' && (
            <div className="space-y-2">
              {match.events.length > 0 ? (
                match.events.map((ev, idx) => (
                  <div
                    key={`${ev.player}_${ev.minute}_${idx}`}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl border border-stone-200 dark:border-white/10 text-sm ${
                      ev.team === 'home' ? 'bg-stone-50 dark:bg-white/5' : 'bg-white dark:bg-black/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400 w-9 shrink-0">
                        {ev.minute}
                      </span>
                      <span className="font-semibold text-stone-900 dark:text-white truncate">
                        {ev.player}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-stone-500 dark:text-stone-400 uppercase shrink-0 ml-2">
                      {ev.team === 'home' ? match.homeTeam.shortName : match.awayTeam.shortName} ·{' '}
                      {ev.type.replace('_', ' ')}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-stone-500 dark:text-stone-400 py-4 text-center">
                  {match.status === 'upcoming'
                    ? 'Match events will appear here after kickoff.'
                    : 'No detailed goal or card timeline provided by the live scoreboard feed for this fixture.'}
                </p>
              )}
            </div>
          )}

          {tab === 'stats' && (
            <div className="space-y-2.5">
              {match.stats.length > 0 ? (
                match.stats.map((st) => (
                  <div
                    key={st.label}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-stone-50 dark:bg-white/5 border border-stone-200 dark:border-white/10 text-sm"
                  >
                    <span className="font-mono font-bold tabular-nums text-stone-950 dark:text-white w-14">
                      {st.home}
                    </span>
                    <span className="text-xs font-medium text-stone-600 dark:text-stone-300 text-center">
                      {st.label}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-stone-950 dark:text-white w-14 text-right">
                      {st.away}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-stone-500 dark:text-stone-400 py-4 text-center">
                  Extended possession/shots statistics require an API-Football v3 key in server configuration; halftime and goal tallies appear automatically when available.
                </p>
              )}
            </div>
          )}

          {tab === 'profiles' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTeamSide('home')}
                  className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold border ${
                    selectedTeamSide === 'home'
                      ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                      : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {match.homeTeam.name}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTeamSide('away')}
                  className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold border ${
                    selectedTeamSide === 'away'
                      ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                      : 'border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {match.awayTeam.name}
                </button>
              </div>

              <div className="rounded-xl border border-stone-200 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  <Users className="w-3.5 h-3.5 text-rose-500" />
                  <span>Active Match Players ({activeTeam.shortName})</span>
                </div>
                {recordedPlayers.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {recordedPlayers.map((p) => (
                      <div
                        key={p.player}
                        className="p-2.5 rounded-lg bg-stone-50 dark:bg-white/5 flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-stone-900 dark:text-white inline-flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-amber-500" />
                          {p.player}
                        </span>
                        <span className="font-mono text-stone-500 dark:text-stone-400">
                          {p.events.map((e) => `${e.minute} (${e.type.replace('_', ' ')})`).join(', ')}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Individual matchday player events appear when goals or cards are recorded in the live feed.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-stone-200 dark:border-white/10 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Fixtures in Current Schedule Window ({activeTeamMatches.length})</span>
                </div>
                {activeTeamMatches.map((tm) => (
                  <div
                    key={tm.id}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-stone-100 dark:border-white/5 last:border-b-0"
                  >
                    <span className="text-stone-800 dark:text-stone-200 truncate">
                      {tm.homeTeam.shortName} vs {tm.awayTeam.shortName}
                    </span>
                    <span className="font-mono text-stone-500 dark:text-stone-400 shrink-0 ml-2">
                      {tm.homeTeam.score !== null && tm.awayTeam.score !== null
                        ? `${tm.homeTeam.score}–${tm.awayTeam.score} (${tm.statusLabel})`
                        : tm.statusLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {safeMatchUrl && (
            <a
              href={safeMatchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-white/15 bg-stone-50 dark:bg-white/5 hover:border-rose-500/40 text-xs font-semibold text-stone-800 dark:text-stone-200 inline-flex items-center justify-center gap-2"
            >
              <span>Open Official Match Coverage</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
