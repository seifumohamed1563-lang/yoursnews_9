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

export interface StandingRow {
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
}

export interface StandingsResponse {
  leagueSlug: string;
  leagueName: string;
  season: string;
  provider: string;
  available: boolean;
  message?: string;
  rows: StandingRow[];
  fetchedAt: string;
}

export interface SportFeedItem {
  id: string;
  sport: string;
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
  sourceName: string;
}

export interface SportDefinition {
  slug: string;
  name: string;
  hasLiveScoreboard: boolean;
  providerNote: string;
}

export interface SportCenterResponse {
  sport: SportDefinition;
  matches: FootballMatch[];
  standingsOrResults: Array<{
    position: string;
    name: string;
    detail: string;
    metric: string;
  }>;
  dispatches: SportFeedItem[];
  liveAvailable: boolean;
  availabilityMessage: string;
  provider: string;
  fetchedAt: string;
}

export const SUPPORTED_SPORTS: SportDefinition[] = [
  { slug: 'football', name: 'Football', hasLiveScoreboard: true, providerNote: 'BBC Sport Live & OpenLigaDB' },
  { slug: 'basketball', name: 'Basketball', hasLiveScoreboard: false, providerNote: 'BBC Basketball + API-Sports (key optional)' },
  { slug: 'tennis', name: 'Tennis', hasLiveScoreboard: false, providerNote: 'BBC Tennis + RapidAPI/Sportradar (key optional)' },
  { slug: 'cricket', name: 'Cricket', hasLiveScoreboard: true, providerNote: 'BBC Cricket Live & Dispatches' },
  { slug: 'formula-1', name: 'Formula 1', hasLiveScoreboard: true, providerNote: 'Jolpica F1 Results API & BBC F1' },
  { slug: 'baseball', name: 'Baseball', hasLiveScoreboard: true, providerNote: 'MLB Stats API & BBC Baseball' },
  { slug: 'ice-hockey', name: 'Ice Hockey', hasLiveScoreboard: true, providerNote: 'NHL Live Scoreboard & BBC Ice Hockey' },
  { slug: 'rugby', name: 'Rugby', hasLiveScoreboard: false, providerNote: 'BBC Rugby Union' },
  { slug: 'american-football', name: 'American Football', hasLiveScoreboard: false, providerNote: 'BBC American Football' },
  { slug: 'boxing', name: 'Boxing', hasLiveScoreboard: false, providerNote: 'BBC Boxing' },
  { slug: 'athletics', name: 'Athletics', hasLiveScoreboard: false, providerNote: 'BBC Athletics' },
  { slug: 'golf', name: 'Golf', hasLiveScoreboard: false, providerNote: 'BBC Golf' },
  { slug: 'cycling', name: 'Cycling', hasLiveScoreboard: false, providerNote: 'BBC Cycling' },
  { slug: 'swimming', name: 'Swimming', hasLiveScoreboard: false, providerNote: 'BBC Swimming' },
  { slug: 'volleyball', name: 'Volleyball', hasLiveScoreboard: false, providerNote: 'BBC & Global Sport Wires' },
  { slug: 'badminton', name: 'Badminton', hasLiveScoreboard: false, providerNote: 'BBC & Global Sport Wires' },
  { slug: 'table-tennis', name: 'Table Tennis', hasLiveScoreboard: false, providerNote: 'BBC & Global Sport Wires' },
  { slug: 'handball', name: 'Handball', hasLiveScoreboard: false, providerNote: 'BBC & Global Sport Wires' },
  { slug: 'motorsport', name: 'Motorsport', hasLiveScoreboard: false, providerNote: 'BBC Motorsport & F1 Feed' },
  { slug: 'esports', name: 'Esports', hasLiveScoreboard: false, providerNote: 'Global Esports Dispatches' },
  { slug: 'other', name: 'Other Sports', hasLiveScoreboard: false, providerNote: 'BBC Sport All Headlines' },
];

