import { Radio, Star } from 'lucide-react';
import { safeExternalUrl } from '../services/urlSafety';
import type { FavoriteTeam, FootballMatch } from '../types';

interface MatchCardProps {
  match: FootballMatch;
  favoriteTeamIds: Set<string>;
  onToggleFavoriteTeam: (team: FavoriteTeam) => void;
  onOpenMatch: (match: FootballMatch) => void;
}

export function MatchCard({
  match,
  favoriteTeamIds,
  onToggleFavoriteTeam,
  onOpenMatch,
}: MatchCardProps) {
  const homeFav = favoriteTeamIds.has(match.homeTeam.id);
  const awayFav = favoriteTeamIds.has(match.awayTeam.id);
  const goalSummary = match.events
    .filter((e) => e.type !== 'red_card')
    .slice(0, 3)
    .map((e) => `${e.player} ${e.minute}`)
    .join(' · ');

  return (
    <div
      onClick={() => onOpenMatch(match)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenMatch(match);
        }
      }}
      className="group cursor-pointer rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-emerald-500/40 p-4 space-y-3 transition-all"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
        <span className="text-stone-500 dark:text-stone-400 truncate">
          {match.league} {match.stage ? `· ${match.stage}` : ''}
        </span>
        <span
          className={`font-bold uppercase shrink-0 inline-flex items-center gap-1 whitespace-nowrap ${
            match.status === 'live'
              ? 'text-emerald-600 dark:text-emerald-400'
              : match.status === 'completed'
              ? 'text-stone-500 dark:text-stone-400'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        >
          {match.status === 'live' && <Radio className="w-3 h-3" />}
          <span>{match.statusLabel}</span>
        </span>
      </div>

      <div className="space-y-1">
        {[
          { team: match.homeTeam, isFav: homeFav },
          { team: match.awayTeam, isFav: awayFav },
        ].map(({ team, isFav }) => {
          const safeLogo = safeExternalUrl(team.logoUrl);
          return (
            <div key={team.id} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavoriteTeam({
                      teamId: team.id,
                      teamName: team.name,
                      sport: match.sport,
                      league: match.league,
                    });
                  }}
                  aria-label={`${isFav ? 'Unfollow' : 'Follow'} ${team.name}`}
                  className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-lg text-stone-400 hover:text-amber-500 shrink-0"
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      isFav ? 'fill-amber-400 text-amber-400' : ''
                    }`}
                  />
                </button>
                {safeLogo ? (
                  <img
                    src={safeLogo}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 object-contain shrink-0"
                  />
                ) : null}
                <span className="text-sm font-semibold text-stone-950 dark:text-white truncate">
                  {team.name}
                </span>
              </div>

              <span className="font-mono text-lg font-bold tabular-nums text-stone-950 dark:text-white shrink-0">
                {team.score ?? '—'}
              </span>
            </div>
          );
        })}
      </div>

      {goalSummary ? (
        <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400 pt-2 border-t border-stone-100 dark:border-white/5 truncate">
          {goalSummary}
        </p>
      ) : (
        <p className="text-[11px] font-mono text-stone-400 dark:text-stone-500 pt-2 border-t border-stone-100 dark:border-white/5">
          Tap for stats, timeline &amp; team profiles →
        </p>
      )}
    </div>
  );
}
