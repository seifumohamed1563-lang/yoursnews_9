import type {
  FavoriteSport,
  FavoriteTeam,
  FootballResponse,
  HealthResponse,
  MediaCategory,
  MediaChannelsResponse,
  NewsArticle,
  NewsCategory,
  NewsRegion,
  NewsResponse,
  ReadingHistoryItem,
  SearchResponse,
  SportCenterResponse,
  StandingsResponse,
  StreamFormat,
  UserAccount,
  UserPreferences,
  YouTubeLiveResult,
} from '../types';

const TOKEN_STORAGE_KEY = 'yoursnwews_session_token_v1';

export function getStoredSessionToken(): string {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredSessionToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = getStoredSessionToken();
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'YOURSNWEWS');
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { error?: string };
      if (errBody.error) message = errBody.error;
    } catch {
      // keep status message
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health');
}

export function fetchNews(params: {
  category?: NewsCategory;
  region?: NewsRegion;
  country?: string;
  lang?: string;
  q?: string;
  page?: number;
  limit?: number;
  force?: boolean;
}): Promise<NewsResponse> {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.region) qs.set('region', params.region);
  if (params.country) qs.set('country', params.country);
  if (params.lang) qs.set('lang', params.lang);
  if (params.q) qs.set('q', params.q);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.force) qs.set('force', '1');
  return requestJson<NewsResponse>(`/api/news?${qs.toString()}`);
}

export function fetchFootball(params: {
  date?: string;
  league?: string;
  filter?: 'all' | 'live' | 'upcoming' | 'completed';
  force?: boolean;
}): Promise<FootballResponse> {
  const qs = new URLSearchParams();
  if (params.date) qs.set('date', params.date);
  if (params.league) qs.set('league', params.league);
  if (params.filter) qs.set('filter', params.filter);
  if (params.force) qs.set('force', '1');
  return requestJson<FootballResponse>(`/api/football?${qs.toString()}`);
}

export function fetchFootballStandings(
  leagueSlug: string
): Promise<StandingsResponse> {
  return requestJson<StandingsResponse>(
    `/api/football/standings?league=${encodeURIComponent(leagueSlug)}`
  );
}

export function fetchSportCenter(slug: string): Promise<SportCenterResponse> {
  return requestJson<SportCenterResponse>(
    `/api/sports/${encodeURIComponent(slug)}`
  );
}

export function fetchGlobalSearch(params: {
  q: string;
  country?: string;
  lang?: string;
}): Promise<SearchResponse> {
  const qs = new URLSearchParams({ q: params.q });
  if (params.country) qs.set('country', params.country);
  if (params.lang) qs.set('lang', params.lang);
  return requestJson<SearchResponse>(`/api/search?${qs.toString()}`);
}

export function fetchLiveMediaChannels(params: {
  category?: MediaCategory;
  format?: 'all' | StreamFormat;
  q?: string;
  force?: boolean;
} = {}): Promise<MediaChannelsResponse> {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.format) qs.set('format', params.format);
  if (params.q) qs.set('q', params.q);
  if (params.force) qs.set('force', '1');
  return requestJson<MediaChannelsResponse>(`/api/media/channels?${qs.toString()}`);
}

export function searchYouTubeLiveStreams(query: string): Promise<{
  items: YouTubeLiveResult[];
  apiConfigured: boolean;
  provider: string;
}> {
  return requestJson<{
    items: YouTubeLiveResult[];
    apiConfigured: boolean;
    provider: string;
  }>(`/api/media/youtube-live?q=${encodeURIComponent(query)}`);
}

// --- Auth & Account API ---
export async function registerAccount(payload: {
  email: string;
  displayName: string;
  password: string;
}): Promise<{ user: UserAccount; token: string }> {
  const data = await requestJson<{ user: UserAccount; token: string }>(
    '/api/auth/register',
    { method: 'POST', body: JSON.stringify(payload) }
  );
  setStoredSessionToken(data.token);
  return data;
}

export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<{ user: UserAccount; token: string }> {
  const data = await requestJson<{ user: UserAccount; token: string }>(
    '/api/auth/login',
    { method: 'POST', body: JSON.stringify(payload) }
  );
  setStoredSessionToken(data.token);
  return data;
}

export async function logoutAccount(): Promise<void> {
  try {
    await requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    setStoredSessionToken(null);
  }
}

export function fetchCurrentUser(): Promise<{ user: UserAccount | null }> {
  return requestJson<{ user: UserAccount | null }>('/api/auth/me');
}

export function fetchUserBookmarks(): Promise<{ items: NewsArticle[] }> {
  return requestJson<{ items: NewsArticle[] }>('/api/user/bookmarks');
}

export function saveUserBookmark(article: NewsArticle): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/user/bookmarks', {
    method: 'POST',
    body: JSON.stringify({
      id: article.id,
      title: article.title,
      summary: article.summary,
      url: article.url,
      imageUrl: article.imageUrl,
      sourceName: article.sourceName,
      category: article.category,
      region: article.region,
      publishedAt: article.publishedAt,
    }),
  });
}

export function removeUserBookmark(articleId: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(
    `/api/user/bookmarks/${encodeURIComponent(articleId)}`,
    { method: 'DELETE' }
  );
}

export function fetchUserFavorites(): Promise<{
  teams: FavoriteTeam[];
  sports: FavoriteSport[];
}> {
  return requestJson<{ teams: FavoriteTeam[]; sports: FavoriteSport[] }>(
    '/api/user/favorites'
  );
}

export function addFavoriteTeam(team: FavoriteTeam): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/user/favorites/teams', {
    method: 'POST',
    body: JSON.stringify(team),
  });
}

export function removeFavoriteTeam(teamId: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(
    `/api/user/favorites/teams/${encodeURIComponent(teamId)}`,
    { method: 'DELETE' }
  );
}

export function addFavoriteSport(sport: FavoriteSport): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/user/favorites/sports', {
    method: 'POST',
    body: JSON.stringify(sport),
  });
}

export function removeFavoriteSport(slug: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(
    `/api/user/favorites/sports/${encodeURIComponent(slug)}`,
    { method: 'DELETE' }
  );
}

export function fetchReadingHistory(): Promise<{ items: ReadingHistoryItem[] }> {
  return requestJson<{ items: ReadingHistoryItem[] }>('/api/user/history');
}

export function recordReadingHistory(article: NewsArticle): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/user/history', {
    method: 'POST',
    body: JSON.stringify({
      id: article.id,
      title: article.title,
      url: article.url,
      sourceName: article.sourceName,
      category: article.category,
    }),
  });
}

export function saveUserPreferences(
  prefs: UserPreferences
): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/user/preferences', {
    method: 'PUT',
    body: JSON.stringify(prefs),
  });
}
