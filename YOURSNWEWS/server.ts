import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  authenticateUser,
  createSession,
  createUser,
  deleteSession,
  getDb,
  getUserBySessionToken,
  type DbUser,
} from './server/db';
import {
  getLiveMediaChannels,
  searchYouTubeLiveStreams,
} from './server/mediaService';
import { getRealTimeNews } from './server/newsService';
import { createRateLimiter } from './server/rateLimit';
import {
  getFootballMatches,
  getFootballStandings,
  getSportCenter,
  SUPPORTED_SPORTS,
} from './server/sportsService';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const SESSION_COOKIE_NAME = 'yn_session';

function parseCookieToken(req: Request): string {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return '';
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === SESSION_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return '';
}

function getBearerOrCookieToken(req: Request): { token: string; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookieToken = parseCookieToken(req);
  return { token: cookieToken, viaCookie: Boolean(cookieToken) };
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    isProduction;
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=1209600',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    isProduction;
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function requireAuth(
  req: Request,
  res: Response
): { user: DbUser } | null {
  const { token, viaCookie } = getBearerOrCookieToken(req);
  if (
    viaCookie &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())
  ) {
    const requestedWith = req.headers['x-requested-with'];
    if (requestedWith !== 'YOURSNWEWS') {
      res.status(403).json({ error: 'Missing required CSRF verification header.' });
      return null;
    }
  }
  const user = getUserBySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  return { user };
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

async function startServer() {
  // Initialize SQLite schema
  getDb();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
  });

  const generalLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 140,
    keyPrefix: 'api',
  });
  const authLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 20,
    keyPrefix: 'auth',
  });

  app.use('/api', generalLimiter);
  app.use(['/api/auth', '/api/user'], (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req, res) => {
    const hasGNews = Boolean(process.env.GNEWS_API_KEY?.trim());
    const hasNewsApi = Boolean(process.env.NEWSAPI_KEY?.trim());
    const hasApiFootball = Boolean(process.env.API_FOOTBALL_KEY?.trim());
    const hasFootballData = Boolean(process.env.FOOTBALL_DATA_API_KEY?.trim());
    const hasYoutube = Boolean(process.env.YOUTUBE_API_KEY?.trim());

    res.json({
      ok: true,
      app: 'YOURSNWEWS',
      tagline: 'The World. Live. In One Place.',
      providers: {
        news: hasGNews
          ? 'GNews Real-Time API'
          : hasNewsApi
          ? 'NewsAPI.org'
          : 'Global Trusted RSS (BBC · NYT · Al Jazeera · France 24 · DW)',
        football: hasApiFootball
          ? 'API-Football v3'
          : hasFootballData
          ? 'Football-Data.org v4'
          : 'BBC Sport Live & OpenLigaDB',
        sports: 'BBC Sport Live · Jolpica F1 · MLB Stats · NHL Live',
        media: hasYoutube
          ? 'Official HLS/DASH · YouTube Data API v3 · Authorized Broadcasters'
          : 'Official HLS/DASH · Verified YouTube Live Channels · Authorized Broadcasters',
      },
      configuredKeys: {
        gnews: hasGNews,
        newsapi: hasNewsApi,
        apiFootball: hasApiFootball,
        footballData: hasFootballData,
        youtube: hasYoutube,
      },
      zipAvailable: fs.existsSync(path.resolve(process.cwd(), 'YOURSNWEWS.zip')),
    });
  });

  // --- News & Sports Public Endpoints ---
  app.get('/api/news', async (req, res) => {
    try {
      const data = await getRealTimeNews({
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        region: typeof req.query.region === 'string' ? req.query.region : undefined,
        country: typeof req.query.country === 'string' ? req.query.country : undefined,
        lang: typeof req.query.lang === 'string' ? req.query.lang : undefined,
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        page: typeof req.query.page === 'string' ? Number(req.query.page) : 1,
        limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : 18,
        force: req.query.force === '1',
      });
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Unable to fetch global news feeds right now.' });
    }
  });

  app.get('/api/football', async (req, res) => {
    try {
      const data = await getFootballMatches({
        date: typeof req.query.date === 'string' ? req.query.date : undefined,
        leagueSlug: typeof req.query.league === 'string' ? req.query.league : 'all',
        filter: typeof req.query.filter === 'string' ? req.query.filter : 'all',
        force: req.query.force === '1',
      });
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Unable to fetch live football data.' });
    }
  });

  app.get('/api/football/standings', async (req, res) => {
    try {
      const league =
        typeof req.query.league === 'string'
          ? req.query.league.toLowerCase().slice(0, 40)
          : 'bundesliga';
      const data = await getFootballStandings(league);
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Unable to fetch league standings.' });
    }
  });

  app.get('/api/sports/list', (_req, res) => {
    res.json({ sports: SUPPORTED_SPORTS });
  });

  app.get('/api/sports/:slug', async (req, res) => {
    try {
      const slug = req.params.slug.toLowerCase().slice(0, 40);
      const data = await getSportCenter(slug);
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Unable to fetch sport center data.' });
    }
  });

  // --- Live Video & TV Streaming Endpoints ---
  app.get('/api/media/channels', async (req, res) => {
    try {
      const data = await getLiveMediaChannels({
        category: typeof req.query.category === 'string' ? req.query.category : 'all',
        format: typeof req.query.format === 'string' ? req.query.format : 'all',
        q: typeof req.query.q === 'string' ? req.query.q : '',
        force: req.query.force === '1',
      });
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Unable to fetch live media channels right now.' });
    }
  });

  app.get('/api/media/youtube-live', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const data = await searchYouTubeLiveStreams(q);
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Unable to query YouTube Live streams right now.' });
    }
  });

  app.get('/api/search', async (req, res) => {
    try {
      const q =
        typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
      const country =
        typeof req.query.country === 'string' ? req.query.country : undefined;
      const lang =
        typeof req.query.lang === 'string' ? req.query.lang : undefined;

      if (!q) {
        res.json({
          query: '',
          news: [],
          matches: [],
          sports: [],
          channels: [],
          youtubeLive: [],
        });
        return;
      }

      const [newsRes, footballRes, channelsRes, ytRes] = await Promise.all([
        getRealTimeNews({ category: 'all', country, lang, q, limit: 30 }),
        getFootballMatches({}),
        getLiveMediaChannels({ q }),
        searchYouTubeLiveStreams(q),
      ]);

      const qLower = q.toLowerCase();
      const matchingMatches = footballRes.matches.filter((m) => {
        const hay = `${m.league} ${m.country} ${m.stage} ${m.homeTeam.name} ${m.awayTeam.name} ${m.events
          .map((e) => e.player)
          .join(' ')}`.toLowerCase();
        return hay.includes(qLower);
      });

      const matchingSports = SUPPORTED_SPORTS.filter((s) =>
        s.name.toLowerCase().includes(qLower)
      );

      res.json({
        query: q,
        news: newsRes.items,
        matches: matchingMatches,
        sports: matchingSports,
        channels: channelsRes.channels,
        youtubeLive: ytRes.items,
      });
    } catch {
      res.status(502).json({ error: 'Search failed.' });
    }
  });

  // --- User Account & Authentication ---
  app.post('/api/auth/register', authLimiter, (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const displayName =
      typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (displayName.length < 2 || displayName.length > 60) {
      res.status(400).json({ error: 'Display name must be 2 to 60 characters.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const result = createUser({ email, displayName, password });
    if (result.error || !result.user) {
      res.status(409).json({ error: result.error || 'Could not create account.' });
      return;
    }

    const session = createSession(result.user.id);
    setSessionCookie(req, res, session.token);
    res.status(201).json({
      user: result.user,
      token: session.token,
    });
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    const user = authenticateUser({ email, password });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const session = createSession(user.id);
    setSessionCookie(req, res, session.token);
    res.json({ user, token: session.token });
  });

  app.post('/api/auth/logout', (req, res) => {
    const { token } = getBearerOrCookieToken(req);
    if (token) deleteSession(token);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const { token } = getBearerOrCookieToken(req);
    const user = getUserBySessionToken(token);
    if (!user) {
      res.json({ user: null });
      return;
    }
    res.json({ user });
  });

  // --- Protected User Data Endpoints ---
  app.get('/api/user/bookmarks', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const rows = getDb()
      .prepare(
        `SELECT article_id as id, title, summary, url, image_url as imageUrl, source_name as sourceName, category, region, published_at as publishedAt
         FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`
      )
      .all(auth.user.id);
    res.json({ items: rows });
  });

  app.post('/api/user/bookmarks', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const a = req.body;
    const url = sanitizeSafeUrl(a?.url);
    if (!a?.id || !a?.title || !url) {
      res.status(400).json({ error: 'Invalid article payload.' });
      return;
    }
    const now = new Date().toISOString();
    getDb()
      .prepare(
        `INSERT INTO bookmarks (id, user_id, article_id, title, summary, url, image_url, source_name, category, region, published_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, article_id) DO NOTHING`
      )
      .run(
        `bm_${crypto.randomUUID()}`,
        auth.user.id,
        String(a.id).slice(0, 80),
        String(a.title).slice(0, 300),
        String(a.summary || '').slice(0, 600),
        url,
        sanitizeSafeUrl(a.imageUrl) || null,
        String(a.sourceName || 'Source').slice(0, 80),
        String(a.category || 'world').slice(0, 40),
        String(a.region || 'all').slice(0, 40),
        String(a.publishedAt || now).slice(0, 40),
        now
      );
    res.status(201).json({ ok: true });
  });

  app.delete('/api/user/bookmarks/:articleId', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    getDb()
      .prepare('DELETE FROM bookmarks WHERE user_id = ? AND article_id = ?')
      .run(auth.user.id, String(req.params.articleId).slice(0, 80));
    res.json({ ok: true });
  });

  app.get('/api/user/favorites', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const teams = getDb()
      .prepare(
        'SELECT team_id as teamId, team_name as teamName, sport, league FROM favorite_teams WHERE user_id = ? ORDER BY created_at DESC'
      )
      .all(auth.user.id);
    const sports = getDb()
      .prepare(
        'SELECT sport_slug as slug, sport_name as name FROM favorite_sports WHERE user_id = ? ORDER BY created_at DESC'
      )
      .all(auth.user.id);
    res.json({ teams, sports });
  });

  app.post('/api/user/favorites/teams', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const teamId = String(req.body?.teamId || '').slice(0, 80);
    const teamName = String(req.body?.teamName || '').slice(0, 100);
    if (!teamId || !teamName) {
      res.status(400).json({ error: 'teamId and teamName required.' });
      return;
    }
    getDb()
      .prepare(
        `INSERT INTO favorite_teams (id, user_id, team_id, team_name, sport, league, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, team_id) DO NOTHING`
      )
      .run(
        `ft_${crypto.randomUUID()}`,
        auth.user.id,
        teamId,
        teamName,
        String(req.body?.sport || 'Football').slice(0, 40),
        String(req.body?.league || '').slice(0, 80),
        new Date().toISOString()
      );
    res.status(201).json({ ok: true });
  });

  app.delete('/api/user/favorites/teams/:teamId', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    getDb()
      .prepare('DELETE FROM favorite_teams WHERE user_id = ? AND team_id = ?')
      .run(auth.user.id, String(req.params.teamId).slice(0, 80));
    res.json({ ok: true });
  });

  app.post('/api/user/favorites/sports', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const slug = String(req.body?.slug || '').slice(0, 40);
    const name = String(req.body?.name || '').slice(0, 60);
    if (!slug || !name) {
      res.status(400).json({ error: 'slug and name required.' });
      return;
    }
    getDb()
      .prepare(
        `INSERT INTO favorite_sports (id, user_id, sport_slug, sport_name, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, sport_slug) DO NOTHING`
      )
      .run(`fs_${crypto.randomUUID()}`, auth.user.id, slug, name, new Date().toISOString());
    res.status(201).json({ ok: true });
  });

  app.delete('/api/user/favorites/sports/:slug', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    getDb()
      .prepare('DELETE FROM favorite_sports WHERE user_id = ? AND sport_slug = ?')
      .run(auth.user.id, String(req.params.slug).slice(0, 40));
    res.json({ ok: true });
  });

  app.get('/api/user/history', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const items = getDb()
      .prepare(
        `SELECT article_id as id, title, url, source_name as sourceName, category, read_at as readAt
         FROM reading_history WHERE user_id = ? ORDER BY read_at DESC LIMIT 50`
      )
      .all(auth.user.id);
    res.json({ items });
  });

  app.post('/api/user/history', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const url = sanitizeSafeUrl(req.body?.url);
    const articleId = String(req.body?.id || '').slice(0, 80);
    const title = String(req.body?.title || '').slice(0, 300);
    if (!articleId || !title || !url) {
      res.status(400).json({ error: 'Invalid history payload.' });
      return;
    }
    const now = new Date().toISOString();
    getDb()
      .prepare(
        `INSERT INTO reading_history (id, user_id, article_id, title, url, source_name, category, read_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, article_id) DO UPDATE SET read_at = excluded.read_at`
      )
      .run(
        `rh_${crypto.randomUUID()}`,
        auth.user.id,
        articleId,
        title,
        url,
        String(req.body?.sourceName || 'Source').slice(0, 80),
        String(req.body?.category || 'world').slice(0, 40),
        now
      );
    res.status(201).json({ ok: true });
  });

  app.get('/api/user/preferences', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const row = getDb()
      .prepare('SELECT * FROM user_preferences WHERE user_id = ?')
      .get(auth.user.id);
    res.json({ preferences: row || null });
  });

  app.put('/api/user/preferences', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const b = req.body || {};
    const theme = b.theme === 'light' ? 'light' : 'dark';
    const region = String(b.region || 'all').slice(0, 30);
    const country = String(b.country || 'GLOBAL').slice(0, 10);
    const language = String(b.language || 'en').slice(0, 10);
    const now = new Date().toISOString();

    getDb()
      .prepare(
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
      )
      .run(
        auth.user.id,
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
      );
    res.json({ ok: true });
  });

  // Downloadable YOURSNWEWS.zip endpoints
  const sendZipDownload = (_req: Request, res: Response) => {
    const zipPath = path.resolve(process.cwd(), 'YOURSNWEWS.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'YOURSNWEWS.zip package has not been generated yet.' });
      return;
    }
    res.download(zipPath, 'YOURSNWEWS.zip');
  };
  app.get('/api/download/yoursnwews.zip', sendZipDownload);
  app.get('/YOURSNWEWS.zip', sendZipDownload);

  const server = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`YOURSNWEWS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
