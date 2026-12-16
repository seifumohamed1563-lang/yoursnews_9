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
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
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
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256);
  return toHex(bits) === hashHex;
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
    if (k === SESSION_COOKIE) return { token: decodeURIComponent(rest.join('=')), viaCookie: true };
  }
  return { token: '', viaCookie: false };
}

async function requireUser(req: Request, env: Env): Promise<{ id: string; email: string; displayName: string; createdAt: string } | Response> {
  const { token, viaCookie } = parseToken(req);
  if (viaCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    if (req.headers.get('X-Requested-With') !== 'YOURSNWEWS') {
      return json({ error: 'CSRF header required.' }, 403);
    }
  }
  if (!token) return json({ error: 'Authentication required.' }, 401);
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.display_name as displayName, u.created_at as createdAt, s.expires_at as expiresAt
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`
  ).bind(await sha256Hex(token)).first<{ id: string; email: string; displayName: string; createdAt: string; expiresAt: string }>();
  if (!row || new Date(row.expiresAt).getTime() <= Date.now()) {
    return json({ error: 'Session expired or invalid.' }, 401);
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
          news: env.GNEWS_API_KEY ? 'GNews API' : 'Global Trusted RSS (BBC · NYT · Al Jazeera · France 24 · DW)',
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
      }));
    }

    if (p === '/api/football/standings' && request.method === 'GET') {
      return json(await getFootballStandings(url.searchParams.get('league') || 'bundesliga', env.FOOTBALL_DATA_API_KEY));
    }

    if (p === '/api/sports/list') {
      return json({ sports: SUPPORTED_SPORTS });
    }

    if (p.startsWith('/api/sports/') && request.method === 'GET') {
      const slug = p.replace('/api/sports/', '').toLowerCase();
      return json(await getSportCenter(slug));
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
      const q = (url.searchParams.get('q') || '').trim();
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
        getRealTimeNews({ q, limit: 30 }, env),
        getFootballMatches({}),
        getLiveMediaChannels({ q }, env),
        searchYouTubeLiveStreams(q, env),
      ]);
      const qL = q.toLowerCase();
      return json({
        query: q,
        news: newsRes.items,
        matches: fbRes.matches.filter((m) =>
          `${m.league} ${m.homeTeam.name} ${m.awayTeam.name}`.toLowerCase().includes(qL)
        ),
        sports: SUPPORTED_SPORTS.filter((s) => s.name.toLowerCase().includes(qL)),
        channels: mediaRes.channels,
        youtubeLive: ytRes.items,
      });
    }

    if (p === '/api/auth/register' && request.method === 'POST') {
      const body = (await request.json()) as { email?: string; displayName?: string; password?: string };
      const email = (body.email || '').trim().toLowerCase();
      const displayName = (body.displayName || '').trim();
      const password = body.password || '';
      if (!email || displayName.length < 2 || password.length < 8) {
        return json({ error: 'Valid email, name, and 8+ character password required.' }, 400);
      }
      const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (existing) return json({ error: 'An account with that email already exists.' }, 409);

      const id = `usr_${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      await env.DB.prepare('INSERT INTO users (id, email, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(id, email, displayName, await hashPassword(password), now).run();

      const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
      const exp = new Date(Date.now() + 14 * 86400_000).toISOString();
      await env.DB.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(`ses_${crypto.randomUUID()}`, id, await sha256Hex(token), exp, now).run();

      return json({ user: { id, email, displayName, createdAt: now }, token }, 201, {
        'Set-Cookie': `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=1209600`,
      });
    }

    if (p === '/api/auth/login' && request.method === 'POST') {
      const body = (await request.json()) as { email?: string; password?: string };
      const email = (body.email || '').trim().toLowerCase();
      const row = await env.DB.prepare('SELECT id, email, display_name as displayName, password_hash as passwordHash, created_at as createdAt FROM users WHERE email = ?')
        .bind(email).first<{ id: string; email: string; displayName: string; passwordHash: string; createdAt: string }>();
      if (!row || !(await verifyPassword(body.password || '', row.passwordHash))) {
        return json({ error: 'Invalid email or password.' }, 401);
      }
      const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
      const now = new Date().toISOString();
      const exp = new Date(Date.now() + 14 * 86400_000).toISOString();
      await env.DB.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(`ses_${crypto.randomUUID()}`, row.id, await sha256Hex(token), exp, now).run();

      return json({ user: { id: row.id, email: row.email, displayName: row.displayName, createdAt: row.createdAt }, token }, 200, {
        'Set-Cookie': `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=1209600`,
      });
    }

    if (p === '/api/auth/me') {
      const res = await requireUser(request, env);
      if (res instanceof Response) return json({ user: null });
      return json({ user: res });
    }

    if (p === '/api/auth/logout' && request.method === 'POST') {
      const { token } = parseToken(request);
      if (token) {
        await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
      }
      return json({ ok: true }, 200, { 'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Max-Age=0` });
    }

    if (p === '/api/user/bookmarks' && request.method === 'GET') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const rows = await env.DB.prepare('SELECT article_id as id, title, summary, url, image_url as imageUrl, source_name as sourceName, category, region, published_at as publishedAt FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
        .bind(user.id).all();
      return json({ items: rows.results });
    }

    if (p === '/api/user/bookmarks' && request.method === 'POST') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const a = (await request.json()) as Record<string, string>;
      await env.DB.prepare('INSERT INTO bookmarks (id, user_id, article_id, title, summary, url, image_url, source_name, category, region, published_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, article_id) DO NOTHING')
        .bind(`bm_${crypto.randomUUID()}`, user.id, a.id, a.title, a.summary || '', a.url, a.imageUrl || null, a.sourceName || 'Source', a.category || 'world', a.region || 'all', a.publishedAt || new Date().toISOString(), new Date().toISOString()).run();
      return json({ ok: true }, 201);
    }

    if (p.startsWith('/api/user/bookmarks/') && request.method === 'DELETE') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const articleId = decodeURIComponent(p.replace('/api/user/bookmarks/', ''));
      await env.DB.prepare('DELETE FROM bookmarks WHERE user_id = ? AND article_id = ?').bind(user.id, articleId).run();
      return json({ ok: true });
    }

    if (p === '/api/user/favorites' && request.method === 'GET') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const [teams, sports] = await Promise.all([
        env.DB.prepare('SELECT team_id as teamId, team_name as teamName, sport, league FROM favorite_teams WHERE user_id = ?').bind(user.id).all(),
        env.DB.prepare('SELECT sport_slug as slug, sport_name as name FROM favorite_sports WHERE user_id = ?').bind(user.id).all(),
      ]);
      return json({ teams: teams.results, sports: sports.results });
    }

    if (p === '/api/user/history' && request.method === 'GET') {
      const user = await requireUser(request, env);
      if (user instanceof Response) return user;
      const items = await env.DB.prepare('SELECT article_id as id, title, url, source_name as sourceName, category, read_at as readAt FROM reading_history WHERE user_id = ? ORDER BY read_at DESC LIMIT 50')
        .bind(user.id).all();
      return json({ items: items.results });
    }

    return json({ error: 'Endpoint not found.' }, 404);
  },
};
