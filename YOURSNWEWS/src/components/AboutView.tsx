import { Cloud, Database, Download, Globe, ShieldCheck, Trophy } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export function AboutView() {
  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold">
          <Globe className="w-3.5 h-3.5" />
          <span>About YOURSNWEWS</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
          YOURSNWEWS — The World. Live. In One Place.
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 max-w-3xl leading-relaxed">
          YOURSNWEWS unifies real-time international journalism across 11 global regions and 13 topic desks with live football coverage and 21 dedicated sports hubs in an Android-first Progressive Web App.
        </p>
      </header>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 space-y-2">
          <Globe className="w-5 h-5 text-rose-500" />
          <h2 className="text-sm font-bold text-stone-950 dark:text-white">
            11 Global Regions
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Ethiopia, East/West/North/Southern Africa, Europe, Asia, Middle East, North &amp; South America, and Oceania.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 space-y-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h2 className="text-sm font-bold text-stone-950 dark:text-white">
            21 Sports Centers
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Football leagues, Cricket, Formula 1, Baseball, Ice Hockey, Basketball, Tennis, Athletics, Boxing, Esports, and more.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 space-y-2">
          <Cloud className="w-5 h-5 text-sky-500" />
          <h2 className="text-sm font-bold text-stone-950 dark:text-white">
            Cloudflare Ready
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Ships with <code className="font-mono">wrangler.toml</code>, Workers API, KV cache bindings, and D1 SQLite migrations.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 space-y-2">
          <ShieldCheck className="w-5 h-5 text-emerald-500" />
          <h2 className="text-sm font-bold text-stone-950 dark:text-white">
            Zero Fake Data
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Every headline and live score is fetched from verified public feeds or configured API keys—never fabricated.
          </p>
        </div>
      </div>

      <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-rose-500" />
          <h2 className="font-display text-lg font-bold text-stone-950 dark:text-white">
            Optional API Keys &amp; Cloudflare Deployment
          </h2>
        </div>

        <div className="text-xs leading-relaxed text-stone-600 dark:text-stone-300 space-y-2">
          <p>
            Out of the box, YOURSNWEWS streams live global RSS feeds (BBC, NYTimes, Al Jazeera, France 24, Deutsche Welle), live football (BBC Sport Live &amp; OpenLigaDB), Bundesliga standings, F1 results (Jolpica), MLB Baseball, and NHL Ice Hockey with zero keys required.
          </p>
          <p>
            For expanded country-specific GNews search, Premier League/La Liga/Serie A/UCL standings tables, or Ethiopian Premier League live stats, add <code className="font-mono">GNEWS_API_KEY</code>, <code className="font-mono">FOOTBALL_DATA_API_KEY</code>, or <code className="font-mono">API_FOOTBALL_KEY</code> as server environment secrets (never in <code className="font-mono">VITE_</code> client variables).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <PWAInstallButton />
          <a
            href="/api/download/yoursnwews.zip"
            download="YOURSNWEWS.zip"
            className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download YOURSNWEWS.zip</span>
          </a>
        </div>
      </section>
    </div>
  );
}
