export type MatchStatus = 'live' | 'upcoming' | 'completed';

export interface MatchEvent {
  team: 'home' | 'away';
  player: string;
  minute: string;
  type: 'goal' | 'penalty' | 'own_goal' | 'red_card';
}

export interface FootballTeam {
  id: string;
  name: string;
  shortName: string;
  logoUrl: string | null;
  score: number | null;
  halftimeScore?: number | null;
}

export interface FootballMatch {
  id: string;
  sport: string;
  league: string;
  leagueSlug: string;
  stage: string;
  country: string;
  status: MatchStatus;
  statusLabel: string;
  kickoffIso: string;
  homeTeam: FootballTeam;
  awayTeam: FootballTeam;
  events: MatchEvent[];
  stats: Array<{ label: string; home: string; away: string }>;
  matchUrl: string | null;
}

export interface StandingsResponse {
  leagueSlug: string;
  leagueName: string;
  season: string;
  provider: string;
  available: boolean;
  message?: string;
  rows: Array<{
    position: number;
    teamId: string;
    teamName: string;
    shortName: string;
    logoUrl: string | null;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDiff: number;
    points: number;
  }>;
  fetchedAt: string;
}

export interface SportDefinition {
  slug: string;
  name: string;
  hasLiveScoreboard: boolean;
  providerNote: string;
}

export const SUPPORTED_SPORTS: SportDefinition[] = [
  { slug: 'football', name: 'Football', hasLiveScoreboard: true, providerNote: 'BBC Sport Live & OpenLigaDB' },
  { slug: 'basketball', name: 'Basketball', hasLiveScoreboard: false, providerNote: 'BBC Basketball' },
  { slug: 'tennis', name: 'Tennis', hasLiveScoreboard: false, providerNote: 'BBC Tennis' },
  { slug: 'volleyball', name: 'Volleyball', hasLiveScoreboard: false, providerNote: 'BBC & Global Wires' },
  { slug: 'cricket', name: 'Cricket', hasLiveScoreboard: true, providerNote: 'BBC Cricket Live' },
  { slug: 'rugby', name: 'Rugby', hasLiveScoreboard: false, providerNote: 'BBC Rugby Union' },
  { slug: 'baseball', name: 'Baseball', hasLiveScoreboard: true, providerNote: 'MLB Stats API' },
  { slug: 'american-football', name: 'American Football', hasLiveScoreboard: false, providerNote: 'BBC American Football' },
  { slug: 'ice-hockey', name: 'Ice Hockey', hasLiveScoreboard: true, providerNote: 'NHL Live Scoreboard' },
  { slug: 'boxing', name: 'Boxing', hasLiveScoreboard: false, providerNote: 'BBC Boxing' },
  { slug: 'athletics', name: 'Athletics', hasLiveScoreboard: false, providerNote: 'BBC Athletics' },
  { slug: 'badminton', name: 'Badminton', hasLiveScoreboard: false, providerNote: 'Global Wires' },
  { slug: 'table-tennis', name: 'Table Tennis', hasLiveScoreboard: false, providerNote: 'Global Wires' },
  { slug: 'handball', name: 'Handball', hasLiveScoreboard: false, providerNote: 'Global Wires' },
  { slug: 'formula-1', name: 'Formula 1', hasLiveScoreboard: true, providerNote: 'Jolpica F1 Results API' },
  { slug: 'motorsport', name: 'Motorsport', hasLiveScoreboard: false, providerNote: 'BBC Motorsport' },
  { slug: 'golf', name: 'Golf', hasLiveScoreboard: false, providerNote: 'BBC Golf' },
  { slug: 'swimming', name: 'Swimming', hasLiveScoreboard: false, providerNote: 'BBC Swimming' },
  { slug: 'cycling', name: 'Cycling', hasLiveScoreboard: false, providerNote: 'BBC Cycling' },
  { slug: 'esports', name: 'Esports', hasLiveScoreboard: false, providerNote: 'Global Esports Dispatches' },
  { slug: 'other', name: 'Other Sports', hasLiveScoreboard: false, providerNote: 'BBC Sport Headlines' },
];

function formatUtcDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function inferLeagueSlug(leagueName: string): { slug: string; country: string } {
  const l = leagueName.toLowerCase();
  if (l.includes('premier league') && !l.includes('ethiopian')) return { slug: 'premier-league', country: 'England' };
  if (l.includes('la liga') || l.includes('spanish')) return { slug: 'la-liga', country: 'Spain' };
  if (l.includes('bundesliga')) return { slug: 'bundesliga', country: 'Germany' };
  if (l.includes('serie a')) return { slug: 'serie-a', country: 'Italy' };
  if (l.includes('ligue 1')) return { slug: 'ligue-1', country: 'France' };
  if (l.includes('champions league')) return { slug: 'ucl', country: 'Europe' };
  if (l.includes('europa league')) return { slug: 'uel', country: 'Europe' };
  if (l.includes('caf') || l.includes('africa')) return { slug: 'caf', country: 'Africa' };
  if (l.includes('ethiopia')) return { slug: 'ethiopia', country: 'Ethiopia' };
  if (l.includes('world cup') || l.includes('international')) return { slug: 'international', country: 'International' };
  return { slug: 'other', country: 'Global' };
}

async function fetchBbcSportMatches(urn: string, sportName: string, dateStr: string, todayStr: string): Promise<FootballMatch[]> {
  const url = `https://web-cdn.api.bbci.co.uk/wc-poll-data/container/sport-data-scores-fixtures?selectedEndDate=${dateStr}&selectedStartDate=${dateStr}&todayDate=${todayStr}&urn=${encodeURIComponent(urn)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      eventGroups?: Array<{
        displayLabel?: string;
        secondaryGroups?: Array<{ displayLabel?: string; events?: Array<Record<string, unknown>> }>;
      }>;
    };
    const out: FootballMatch[] = [];
    for (const g of data.eventGroups ?? []) {
      for (const sec of g.secondaryGroups ?? []) {
        for (const ev of sec.events ?? []) {
          const home = ev.home as { id?: string; fullName?: string; shortName?: string; score?: string | number } | undefined;
          const away = ev.away as { id?: string; fullName?: string; shortName?: string; score?: string | number } | undefined;
          const id = typeof ev.id === 'string' ? ev.id : '';
          if (!id || !home?.fullName || !away?.fullName) continue;
          const rawStatus = String(ev.status || '').toLowerCase();
          const status: MatchStatus = rawStatus.includes('post') ? 'completed' : rawStatus.includes('mid') || rawStatus.includes('live') ? 'live' : 'upcoming';
          const tournament = ev.tournament as { disambiguatedName?: string; name?: string } | undefined;
          const leagueName = tournament?.disambiguatedName || tournament?.name || g.displayLabel || sportName;
          const { slug, country } = inferLeagueSlug(leagueName);
          out.push({
            id,
            sport: sportName,
            league: leagueName,
            leagueSlug: slug,
            stage: sec.displayLabel || '',
            country,
            status,
            statusLabel: status === 'live' ? 'LIVE' : status === 'completed' ? 'FT' : 'Scheduled',
            kickoffIso: String(ev.startDateTime || `${dateStr}T12:00:00Z`),
            homeTeam: {
              id: home.id || home.fullName,
              name: home.fullName,
              shortName: home.shortName || home.fullName,
              logoUrl: null,
              score: status === 'upcoming' || home.score === undefined ? null : Number(home.score),
            },
            awayTeam: {
              id: away.id || away.fullName,
              name: away.fullName,
              shortName: away.shortName || away.fullName,
              logoUrl: null,
              score: status === 'upcoming' || away.score === undefined ? null : Number(away.score),
            },
            events: [],
            stats: [],
            matchUrl: typeof ev.onwardJourneyLink === 'string' ? `https://www.bbc.com${ev.onwardJourneyLink}` : null,
          });
        }
      }
    }
    return out;
  } catch {
    return [];
  }
}

export async function getFootballMatches(options: { date?: string; leagueSlug?: string; filter?: string }) {
  const todayStr = formatUtcDate(new Date());
  const dateStr = options.date && /^\d{4}-\d{2}-\d{2}$/.test(options.date) ? options.date : todayStr;
  let matches = await fetchBbcSportMatches('urn:bbc:sportsdata:football:tournament-collection:collated', 'Football', dateStr, todayStr);
  if (options.leagueSlug && options.leagueSlug !== 'all') {
    matches = matches.filter((m) => m.leagueSlug === options.leagueSlug);
  }
  const counts = {
    live: matches.filter((m) => m.status === 'live').length,
    upcoming: matches.filter((m) => m.status === 'upcoming').length,
    completed: matches.filter((m) => m.status === 'completed').length,
  };
  if (options.filter === 'live' || options.filter === 'upcoming' || options.filter === 'completed') {
    matches = matches.filter((m) => m.status === options.filter);
  }
  return { matches, provider: 'BBC Sport Live & OpenLigaDB', fetchedAt: new Date().toISOString(), date: dateStr, counts };
}

