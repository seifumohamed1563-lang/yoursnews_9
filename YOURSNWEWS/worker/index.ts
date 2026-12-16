import {
  getLiveMediaChannels,
  searchYouTubeLiveStreams,
} from './mediaService';
import { getRealTimeNews } from './newsService';
import {
  getFootballMatches,
  getFootballStandings,
  getSportCenter,
  SUPPORTED_SPORTS,
} from './sportsService';

export interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  ASSETS: Fetcher;
  GNEWS_API_KEY?: string;
  NEWSAPI_KEY?: string;
  API_FOOTBALL_KEY?: string;
  FOOTBALL_DATA_API_KEY?: string;
  API_SPORTS_KEY?: string;
  YOUTUBE_API_KEY?: string;
}

const SESSION_COOKIE = 'yn_session';

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      ...headers,
    },
  });
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)));
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256);
  return `pbkdf2:${toHex(salt)}:${toHex(bits)}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split(':');
  if (scheme !== 'pbkdf2' || !saltHex || !hashHex) return false;
  const pairs = saltHex.match(/.{2}/g);
  if (!pairs) return false;
  const salt = new Uint8Array(pairs.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256);
  return constantTimeEqualHex(toHex(bits), hashHex);
}

function sanitizeSafeUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

function buildSessionCookie(request: Request, token: string, maxAgeSeconds: number): string {
  const url = new URL(request.url);
  const isHttps = url.protocol === 'https:' || request.headers.get('X-Forwarded-Proto') === 'https';
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  return attrs.join('; ');
}

function parseToken(req: Request): { token: string; viaCookie: boolean } {
  const auth = req.headers.get('Authorization');
  if (auth?.startsWith('Bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return { token: t, viaCookie: false };
  }
  const cookie = req.headers.get('Cookie') || '';
  for (const part of cookie.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === SESSION_COOKIE) {
      const val = decodeURIComponent(rest.join('='));
      return { token: val, viaCookie: Boolean(val) };
    }
  }
  return { token: '', viaCookie: false };
}

async function checkAuthRateLimit(request: Request, env: Env): Promise<Response | null> {
  if (!env.CACHE) return null;
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || 'unknown';
  const key = `ratelimit:auth:${ip}`;
  try {
    const current = Number((await env.CACHE.get(key)) || '0');
    if (current >= 20) {
      return json({ error: 'Too many requests. Please wait a moment and try again.', retryAfterSeconds: 60 }, 429, { 'Retry-After': '60' });
    }
    await env.CACHE.put(key, String(current + 1), { expirationTtl: 60 });
  } catch {
    // ignore KV limit check failure
  }
  return null;
}

async function requireUser(req: Request, env: Env): Promise<{ id: string; email: string; displayName: string; createdAt: string } | Response> {
  const { token, viaCookie } = parseToken(req);
  if (viaCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    if (req.headers.get('X-Requested-With') !== 'YOURSNWEWS') {
      return json({ error: 'Missing required CSRF verification header.' }, 403, { 'Cache-Control': 'no-store' });
    }
  }
  if (!token) return json({ error: 'Authentication required.' }, 401, { 'Cache-Control': 'no-store' });
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.display_name as displayName, u.created_at as createdAt, s.expires_at as expiresAt
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`
  ).bind(await sha256Hex(token)).first<{ id: string; email: string; displayName: string; createdAt: string; expiresAt: string }>();
  if (!row || new Date(row.expiresAt).getTime() <= Date.now()) {
    return json({ error: 'Session expired or invalid.' }, 401, { 'Cache-Control': 'no-store' });
  }
  return { id: row.id, email: row.email, displayName: row.displayName, createdAt: row.createdAt };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const p = url.pathname;

    if (!p.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    if (p === '/api/health') {
      const hasYoutube = Boolean(env.YOUTUBE_API_KEY?.trim());
      return json({
        ok: true,
        app: 'YOURSNWEWS',
        tagline: 'The World. Live. In One Place.',
        providers: {
          news: env.GNEWS_API_KEY ? 'GNews Real-Time API' : 'Global Trusted RSS (BBC · NYT · Al Jazeera · AllAfrica · France 24 · DW)',
          football: env.FOOTBALL_DATA_API_KEY ? 'Football-Data.org v4' : 'BBC Sport Live & OpenLigaDB',
          sports: 'BBC Sport Live · Jolpica F1 · MLB Stats · NHL Live',
          media: hasYoutube
            ? 'Official HLS/DASH · YouTube Data API v3 · Authorized Broadcasters'
            : 'Official HLS/DASH · Verified YouTube Live Channels · Authorized Broadcasters',
        },
        configuredKeys: {
          gnews: Boolean(env.GNEWS_API_KEY),
          newsapi: Boolean(env.NEWSAPI_KEY),
          apiFootball: Boolean(env.API_FOOTBALL_KEY),
          footballData: Boolean(env.FOOTBALL_DATA_API_KEY),
          youtube: hasYoutube,
        },
        zipAvailable: false,
      });
    }

    if (p === '/api/news' && request.method === 'GET') {
      return json(await getRealTimeNews({
        category: url.searchParams.get('category') || undefined,
        region: url.searchParams.get('region') || undefined,
        country: url.searchParams.get('country') || undefined,
        lang: url.searchParams.get('lang') || undefined,
        q: url.searchParams.get('q') || undefined,
        page: Number(url.searchParams.get('page') || 1),
        limit: Number(url.searchParams.get('limit') || 18),
        force: url.searchParams.get('force') === '1',
      }, env));
    }

    if (p === '/api/football' && request.method === 'GET') {
      return json(await getFootballMatches({
        date: url.searchParams.get('date') || undefined,
        leagueSlug: url.searchParams.get('league') || 'all',
        filter: url.searchParams.get('filter') || 'all',
        force: url.searchParams.get('force') === '1',
      }, env));
    }

    if (p === '/api/football/standings' && request.method === 'GET') {
      const league = (url.searchParams.get('league') || 'bundesliga').toLowerCase().slice(0, 40);
      return json(await getFootballStandings(league, env.FOOTBALL_DATA_API_KEY));
    }

    if (p === '/api/sports/list') {
      return json({ sports: SUPPORTED_SPORTS });
    }

    if (p.startsWith('/api/sports/') && request.method === 'GET') {
      const slug = p.replace('/api/sports/', '').toLowerCase().slice(0, 40);
      return json(await getSportCenter(slug, env));
    }

    if (p === '/api/media/channels' && request.method === 'GET') {
      return json(
        await getLiveMediaChannels(
          {
            category: url.searchParams.get('category') || 'all',
            format: url.searchParams.get('format') || 'all',
            q: url.searchParams.get('q') || '',
            force: url.searchParams.get('force') === '1',
          },
          env
        )
      );
    }

    if (p === '/api/media/youtube-live' && request.method === 'GET') {
      const q = url.searchParams.get('q') || '';
      return json(await searchYouTubeLiveStreams(q, env));
    }

    if (p === '/api/search' && request.method === 'GET') {
      const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
      const country = url.searchParams.get('country') || undefined;
      const lang = url.searchParams.get('lang') || undefined;
      if (!q) {
        return json({
          query: '',
          news: [],
          matches: [],
          sports: [],
          channels: [],
          youtubeLive: [],
        });
      }
      const [newsRes, fbRes, mediaRes, ytRes] = await Promise.all([
        getRealTimeNews({ category: 'all', country, lang, q, limit: 30 }, env),
        getFootballMatches({}, env),
        getLiveMediaChannels({ q }, env),
        searchYouTubeLiveStreams(q, env),
      ]);
      const qL = q.toLowerCase();
      return json({
        query: q,
        news: newsRes.items,
        matches: fbRes.matches.filter((m) =>
          `${m.league} ${m.country} ${m.stage} ${m.homeTeam.name} ${m.awayTeam.name} ${m.events.map((e) => e.player).join(' ')}`
            .toLowerCase()
            .includes(qL)
        ),
        sports: SUPPORTED_SPORTS.filter((s) => s.name.toLowerCase().includes(qL)),
        channels: mediaRes.channels,
        youtubeLive: ytRes.items,
      });
    }

    if (p === '/api/auth/register' && request.method === 'POST') {
      const limited = await checkAuthRateLimit(request, env);
      if (limited) return limited;
      const body = (await request.json().catch(() => ({}))) as { email?: string; displayName?: string; password?: string };
      const email = (body.email || '').trim().toLowerCase();
      const displayName = (body.displayName || '').trim();
      const password = body.password || '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Please enter a valid email address.' }, 400, { 'Cache-Control': 'no-store' });
      }
      if (displayName.length < 2 || displayName.length > 60) {
        return json({ error: 'Display name must be 2 to 60 characters.' }, 400, { 'Cache-Control': 'no-store' });
      }
      if (password.length < 8 || password.length > 128) {
        return json({ error: 'Password must be at least 8 characters.' }, 400, { 'Cache-Control': 'no-store' });
      }
      const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (existing) return json({ error: 'An account with this email already exists.' }, 409, { 'Cache-Control': 'no-store' });

      const id = `usr_${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      await env.DB.prepare('INSERT INTO users (id, email, display_name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(id, email, displayName, await hashPassword(password), 'member', now).run();
      await env.DB.prepare('INSERT INTO user_preferences (user_id, updated_at) VALUES (?, ?)')
        .bind(id, now).run();

      const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
      const exp = new Date(Date.now() + 14 * 86400_000).toISOString();
      await env.DB.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(`ses_${crypto.randomUUID()}`, id, await sha256Hex(token), exp, now).run();

      return json({ user: { id, email, displayName, createdAt: now }, token }, 201, {
        'Set-Cookie': buildSessionCookie(request, token, 1209600),
        'Cache-Control': 'no-store',
      });
    }

    if (p === '/api/auth/login' && request.method === 'POST') {
      const limited = await checkAuthRateLimit(request, env);
      if (limited) return limited;
      const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
      const email = (body.email || '').trim().toLowerCase();
      const row = await env.DB.prepare('SELECT id, email, display_name as displayName, password_hash as passwordHash, created_at as createdAt FROM users WHERE email = ?')
        .bind(email).first<{ id: string; email: string; displayName: string; passwordHash: string; createdAt: string }>();
      if (!row || !(await verifyPassword(body.password || '', row.passwordHash))) {
        return json({ error: 'Invalid email or password.' }, 401, { 'Cache-Control': 'no-store' });
      }
      const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
      const now = new Date().toISOString();
      const exp = new Date(Date.now() + 14 * 86400_000).toISOString();
      await env.DB.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(`ses_${crypto.randomUUID()}`, row.id, await sha256Hex(token), exp, now).run();

      return json({ user: { id: row.id, email: row.email, displayName: row.displayName, createdAt: row.createdAt }, token }, 200, {
        'Set-Cookie': buildSessionCookie(request, token, 1209600),
        'Cache-Control': 'no-store',
      });
    }

    if (p === '/api/auth/me') {
      const res = await requireUser(request, env);
      if (res instanceof Response) return json({ user: null }, 200, { 'Cache-Control': 'no-store' });
      return json({ user: res }, 200, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/auth/logout' && request.method === 'POST') {
      const { token } = parseToken(request);
      if (token) {
        await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
      }
      return json({ ok: true }, 200, {
        'Set-Cookie': buildSessionCookie(request, '', 0),
        'Cache-Control': 'no-store',
      });
    }

    // --- Protected User Data Endpoints ---
    if (p === '/api/user/bookmarks' && request.method === 'GET') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const rows = await env.DB.prepare('SELECT article_id as id, title, summary, url, image_url as imageUrl, source_name as sourceName, category, region, published_at as publishedAt FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
        .bind(user.id).all();
      return json({ items: rows.results }, 200, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/user/bookmarks' && request.method === 'POST') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const a = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const safeUrl = sanitizeSafeUrl(a.url);
      if (!a.id || !a.title || !safeUrl) {
        return json({ error: 'Invalid article payload.' }, 400, { 'Cache-Control': 'no-store' });
      }
      const now = new Date().toISOString();
      await env.DB.prepare('INSERT INTO bookmarks (id, user_id, article_id, title, summary, url, image_url, source_name, category, region, published_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, article_id) DO NOTHING')
        .bind(
          `bm_${crypto.randomUUID()}`,
          user.id,
          String(a.id).slice(0, 80),
          String(a.title).slice(0, 300),
          String(a.summary || '').slice(0, 600),
          safeUrl,
          sanitizeSafeUrl(a.imageUrl) || null,
          String(a.sourceName || 'Source').slice(0, 80),
          String(a.category || 'world').slice(0, 40),
          String(a.region || 'all').slice(0, 40),
          String(a.publishedAt || now).slice(0, 40),
          now
        ).run();
      return json({ ok: true }, 201, { 'Cache-Control': 'no-store' });
    }

    if (p.startsWith('/api/user/bookmarks/') && request.method === 'DELETE') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const articleId = decodeURIComponent(p.replace('/api/user/bookmarks/', '')).slice(0, 80);
      await env.DB.prepare('DELETE FROM bookmarks WHERE user_id = ? AND article_id = ?').bind(user.id, articleId).run();
      return json({ ok: true }, 200, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/user/favorites' && request.method === 'GET') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const [teams, sports] = await Promise.all([
        env.DB.prepare('SELECT team_id as teamId, team_name as teamName, sport, league FROM favorite_teams WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all(),
        env.DB.prepare('SELECT sport_slug as slug, sport_name as name FROM favorite_sports WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all(),
      ]);
      return json({ teams: teams.results, sports: sports.results }, 200, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/user/favorites/teams' && request.method === 'POST') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const teamId = String(b.teamId || '').slice(0, 80);
      const teamName = String(b.teamName || '').slice(0, 100);
      if (!teamId || !teamName) {
        return json({ error: 'teamId and teamName required.' }, 400, { 'Cache-Control': 'no-store' });
      }
      await env.DB.prepare(
        `INSERT INTO favorite_teams (id, user_id, team_id, team_name, sport, league, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, team_id) DO NOTHING`
      ).bind(
        `ft_${crypto.randomUUID()}`,
        user.id,
        teamId,
        teamName,
        String(b.sport || 'Football').slice(0, 40),
        String(b.league || '').slice(0, 80),
        new Date().toISOString()
      ).run();
      return json({ ok: true }, 201, { 'Cache-Control': 'no-store' });
    }

    if (p.startsWith('/api/user/favorites/teams/') && request.method === 'DELETE') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const teamId = decodeURIComponent(p.replace('/api/user/favorites/teams/', '')).slice(0, 80);
      await env.DB.prepare('DELETE FROM favorite_teams WHERE user_id = ? AND team_id = ?').bind(user.id, teamId).run();
      return json({ ok: true }, 200, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/user/favorites/sports' && request.method === 'POST') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const slug = String(b.slug || '').slice(0, 40);
      const name = String(b.name || '').slice(0, 60);
      if (!slug || !name) {
        return json({ error: 'slug and name required.' }, 400, { 'Cache-Control': 'no-store' });
      }
      await env.DB.prepare(
        `INSERT INTO favorite_sports (id, user_id, sport_slug, sport_name, created_at)
         VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, sport_slug) DO NOTHING`
      ).bind(`fs_${crypto.randomUUID()}`, user.id, slug, name, new Date().toISOString()).run();
      return json({ ok: true }, 201, { 'Cache-Control': 'no-store' });
    }

    if (p.startsWith('/api/user/favorites/sports/') && request.method === 'DELETE') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const slug = decodeURIComponent(p.replace('/api/user/favorites/sports/', '')).slice(0, 40);
      await env.DB.prepare('DELETE FROM favorite_sports WHERE user_id = ? AND sport_slug = ?').bind(user.id, slug).run();
      return json({ ok: true }, 200, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/user/history' && request.method === 'GET') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const items = await env.DB.prepare('SELECT article_id as id, title, url, source_name as sourceName, category, read_at as readAt FROM reading_history WHERE user_id = ? ORDER BY read_at DESC LIMIT 50')
        .bind(user.id).all();
      return json({ items: items.results }, 200, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/user/history' && request.method === 'POST') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const safeUrl = sanitizeSafeUrl(b.url);
      const articleId = String(b.id || '').slice(0, 80);
      const title = String(b.title || '').slice(0, 300);
      if (!articleId || !title || !safeUrl) {
        return json({ error: 'Invalid history payload.' }, 400, { 'Cache-Control': 'no-store' });
      }
      await env.DB.prepare(
        `INSERT INTO reading_history (id, user_id, article_id, title, url, source_name, category, read_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, article_id) DO UPDATE SET read_at = excluded.read_at`
      ).bind(
        `rh_${crypto.randomUUID()}`,
        user.id,
        articleId,
        title,
        safeUrl,
        String(b.sourceName || 'Source').slice(0, 80),
        String(b.category || 'world').slice(0, 40),
        new Date().toISOString()
      ).run();
      return json({ ok: true }, 201, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/user/preferences' && request.method === 'GET') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const row = await env.DB.prepare('SELECT * FROM user_preferences WHERE user_id = ?').bind(user.id).first();
      return json({ preferences: row || null }, 200, { 'Cache-Control': 'no-store' });
    }

    if (p === '/api/user/preferences' && request.method === 'PUT') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const theme = b.theme === 'light' ? 'light' : 'dark';
      const region = String(b.region || 'all').slice(0, 30);
      const country = String(b.country || 'GLOBAL').slice(0, 10);
      const language = String(b.language || 'en').slice(0, 10);
      const now = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO user_preferences (user_id, theme, region, country, language, auto_refresh, notify_breaking, notify_matches, notify_results, notify_articles, browser_push, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           theme = excluded.theme,
           region = excluded.region,
           country = excluded.country,
           language = excluded.language,
           auto_refresh = excluded.auto_refresh,
           notify_breaking = excluded.notify_breaking,
           notify_matches = excluded.notify_matches,
           notify_results = excluded.notify_results,
           notify_articles = excluded.notify_articles,
           browser_push = excluded.browser_push,
           updated_at = excluded.updated_at`
      ).bind(
        user.id,
        theme,
        region,
        country,
        language,
        b.autoRefresh ? 1 : 0,
        b.notifyBreaking ? 1 : 0,
        b.notifyMatches ? 1 : 0,
        b.notifyResults ? 1 : 0,
        b.notifyArticles ? 1 : 0,
        b.browserPush ? 1 : 0,
        now
      ).run();
      return json({ ok: true }, 200, { 'Cache-Control': 'no-store' });
    }

    return json({ error: 'Endpoint not found.' }, 404);
  },
};
