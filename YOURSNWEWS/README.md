# YOURSNWEWS — The World. Live. In One Place.

Complete Global News & All-Sports Platform built as an Android-first Progressive Web App (PWA) with dual backend support:
1. **Node.js + Express + SQLite** (`server.ts`, `server/`)
2. **Cloudflare Workers + D1 + KV** (`worker/`, `wrangler.toml`)

## Complete Project Structure
- `index.html`, `src/` — React 19 + TypeScript + Tailwind CSS v4 frontend (12 pages including Live TV & Video Player with `hls.js` + `dashjs` + `youtube-nocookie.com` embeds, dark/light theme, PWA install, modals)
- `public/` — Web App Manifest (`manifest.json`), vector icon (`icon.svg`), and PWA icons
- `server.ts`, `server/` — Express backend (`db.ts`, `mediaService.ts`, `newsService.ts`, `sportsService.ts`, `rateLimit.ts`)
- `worker/` — Cloudflare Workers edge runtime (`index.ts`, `mediaService.ts`, `newsService.ts`, `sportsService.ts`, `tsconfig.json`)
- `migrations/0001_init.sql` — Shared SQLite / Cloudflare D1 database schema
- `wrangler.toml`, `vite.config.ts`, `tsconfig.json`, `package.json`, `.env.example`

## Local Setup & Installation (Node.js 22+)
```bash
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:3000`.

## Production Build & Run (Node.js)
```bash
npm run build
npm start
```

## Optional API Keys (Server Secrets Only)
Never prefix secret keys with `VITE_`. Add them in `.env` (Node.js), `.dev.vars` (Wrangler dev), or via `wrangler secret put`:
- `YOUTUBE_API_KEY` — YouTube Data API v3 (`eventType=live`) for live video search alongside verified official Live TV channels
- `GNEWS_API_KEY` — GNews API for country-specific news expansion
- `FOOTBALL_DATA_API_KEY` — Football-Data.org v4 for Premier League, La Liga, Serie A, Ligue 1, and UCL standings
- `API_FOOTBALL_KEY` / `API_SPORTS_KEY` — Extended live football & multi-sport stats
- `NEWSAPI_KEY` — Optional supplemental news provider

## Cloudflare Deployment (Workers + D1 + KV)
1. Authenticate Wrangler:
   ```bash
   npx wrangler login
   ```
2. Provision D1 database and KV cache:
   ```bash
   npx wrangler d1 create yoursnwews-db
   npx wrangler kv namespace create CACHE
   ```
   Copy the returned `database_id` and `id` into `wrangler.toml`.
3. Apply database schema migrations:
   ```bash
   npm run cf:db:local
   npm run cf:db:remote
   ```
4. Configure optional API secrets:
   ```bash
   npx wrangler secret put YOUTUBE_API_KEY
   npx wrangler secret put GNEWS_API_KEY
   npx wrangler secret put FOOTBALL_DATA_API_KEY
   ```
5. Build and deploy:
   ```bash
   npm run cf:deploy
   ```

## Automated Verification
```bash
npm run lint
npm run build
```