const SPORT_RSS_MAP: Record<string, string> = {
  football: 'https://feeds.bbci.co.uk/sport/football/rss.xml',
  basketball: 'https://feeds.bbci.co.uk/sport/basketball/rss.xml',
  tennis: 'https://feeds.bbci.co.uk/sport/tennis/rss.xml',
  cricket: 'https://feeds.bbci.co.uk/sport/cricket/rss.xml',
  rugby: 'https://feeds.bbci.co.uk/sport/rugby-union/rss.xml',
  'formula-1': 'https://feeds.bbci.co.uk/sport/formula1/rss.xml',
  motorsport: 'https://feeds.bbci.co.uk/sport/formula1/rss.xml',
  golf: 'https://feeds.bbci.co.uk/sport/golf/rss.xml',
  boxing: 'https://feeds.bbci.co.uk/sport/boxing/rss.xml',
  athletics: 'https://feeds.bbci.co.uk/sport/athletics/rss.xml',
  cycling: 'https://feeds.bbci.co.uk/sport/cycling/rss.xml',
  swimming: 'https://feeds.bbci.co.uk/sport/swimming/rss.xml',
  'american-football': 'https://feeds.bbci.co.uk/sport/american-football/rss.xml',
  'ice-hockey': 'https://feeds.bbci.co.uk/sport/ice-hockey/rss.xml',
  baseball: 'https://feeds.bbci.co.uk/sport/baseball/rss.xml',
  volleyball: 'https://feeds.bbci.co.uk/sport/rss.xml',
  badminton: 'https://feeds.bbci.co.uk/sport/rss.xml',
  'table-tennis': 'https://feeds.bbci.co.uk/sport/rss.xml',
  handball: 'https://feeds.bbci.co.uk/sport/rss.xml',
  esports: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
  other: 'https://feeds.bbci.co.uk/sport/rss.xml',
};

const footballCache = new Map<string, { expiresAt: number; data: { matches: FootballMatch[]; provider: string; date: string } }>();
const standingsCache = new Map<string, { expiresAt: number; data: StandingsResponse }>();
const sportCache = new Map<string, { expiresAt: number; data: SportCenterResponse }>();

function formatUtcDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDaysUtc(isoDate: string, delta: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return formatUtcDate(d);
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
  if (l.includes('world cup') || l.includes('international') || l.includes('nations league') || l.includes('friendly')) return { slug: 'international', country: 'International' };
  return { slug: 'other', country: 'Global' };
}

interface BbcActionItem {
  playerName?: string;
  actionType?: string;
  actions?: Array<{
    type?: string;
    timeLabel?: { value?: string };
  }>;
}

interface BbcTeam {
  id?: string;
  fullName?: string;
  shortName?: string;
  score?: string | number;
  scoreUnconfirmed?: string | number;
  runningScores?: { halftime?: string | number; fulltime?: string | number };
  actions?: BbcActionItem[];
}

interface BbcEvent {
  id?: string;
  status?: string;
  startDateTime?: string;
  eventGroupingLabel?: string;
  home?: BbcTeam;
  away?: BbcTeam;
  periodLabel?: { value?: string };
  statusComment?: { value?: string };
  tournament?: { disambiguatedName?: string; name?: string };
  stage?: { name?: string };
  onwardJourneyLink?: string;
  time?: { displayTimeUK?: string };
}

function parseBbcActions(actions: BbcActionItem[] | undefined, side: 'home' | 'away'): MatchEvent[] {
  if (!Array.isArray(actions)) return [];
  const out: MatchEvent[] = [];
  for (const grp of actions) {
    const player = (grp.playerName || '').trim();
    if (!player) continue;
    for (const act of grp.actions ?? []) {
      const minute = (act.timeLabel?.value || '').trim() || '•';
      const rawType = (act.type || grp.actionType || '').toLowerCase();
      let type: MatchEvent['type'] = 'goal';
      if (rawType.includes('red')) type = 'red_card';
      else if (rawType.includes('own')) type = 'own_goal';
      else if (rawType.includes('pen')) type = 'penalty';
      out.push({ team: side, player, minute, type });
    }
  }
  return out;
}