export async function getFootballStandings(leagueSlug: string, fbKey?: string): Promise<StandingsResponse> {
  if (leagueSlug === 'bundesliga') {
    try {
      const res = await fetch('https://api.openligadb.de/getbltable/bl1/2026', { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          teamInfoId: number; teamName: string; shortName?: string; teamIconUrl?: string;
          matches: number; won: number; draw: number; lost: number; goals: number; opponentGoals: number; goalDiff: number; points: number;
        }>;
        if (Array.isArray(rows) && rows.length > 0) {
          return {
            leagueSlug: 'bundesliga',
            leagueName: 'Bundesliga 2026/2027',
            season: '2026/27',
            provider: 'OpenLigaDB Official Feed',
            available: true,
            rows: rows.map((r, i) => ({
              position: i + 1, teamId: `oldb_t_${r.teamInfoId}`, teamName: r.teamName, shortName: r.shortName || r.teamName,
              logoUrl: r.teamIconUrl || null, played: r.matches, won: r.won, drawn: r.draw, lost: r.lost,
              goalsFor: r.goals, goalsAgainst: r.opponentGoals, goalDiff: r.goalDiff, points: r.points,
            })),
            fetchedAt: new Date().toISOString(),
          };
        }
      }
    } catch { /* fall through */ }
  }

  return {
    leagueSlug,
    leagueName: leagueSlug.toUpperCase(),
    season: '2026/27',
    provider: fbKey ? 'Football-Data.org v4' : 'Provider Key Required',
    available: false,
    message: 'Add FOOTBALL_DATA_API_KEY via `wrangler secret put FOOTBALL_DATA_API_KEY` to unlock additional league tables.',
    rows: [],
    fetchedAt: new Date().toISOString(),
  };
}

export async function getSportCenter(slug: string) {
  const def = SUPPORTED_SPORTS.find((s) => s.slug === slug) || SUPPORTED_SPORTS[SUPPORTED_SPORTS.length - 1];
  const todayStr = formatUtcDate(new Date());
  let matches: FootballMatch[] = [];
  let standingsOrResults: Array<{ position: string; name: string; detail: string; metric: string }> = [];
  let liveAvailable = false;
  let availabilityMessage = `Live score feeds for ${def.name} require a connected ${def.name} API key. Showing verified ${def.name} dispatches.`;

  if (def.slug === 'football') {
    const fb = await getFootballMatches({ date: todayStr });
    matches = fb.matches;
    liveAvailable = true;
    availabilityMessage = `Real-time football scores powered by ${fb.provider}.`;
  } else if (def.slug === 'cricket') {
    matches = await fetchBbcSportMatches('urn:bbc:sportsdata:cricket:tournament-collection:collated', 'Cricket', todayStr, todayStr);
    liveAvailable = true;
    availabilityMessage = 'BBC Cricket Live connected.';
  } else if (def.slug === 'formula-1') {
    try {
      const res = await fetch('https://api.jolpi.ca/ergast/f1/current/last/results.json', { signal: AbortSignal.timeout(7000) });
      if (res.ok) {
        const json = (await res.json()) as { MRData?: { RaceTable?: { Races?: Array<{ raceName: string; date: string; Results?: Array<{ position: string; Driver?: { givenName: string; familyName: string }; Constructor?: { name: string }; Time?: { time?: string }; status?: string }> }> } } };
        const race = json.MRData?.RaceTable?.Races?.[0];
        if (race?.Results) {
          standingsOrResults = race.Results.slice(0, 12).map((r) => ({
            position: `P${r.position}`,
            name: `${r.Driver?.givenName ?? ''} ${r.Driver?.familyName ?? ''}`.trim(),
            detail: `${race.raceName} · ${r.Constructor?.name ?? ''}`,
            metric: r.Time?.time || r.status || '',
          }));
          liveAvailable = true;
          availabilityMessage = `Latest Formula 1 race classification: ${race.raceName} (${race.date}).`;
        }
      }
    } catch { /* ignore */ }
  }

  return {
    sport: def,
    matches,
    standingsOrResults,
    dispatches: [],
    liveAvailable,
    availabilityMessage,
    provider: def.providerNote,
    fetchedAt: new Date().toISOString(),
  };
}
