export type ThemeMode = 'dark' | 'light';

export type NavPage =
  | 'home'
  | 'world-news'
  | 'live-tv'
  | 'live-sports'
  | 'football'
  | 'other-sports'
  | 'search'
  | 'bookmarks'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'about';

export type NewsRegion =
  | 'all'
  | 'ethiopia'
  | 'east-africa'
  | 'west-africa'
  | 'north-africa'
  | 'southern-africa'
  | 'europe'
  | 'asia'
  | 'middle-east'
  | 'north-america'
  | 'south-america'
  | 'oceania';

export type NewsCategory =
  | 'all'
  | 'breaking'
  | 'world'
  | 'politics'
  | 'business'
  | 'technology'
  | 'science'
  | 'education'
  | 'health'
  | 'economy'
  | 'entertainment'
  | 'environment'
  | 'sports'
  | 'culture';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  url: string;
  imageUrl: string | null;
  sourceName: string;
  category: Exclude<NewsCategory, 'all' | 'breaking'>;
  region: Exclude<NewsRegion, 'all'>;
  country: string;
  language: string;
  publishedAt: string;
  isBreaking: boolean;
  trendingScore: number;
}

export interface NewsResponse {
  items: NewsArticle[];
  breaking: NewsArticle[];
  trending: NewsArticle[];
  provider: string;
  isSampleData: boolean;
  fetchedAt: string;
  category: NewsCategory;
  region: NewsRegion;
  country: string;
  language: string;
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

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

export interface FootballResponse {
  matches: FootballMatch[];
  provider: string;
  fetchedAt: string;
  date: string;
  counts: { live: number; upcoming: number; completed: number };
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

export interface SportDefinition {
  slug: string;
  name: string;
  hasLiveScoreboard: boolean;
  providerNote: string;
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

export type MediaCategory =
  | 'all'
  | 'international'
  | 'african'
  | 'ethiopian'
  | 'sports'
  | 'technology'
  | 'business';

export type StreamFormat = 'hls' | 'dash' | 'youtube' | 'broadcaster';

export type StreamStatus = 'live' | 'upcoming' | 'finished' | 'broadcaster_portal';

export interface LiveMediaChannel {
  id: string;
  name: string;
  country: string;
  language: string;
  category: Exclude<MediaCategory, 'all'>;
  format: StreamFormat;
  status: StreamStatus;
  description: string;
  streamUrl: string | null;
  embedUrl: string | null;
  officialUrl: string;
  youtubeChannelUrl?: string;
  youtubeVideoId?: string | null;
  broadcasterName: string;
  sport?: string;
  isAuthorized: true;
  lastCheckedAt: string;
}

export interface MediaChannelsResponse {
  channels: LiveMediaChannel[];
  youtubeApiConfigured: boolean;
  counts: {
    live: number;
    upcoming: number;
    broadcaster: number;
  };
  fetchedAt: string;
}

export interface YouTubeLiveResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string | null;
  embedUrl: string;
  watchUrl: string;
  publishedAt: string;
  status: 'live' | 'upcoming';
}

export interface SearchResponse {
  query: string;
  news: NewsArticle[];
  matches: FootballMatch[];
  sports: SportDefinition[];
  channels: LiveMediaChannel[];
  youtubeLive: YouTubeLiveResult[];
}

export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface FavoriteTeam {
  teamId: string;
  teamName: string;
  sport: string;
  league: string;
}

export interface FavoriteSport {
  slug: string;
  name: string;
}

export interface ReadingHistoryItem {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  category: string;
  readAt: string;
}

export interface UserPreferences {
  theme: ThemeMode;
  region: NewsRegion;
  country: string;
  language: string;
  autoRefresh: boolean;
  notifyBreaking: boolean;
  notifyMatches: boolean;
  notifyResults: boolean;
  notifyArticles: boolean;
  browserPush: boolean;
}

export interface AppNotification {
  id: string;
  type: 'breaking' | 'match' | 'result' | 'article';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  targetPage?: NavPage;
}

export interface HealthResponse {
  ok: boolean;
  app: string;
  tagline: string;
  providers: {
    news: string;
    football: string;
    sports: string;
    media?: string;
  };
  configuredKeys: {
    gnews: boolean;
    newsapi: boolean;
    apiFootball: boolean;
    footballData: boolean;
    youtube?: boolean;
  };
  zipAvailable: boolean;
}