async function fetchBbcSportMatches(urn: string, sportName: string, dateStr: string, todayStr: string): Promise<FootballMatch[]> {
  const url = `https://web-cdn.api.bbci.co.uk/wc-poll-data/container/sport-data-scores-fixtures?selectedEndDate=${dateStr}&selectedStartDate=${dateStr}&todayDate=${todayStr}&urn=${encodeURIComponent(urn)}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; YOURSNWEWS/1.0)', Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      eventGroups?: Array<{
        displayLabel?: string;
        secondaryGroups?: Array<{ displayLabel?: string; events?: BbcEvent[] }>;
      }>;
    };

    const out: FootballMatch[] = [];
    for (const group of data.eventGroups ?? []) {
      const groupTitle = group.displayLabel || sportName;
      for (const sec of group.secondaryGroups ?? []) {
        const secStage = sec.displayLabel || '';
        for (const ev of sec.events ?? []) {
          if (!ev.id || !ev.home?.fullName || !ev.away?.fullName) continue;
          const s = (ev.status || '').toLowerCase();
          let status: MatchStatus = 'upcoming';
          if (s.includes('post')) status = 'completed';
          else if (s.includes('mid') || s.includes('live') || s.includes('inplay')) status = 'live';

          const parseScore = (t?: BbcTeam): number | null => {
            if (status === 'upcoming') return null;
            const val = t?.score ?? t?.scoreUnconfirmed;
            if (val === undefined || val === null || val === '') return null;
            const n = Number(val);
            return Number.isFinite(n) ? n : null;
          };

          const leagueName = ev.tournament?.disambiguatedName || ev.tournament?.name || groupTitle;
          const { slug, country } = inferLeagueSlug(leagueName);
          const htHome = ev.home.runningScores?.halftime !== undefined ? Number(ev.home.runningScores.halftime) : null;
          const htAway = ev.away.runningScores?.halftime !== undefined ? Number(ev.away.runningScores.halftime) : null;

          const events = [
            ...parseBbcActions(ev.home.actions, 'home'),
            ...parseBbcActions(ev.away.actions, 'away'),
          ].sort((a, b) => parseInt(a.minute, 10) - parseInt(b.minute, 10));

          const stats: Array<{ label: string; home: string; away: string }> = [];
          if (htHome !== null && htAway !== null && Number.isFinite(htHome) && Number.isFinite(htAway)) {
            stats.push({ label: 'Halftime Score', home: String(htHome), away: String(htAway) });
          }
          const homeGoalsCount = events.filter((e) => e.team === 'home' && e.type !== 'red_card').length;
          const awayGoalsCount = events.filter((e) => e.team === 'away' && e.type !== 'red_card').length;
          if (events.length > 0) {
            stats.push({ label: 'Recorded Goal Events', home: String(homeGoalsCount), away: String(awayGoalsCount) });
          }

          out.push({
            id: ev.id,
            sport: sportName,
            league: leagueName,
            leagueSlug: slug,
            stage: ev.stage?.name || secStage,
            country: ev.eventGroupingLabel?.split(' - ')[0] || country,
            status,
            statusLabel:
              ev.periodLabel?.value ||
              ev.statusComment?.value ||
              (status === 'upcoming' ? (ev.time?.displayTimeUK ? `${ev.time.displayTimeUK} UTC` : 'Scheduled') : status === 'completed' ? 'FT' : 'LIVE'),
            kickoffIso: ev.startDateTime || `${dateStr}T12:00:00Z`,
            homeTeam: {
              id: ev.home.id || ev.home.fullName.toLowerCase().replace(/\s+/g, '-'),
              name: ev.home.fullName,
              shortName: ev.home.shortName || ev.home.fullName,
              logoUrl: null,
              score: parseScore(ev.home),
              halftimeScore: Number.isFinite(htHome) ? htHome : null,
            },
            awayTeam: {
              id: ev.away.id || ev.away.fullName.toLowerCase().replace(/\s+/g, '-'),
              name: ev.away.fullName,
              shortName: ev.away.shortName || ev.away.fullName,
              logoUrl: null,
              score: parseScore(ev.away),
              halftimeScore: Number.isFinite(htAway) ? htAway : null,
            },
            events,
            stats,
            matchUrl: ev.onwardJourneyLink ? `https://www.bbc.com${ev.onwardJourneyLink}` : null,
          });
        }
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchOpenLigaDbMatches(): Promise<FootballMatch[]> {
  try {
    const res = await fetch('https://api.openligadb.de/getmatchdata/bl1', { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{
      matchID: number;
      leagueName?: string;
      matchDateTimeUTC?: string;
      matchIsFinished?: boolean;
      group?: { groupName?: string };
      team1?: { teamId?: number; teamName?: string; shortName?: string; teamIconUrl?: string };
      team2?: { teamId?: number; teamName?: string; shortName?: string; teamIconUrl?: string };
      matchResults?: Array<{ resultTypeID?: number; pointsTeam1?: number; pointsTeam2?: number }>;
      goals?: Array<{ scoreTeam1?: number; scoreTeam2?: number; matchMinute?: number; goalGetterName?: string; isPenalty?: boolean; isOwnGoal?: boolean }>;
    }>;
    if (!Array.isArray(data)) return [];
    const nowMs = Date.now();
    return data.slice(0, 12).map((m) => {
      const kickoff = m.matchDateTimeUTC || new Date().toISOString();
      const kickoffMs = new Date(kickoff).getTime();
      const finished = Boolean(m.matchIsFinished);
      const isLive = !finished && kickoffMs <= nowMs && nowMs - kickoffMs < 2.5 * 3_600_000;
      const status: MatchStatus = finished ? 'completed' : isLive ? 'live' : 'upcoming';
      const finalRes = m.matchResults?.find((r) => r.resultTypeID === 2) || m.matchResults?.[m.matchResults.length - 1];
      const htRes = m.matchResults?.find((r) => r.resultTypeID === 1);

      const events: MatchEvent[] = [];
      let p1 = 0;
      let p2 = 0;
      for (const g of m.goals ?? []) {
        const s1 = g.scoreTeam1 ?? p1;
        const s2 = g.scoreTeam2 ?? p2;
        const team: 'home' | 'away' = s1 > p1 ? 'home' : 'away';
        p1 = s1;
        p2 = s2;
        events.push({
          team,
          player: g.goalGetterName || 'Goal',
          minute: g.matchMinute ? `${g.matchMinute}'` : '•',
          type: g.isOwnGoal ? 'own_goal' : g.isPenalty ? 'penalty' : 'goal',
        });
      }

      const stats: Array<{ label: string; home: string; away: string }> = [];
      if (htRes && htRes.pointsTeam1 !== undefined && htRes.pointsTeam2 !== undefined) {
        stats.push({ label: 'Halftime Score', home: String(htRes.pointsTeam1), away: String(htRes.pointsTeam2) });
      }

      return {
        id: `oldb_${m.matchID}`,
        sport: 'Football',
        league: m.leagueName || 'Bundesliga',
        leagueSlug: 'bundesliga',
        stage: m.group?.groupName || '',
        country: 'Germany',
        status,
        statusLabel: finished ? 'FT' : isLive ? `${Math.max(1, Math.min(90, Math.round((nowMs - kickoffMs) / 60_000)))}'` : `${kickoff.slice(11, 16)} UTC`,
        kickoffIso: kickoff,
        homeTeam: {
          id: `oldb_t_${m.team1?.teamId ?? 'h'}`,
          name: m.team1?.teamName || 'Home',
          shortName: m.team1?.shortName || m.team1?.teamName || 'Home',
          logoUrl: m.team1?.teamIconUrl || null,
          score: status === 'upcoming' ? null : finalRes?.pointsTeam1 ?? p1,
        },
        awayTeam: {
          id: `oldb_t_${m.team2?.teamId ?? 'a'}`,
          name: m.team2?.teamName || 'Away',
          shortName: m.team2?.shortName || m.team2?.teamName || 'Away',
          logoUrl: m.team2?.teamIconUrl || null,
          score: status === 'upcoming' ? null : finalRes?.pointsTeam2 ?? p2,
        },
        events,
        stats,
        matchUrl: 'https://www.bundesliga.com/',
      };
    });
  } catch {
    return [];
  }
}

export async function getFootballMatches(options: {
  date?: string;
  leagueSlug?: string;
  filter?: string;
  force?: boolean;
}): Promise<{
  matches: FootballMatch[];
  provider: string;
  fetchedAt: string;
  date: string;
  counts: { live: number; upcoming: number; completed: number };
}> {
  const todayStr = formatUtcDate(new Date());
  const dateStr = options.date && /^\d{4}-\d{2}-\d{2}$/.test(options.date) ? options.date : todayStr;

  const cached = footballCache.get(dateStr);
  let matches: FootballMatch[];
  let provider: string;

  if (!options.force && cached && cached.expiresAt > Date.now()) {
    matches = cached.data.matches;
    provider = cached.data.provider;
  } else {
    provider = 'BBC Sport Live & OpenLigaDB';
    const [todayM, yestM, tomM, bl1M] = await Promise.all([
      fetchBbcSportMatches('urn:bbc:sportsdata:football:tournament-collection:collated', 'Football', dateStr, todayStr),
      fetchBbcSportMatches('urn:bbc:sportsdata:football:tournament-collection:collated', 'Football', addDaysUtc(dateStr, -1), todayStr),
      fetchBbcSportMatches('urn:bbc:sportsdata:football:tournament-collection:collated', 'Football', addDaysUtc(dateStr, 1), todayStr),
      fetchOpenLigaDbMatches(),
    ]);

    const dedup = new Map<string, FootballMatch>();
    for (const m of [...todayM, ...yestM, ...tomM, ...bl1M]) {
      if (!dedup.has(m.id)) dedup.set(m.id, m);
    }
    matches = Array.from(dedup.values());

    const prio: Record<MatchStatus, number> = { live: 0, upcoming: 1, completed: 2 };
    matches.sort((a, b) => {
      if (prio[a.status] !== prio[b.status]) return prio[a.status] - prio[b.status];
      return a.status === 'completed'
        ? new Date(b.kickoffIso).getTime() - new Date(a.kickoffIso).getTime()
        : new Date(a.kickoffIso).getTime() - new Date(b.kickoffIso).getTime();
    });

    footballCache.set(dateStr, { expiresAt: Date.now() + 25_000, data: { matches, provider, date: dateStr } });
  }

  let scoped = matches;
  if (options.leagueSlug && options.leagueSlug !== 'all') {
    scoped = scoped.filter((m) => m.leagueSlug === options.leagueSlug);
  }

  const counts = {
    live: scoped.filter((m) => m.status === 'live').length,
    upcoming: scoped.filter((m) => m.status === 'upcoming').length,
    completed: scoped.filter((m) => m.status === 'completed').length,
  };

  if (options.filter === 'live' || options.filter === 'upcoming' || options.filter === 'completed') {
    scoped = scoped.filter((m) => m.status === options.filter);
  }

  return {
    matches: scoped,
    provider,
    fetchedAt: new Date().toISOString(),
    date: dateStr,
    counts,
  };
}

export async function getFootballStandings(leagueSlug: string): Promise<StandingsResponse> {
  const cached = standingsCache.get(leagueSlug);
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  const footballDataMap: Record<string, { code: string; name: string }> = {
    'premier-league': { code: 'PL', name: 'Premier League' },
    'la-liga': { code: 'PD', name: 'La Liga' },
    bundesliga: { code: 'BL1', name: 'Bundesliga' },
    'serie-a': { code: 'SA', name: 'Serie A' },
    'ligue-1': { code: 'FL1', name: 'Ligue 1' },
    ucl: { code: 'CL', name: 'UEFA Champions League' },
  };

  const fbKey = process.env.FOOTBALL_DATA_API_KEY?.trim();
  const fdEntry = footballDataMap[leagueSlug];

  if (fbKey && fdEntry) {
    try {
      const res = await fetch(`https://api.football-data.org/v4/competitions/${fdEntry.code}/standings`, {
        headers: { 'X-Auth-Token': fbKey },
        signal: AbortSignal.timeout(7000),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          season?: { startDate?: string };
          standings?: Array<{
            table?: Array<{
              position: number;
              team: { id: number; name: string; shortName?: string; crest?: string };
              playedGames: number;
              won: number;
              draw: number;
              lost: number;
              goalsFor: number;
              goalsAgainst: number;
              goalDifference: number;
              points: number;
            }>;
          }>;
        };
        const table = json.standings?.[0]?.table ?? [];
        if (table.length > 0) {
          const out: StandingsResponse = {
            leagueSlug,
            leagueName: fdEntry.name,
            season: json.season?.startDate?.slice(0, 4) || '2026',
            provider: 'Football-Data.org v4',
            available: true,
            rows: table.map((r) => ({
              position: r.position,
              teamId: String(r.team.id),
              teamName: r.team.name,
              shortName: r.team.shortName || r.team.name,
              logoUrl: r.team.crest || null,
              played: r.playedGames,
              won: r.won,
              drawn: r.draw,
              lost: r.lost,
              goalsFor: r.goalsFor,
              goalsAgainst: r.goalsAgainst,
              goalDiff: r.goalDifference,
              points: r.points,
            })),
            fetchedAt: new Date().toISOString(),
          };
          standingsCache.set(leagueSlug, { expiresAt: Date.now() + 300_000, data: out });
          return out;
        }
      }
    } catch {
      // Fall through to free provider
    }
  }

  // Zero-key OpenLigaDB Bundesliga & 2. Bundesliga live standings
  if (leagueSlug === 'bundesliga') {
    try {
      const res = await fetch('https://api.openligadb.de/getbltable/bl1/2026', { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          teamInfoId: number;
          teamName: string;
          shortName?: string;
          teamIconUrl?: string;
          matches: number;
          won: number;
          draw: number;
          lost: number;
          goals: number;
          opponentGoals: number;
          goalDiff: number;
          points: number;
        }>;
        if (Array.isArray(rows) && rows.length > 0) {
          const out: StandingsResponse = {
            leagueSlug: 'bundesliga',
            leagueName: 'Bundesliga 2026/2027',
            season: '2026/27',
            provider: 'OpenLigaDB Official Feed',
            available: true,
            rows: rows.map((r, i) => ({
              position: i + 1,
              teamId: `oldb_t_${r.teamInfoId}`,
              teamName: r.teamName,
              shortName: r.shortName || r.teamName,
              logoUrl: r.teamIconUrl || null,
              played: r.matches,
              won: r.won,
              drawn: r.draw,
              lost: r.lost,
              goalsFor: r.goals,
              goalsAgainst: r.opponentGoals,
              goalDiff: r.goalDiff,
              points: r.points,
            })),
            fetchedAt: new Date().toISOString(),
          };
          standingsCache.set(leagueSlug, { expiresAt: Date.now() + 300_000, data: out });
          return out;
        }
      }
    } catch {
      // fall through
    }
  }

  return {
    leagueSlug,
    leagueName: fdEntry?.name || leagueSlug.toUpperCase(),
    season: '2026/27',
    provider: 'Provider Key Required for This Table',
    available: false,
    message:
      'Live Bundesliga standings work out-of-the-box via OpenLigaDB. Add FOOTBALL_DATA_API_KEY or API_FOOTBALL_KEY in server Secrets to unlock live tables for Premier League, La Liga, Serie A, Ligue 1, and Champions League.',
    rows: [],
    fetchedAt: new Date().toISOString(),
  };
}

function decodeSportEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchSportRssDispatches(sportSlug: string, sportName: string): Promise<SportFeedItem[]> {
  const url = SPORT_RSS_MAP[sportSlug] || SPORT_RSS_MAP.other;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; YOURSNWEWS/1.0)' },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
    return items.slice(0, 12).map((blk, idx) => {
      const title = decodeSportEntities(blk.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
      const desc = decodeSportEntities(blk.match(/<description[^>]*>([\s\S]*?)<\/description>/i)?.[1] || '');
      const rawLink = (blk.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] || '').trim();
      let safeLink = 'https://www.bbc.com/sport';
      try {
        const parsed = new URL(rawLink);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          safeLink = parsed.href;
        }
      } catch {
        // fallback
      }
      const pubDate = (blk.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i)?.[1] || '').trim();
      const iso = pubDate && !Number.isNaN(new Date(pubDate).getTime()) ? new Date(pubDate).toISOString() : new Date().toISOString();
      return {
        id: `sp_${sportSlug}_${idx}_${safeLink.slice(-8)}`,
        sport: sportName,
        title: title || `${sportName} Update`,
        summary: desc || title,
        url: safeLink,
        publishedAt: iso,
        sourceName: 'BBC Sport',
      };
    });
  } catch {
    return [];
  }
}

export async function getSportCenter(sportSlug: string): Promise<SportCenterResponse> {
  const def = SUPPORTED_SPORTS.find((s) => s.slug === sportSlug) || SUPPORTED_SPORTS[SUPPORTED_SPORTS.length - 1];
  const cached = sportCache.get(def.slug);
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  const todayStr = formatUtcDate(new Date());
  const dispatches = await fetchSportRssDispatches(def.slug, def.name);
  let matches: FootballMatch[] = [];
  let standingsOrResults: SportCenterResponse['standingsOrResults'] = [];
  let liveAvailable = false;
  let availabilityMessage = `Live score feeds for ${def.name} require a connected ${def.name} provider API key. Showing verified real-time ${def.name} dispatches below.`;

  if (def.slug === 'football') {
    const fb = await getFootballMatches({ date: todayStr });
    matches = fb.matches;
    liveAvailable = true;
    availabilityMessage = `Real-time football scores and fixtures powered by ${fb.provider}.`;
  } else if (def.slug === 'cricket') {
    matches = await fetchBbcSportMatches('urn:bbc:sportsdata:cricket:tournament-collection:collated', 'Cricket', todayStr, todayStr);
    liveAvailable = true;
    availabilityMessage =
      matches.length > 0
        ? 'Real-time cricket scores and fixtures powered by BBC Sport Cricket.'
        : 'BBC Cricket live scoreboard connected (no matches scheduled at this exact moment).';
  } else if (def.slug === 'baseball') {
    try {
      const res = await fetch(`https://statsapi.mlb.com/api/v1/schedule?sportId=1&date=${todayStr}`, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const json = (await res.json()) as {
          dates?: Array<{
            games?: Array<{
              gamePk: number;
              gameDate: string;
              status?: { abstractGameState?: string; detailedState?: string };
              teams?: {
                away?: { team?: { id: number; name: string }; score?: number };
                home?: { team?: { id: number; name: string }; score?: number };
              };
            }>;
          }>;
        };
        const games = json.dates?.[0]?.games ?? [];
        matches = games.slice(0, 15).map((g) => {
          const st = (g.status?.abstractGameState || '').toLowerCase();
          const status: MatchStatus = st === 'live' ? 'live' : st === 'final' ? 'completed' : 'upcoming';
          return {
            id: `mlb_${g.gamePk}`,
            sport: 'Baseball',
            league: 'MLB',
            leagueSlug: 'mlb',
            stage: g.status?.detailedState || '',
            country: 'USA',
            status,
            statusLabel: g.status?.detailedState || status.toUpperCase(),
            kickoffIso: g.gameDate,
            homeTeam: {
              id: `mlb_t_${g.teams?.home?.team?.id ?? 'h'}`,
              name: g.teams?.home?.team?.name || 'Home',
              shortName: g.teams?.home?.team?.name || 'Home',
              logoUrl: null,
              score: status === 'upcoming' ? null : g.teams?.home?.score ?? 0,
            },
            awayTeam: {
              id: `mlb_t_${g.teams?.away?.team?.id ?? 'a'}`,
              name: g.teams?.away?.team?.name || 'Away',
              shortName: g.teams?.away?.team?.name || 'Away',
              logoUrl: null,
              score: status === 'upcoming' ? null : g.teams?.away?.score ?? 0,
            },
            events: [],
            stats: [],
            matchUrl: 'https://www.mlb.com/scores',
          };
        });
        liveAvailable = true;
        availabilityMessage =
          matches.length > 0
            ? 'Live MLB Baseball scoreboard connected.'
            : 'MLB Stats API connected (no MLB games scheduled on today’s off-season date).';
      }
    } catch {
      // ignore
    }
  } else if (def.slug === 'formula-1') {
    try {
      const res = await fetch('https://api.jolpi.ca/ergast/f1/current/last/results.json', { signal: AbortSignal.timeout(7000) });
      if (res.ok) {
        const json = (await res.json()) as {
          MRData?: {
            RaceTable?: {
              Races?: Array<{
                raceName: string;
                date: string;
                Results?: Array<{
                  position: string;
                  Driver?: { givenName: string; familyName: string };
                  Constructor?: { name: string };
                  Time?: { time?: string };
                  status?: string;
                }>;
              }>;
            };
          };
        };
        const race = json.MRData?.RaceTable?.Races?.[0];
        if (race?.Results) {
          standingsOrResults = race.Results.slice(0, 12).map((r) => ({
            position: `P${r.position}`,
            name: `${r.Driver?.givenName ?? ''} ${r.Driver?.familyName ?? ''}`.trim(),
            detail: `${race.raceName} · ${r.Constructor?.name ?? ''}`,
            metric: r.Time?.time || r.status || '',
          }));
          liveAvailable = true;
          availabilityMessage = `Latest official Formula 1 race classification: ${race.raceName} (${race.date}).`;
        }
      }
    } catch {
      // ignore
    }
  } else if (def.slug === 'ice-hockey') {
    try {
      const res = await fetch('https://api-web.nhle.com/v1/score/now', { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const json = (await res.json()) as {
          games?: Array<{
            id: number;
            startTimeUTC: string;
            gameState?: string;
            homeTeam?: { id: number; name?: { default?: string }; abbrev?: string; score?: number };
            awayTeam?: { id: number; name?: { default?: string }; abbrev?: string; score?: number };
          }>;
        };
        matches = (json.games ?? []).slice(0, 15).map((g) => {
          const st = (g.gameState || '').toUpperCase();
          const status: MatchStatus = st === 'LIVE' || st === 'CRIT' ? 'live' : st === 'OFF' || st === 'FINAL' ? 'completed' : 'upcoming';
          return {
            id: `nhl_${g.id}`,
            sport: 'Ice Hockey',
            league: 'NHL',
            leagueSlug: 'nhl',
            stage: st,
            country: 'North America',
            status,
            statusLabel: status === 'upcoming' ? g.startTimeUTC.slice(11, 16) + ' UTC' : st,
            kickoffIso: g.startTimeUTC,
            homeTeam: {
              id: `nhl_t_${g.homeTeam?.id ?? 'h'}`,
              name: g.homeTeam?.name?.default || g.homeTeam?.abbrev || 'Home',
              shortName: g.homeTeam?.abbrev || 'Home',
              logoUrl: null,
              score: status === 'upcoming' ? null : g.homeTeam?.score ?? 0,
            },
            awayTeam: {
              id: `nhl_t_${g.awayTeam?.id ?? 'a'}`,
              name: g.awayTeam?.name?.default || g.awayTeam?.abbrev || 'Away',
              shortName: g.awayTeam?.abbrev || 'Away',
              logoUrl: null,
              score: status === 'upcoming' ? null : g.awayTeam?.score ?? 0,
            },
            events: [],
            stats: [],
            matchUrl: 'https://www.nhl.com/scores',
          };
        });
        liveAvailable = true;
        availabilityMessage = 'NHL real-time Ice Hockey scoreboard connected.';
      }
    } catch {
      // ignore
    }
  }

  const out: SportCenterResponse = {
    sport: def,
    matches,
    standingsOrResults,
    dispatches,
    liveAvailable,
    availabilityMessage,
    provider: def.providerNote,
    fetchedAt: new Date().toISOString(),
  };

  sportCache.set(def.slug, { expiresAt: Date.now() + 45_000, data: out });
  return out;
}
