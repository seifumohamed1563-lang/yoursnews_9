import {
  Bell,
  Bookmark,
  Globe,
  Home,
  Info,
  Menu,
  Moon,
  Radio,
  Search,
  Settings,
  Shield,
  Sun,
  Trophy,
  Tv,
  User,
  X,
} from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArticleDetailModal } from './components/ArticleDetailModal';
import { HomeView } from './components/HomeView';
import { MatchDetailModal } from './components/MatchDetailModal';
import { NotificationsSheet } from './components/NotificationsSheet';
import { OfflineIndicator } from './components/OfflineIndicator';

const AboutView = lazy(() =>
  import('./components/AboutView').then((m) => ({ default: m.AboutView }))
);
const AllSportsView = lazy(() =>
  import('./components/AllSportsView').then((m) => ({ default: m.AllSportsView }))
);
const BookmarksView = lazy(() =>
  import('./components/BookmarksView').then((m) => ({ default: m.BookmarksView }))
);
const FootballCenterView = lazy(() =>
  import('./components/FootballCenterView').then((m) => ({ default: m.FootballCenterView }))
);
const LiveTVView = lazy(() =>
  import('./components/LiveTVView').then((m) => ({ default: m.LiveTVView }))
);
const NotificationsView = lazy(() =>
  import('./components/NotificationsView').then((m) => ({ default: m.NotificationsView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const SearchView = lazy(() =>
  import('./components/SearchView').then((m) => ({ default: m.SearchView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const WorldNewsView = lazy(() =>
  import('./components/WorldNewsView').then((m) => ({ default: m.WorldNewsView }))
);
import {
  addFavoriteSport,
  addFavoriteTeam,
  fetchCurrentUser,
  fetchFootball,
  fetchHealth,
  fetchLiveMediaChannels,
  fetchNews,
  fetchReadingHistory,
  fetchSportCenter,
  fetchUserBookmarks,
  fetchUserFavorites,
  recordReadingHistory,
  removeFavoriteSport,
  removeFavoriteTeam,
  removeUserBookmark,
  saveUserBookmark,
  saveUserPreferences,
} from './services/apiClient';
import {
  isNotificationSoundMuted,
  playNotificationChime,
  setNotificationSoundMuted,
} from './services/notificationSound';
import {
  requestBrowserPushPermission,
  triggerBrowserPushNotification,
} from './services/pushNotifications';
import type {
  AppNotification,
  FavoriteSport,
  FavoriteTeam,
  FootballMatch,
  HealthResponse,
  LiveMediaChannel,
  NavPage,
  NewsArticle,
  NewsCategory,
  NewsRegion,
  ReadingHistoryItem,
  SportCenterResponse,
  UserAccount,
  UserPreferences,
  YouTubeLiveResult,
} from './types';

const PREFS_KEY = 'yoursnwews_prefs_v1';
const GUEST_BOOKMARKS_KEY = 'yoursnwews_guest_bookmarks_v1';
const GUEST_TEAMS_KEY = 'yoursnwews_guest_teams_v1';
const GUEST_SPORTS_KEY = 'yoursnwews_guest_sports_v1';
const GUEST_HISTORY_KEY = 'yoursnwews_guest_history_v1';

const DEFAULT_PREFS: UserPreferences = {
  theme: 'dark',
  region: 'all',
  country: 'GLOBAL',
  language: 'en',
  autoRefresh: true,
  notifyBreaking: true,
  notifyMatches: true,
  notifyResults: true,
  notifyArticles: true,
  browserPush: false,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => ({
    ...DEFAULT_PREFS,
    ...loadJson<Partial<UserPreferences>>(PREFS_KEY, {}),
  }));

  const [page, setPage] = useState<NavPage>('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [alertsSheetOpen, setAlertsSheetOpen] = useState(false);

  // Filters & navigation context
  const [region, setRegion] = useState<NewsRegion>(preferences.region);
  const [category, setCategory] = useState<NewsCategory>('all');
  const [country, setCountry] = useState<string>(preferences.country);
  const [language, setLanguage] = useState<string>(preferences.language);
  const [selectedSportSlug, setSelectedSportSlug] = useState('formula-1');
  const [selectedLeagueSlug, setSelectedLeagueSlug] = useState('all');
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [selectedYoutubeStream, setSelectedYoutubeStream] =
    useState<YouTubeLiveResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // News state
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [breaking, setBreaking] = useState<NewsArticle[]>([]);
  const [trending, setTrending] = useState<NewsArticle[]>([]);
  const [newsTotal, setNewsTotal] = useState(0);
  const [newsHasMore, setNewsHasMore] = useState(false);
  const [newsPage, setNewsPage] = useState(1);
  const [newsProvider, setNewsProvider] = useState('Global Trusted Wires');
  const [newsFetchedAt, setNewsFetchedAt] = useState('');
  const [loadingNews, setLoadingNews] = useState(true);
  const [loadingMoreNews, setLoadingMoreNews] = useState(false);

  // Sports & Live Media state
  const [matches, setMatches] = useState<FootballMatch[]>([]);
  const [sportsProvider, setSportsProvider] = useState('BBC Sport Live & OpenLigaDB');
  const [otherSportsHighlight, setOtherSportsHighlight] = useState<SportCenterResponse[]>([]);
  const [liveChannels, setLiveChannels] = useState<LiveMediaChannel[]>([]);
  const [health, setHealth] = useState<HealthResponse | null>(null);

  // Modals
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [activeMatch, setActiveMatch] = useState<FootballMatch | null>(null);

  // User & Personal Library
  const [user, setUser] = useState<UserAccount | null>(null);
  const [bookmarks, setBookmarks] = useState<NewsArticle[]>(() =>
    loadJson<NewsArticle[]>(GUEST_BOOKMARKS_KEY, [])
  );
  const [favoriteTeams, setFavoriteTeams] = useState<FavoriteTeam[]>(() =>
    loadJson<FavoriteTeam[]>(GUEST_TEAMS_KEY, [])
  );
  const [favoriteSports, setFavoriteSports] = useState<FavoriteSport[]>(() =>
    loadJson<FavoriteSport[]>(GUEST_SPORTS_KEY, [])
  );
  const [history, setHistory] = useState<ReadingHistoryItem[]>(() =>
    loadJson<ReadingHistoryItem[]>(GUEST_HISTORY_KEY, [])
  );

  // Notifications
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [soundMuted, setSoundMuted] = useState(() => isNotificationSoundMuted());
  const seenBreakingRef = useRef<Set<string>>(new Set());
  const prevScoresRef = useRef<Map<string, string>>(new Map());

  // Apply Tailwind dark class and sync browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    const isDark = preferences.theme === 'dark';
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0B0D11' : '#fafaf9');
    }
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // ignore
    }
  }, [preferences]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const syncSignedInLibrary = useCallback(async () => {
    try {
      const [bm, fav, hist] = await Promise.all([
        fetchUserBookmarks(),
        fetchUserFavorites(),
        fetchReadingHistory(),
      ]);
      setBookmarks(bm.items);
      setFavoriteTeams(fav.teams);
      setFavoriteSports(fav.sports);
      setHistory(hist.items);
    } catch {
      // keep existing state
    }
  }, []);

  // Bootstrap session + health + sport highlights (Live TV channels load inside loadFeed)
  useEffect(() => {
    fetchHealth().then(setHealth).catch(() => {});
    fetchCurrentUser()
      .then((res) => {
        if (res.user) {
          setUser(res.user);
          syncSignedInLibrary();
        }
      })
      .catch(() => {});
    Promise.all([fetchSportCenter('formula-1'), fetchSportCenter('cricket')])
      .then(setOtherSportsHighlight)
      .catch(() => {});
  }, [syncSignedInLibrary]);

  const pushAlert = useCallback(
    (alert: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
      const entry: AppNotification = {
        ...alert,
        id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 60));
      playNotificationChime(alert.type === 'breaking' ? 'live' : 'activity');
      if (preferences.browserPush) {
        triggerBrowserPushNotification({
          title: alert.title,
          body: alert.body,
          tag: alert.type,
        });
      }
    },
    [preferences.browserPush]
  );

  const loadFeed = useCallback(
    async (opts: { force?: boolean; appendPage?: number } = {}) => {
      const targetPage = opts.appendPage || 1;
      if (targetPage > 1) {
        setLoadingMoreNews(true);
      } else {
        setLoadingNews(true);
      }

      try {
        const [newsData, fbData, mediaData] = await Promise.all([
          fetchNews({
            category,
            region,
            country,
            lang: language,
            page: targetPage,
            limit: 18,
            force: opts.force,
          }),
          targetPage === 1
            ? fetchFootball({ force: opts.force })
            : Promise.resolve(null),
          targetPage === 1
            ? fetchLiveMediaChannels({ force: opts.force }).catch(() => null)
            : Promise.resolve(null),
        ]);

        if (targetPage > 1) {
          setArticles((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...newsData.items.filter((i) => !seen.has(i.id))];
          });
        } else {
          setArticles(newsData.items);
          setBreaking(newsData.breaking);
          setTrending(newsData.trending);
          setNewsProvider(newsData.provider);
          setNewsFetchedAt(newsData.fetchedAt);

          if (seenBreakingRef.current.size === 0) {
            newsData.breaking.forEach((b) => seenBreakingRef.current.add(b.id));
          } else if (preferences.notifyBreaking) {
            for (const b of newsData.breaking.slice(0, 2)) {
              if (!seenBreakingRef.current.has(b.id)) {
                seenBreakingRef.current.add(b.id);
                pushAlert({
                  type: 'breaking',
                  title: `Breaking · ${b.sourceName}`,
                  body: b.title,
                  targetPage: 'world-news',
                });
              }
            }
          }
        }

        setNewsTotal(newsData.total);
        setNewsHasMore(newsData.hasMore);
        setNewsPage(targetPage);

        if (fbData) {
          setMatches(fbData.matches);
          setSportsProvider(fbData.provider);

          if (prevScoresRef.current.size === 0) {
            fbData.matches.forEach((m) =>
              prevScoresRef.current.set(
                m.id,
                `${m.status}:${m.homeTeam.score}-${m.awayTeam.score}`
              )
            );
          } else {
            for (const m of fbData.matches) {
              const sig = `${m.status}:${m.homeTeam.score}-${m.awayTeam.score}`;
              const prevSig = prevScoresRef.current.get(m.id);
              if (prevSig && prevSig !== sig) {
                prevScoresRef.current.set(m.id, sig);
                if (m.status === 'live' && preferences.notifyMatches) {
                  pushAlert({
                    type: 'match',
                    title: `${m.league} Live Score Update`,
                    body: `${m.homeTeam.shortName} ${m.homeTeam.score ?? 0} - ${m.awayTeam.score ?? 0} ${m.awayTeam.shortName}`,
                    targetPage: 'football',
                  });
                } else if (m.status === 'completed' && preferences.notifyResults) {
                  pushAlert({
                    type: 'result',
                    title: `Final Result · ${m.league}`,
                    body: `${m.homeTeam.shortName} ${m.homeTeam.score ?? 0} - ${m.awayTeam.score ?? 0} ${m.awayTeam.shortName}`,
                    targetPage: 'football',
                  });
                }
              }
            }
          }
        }

        if (mediaData) {
          setLiveChannels(mediaData.channels);
        }
      } catch {
        // retain prior state on transient error
      } finally {
        setLoadingNews(false);
        setLoadingMoreNews(false);
      }
    },
    [
      category,
      region,
      country,
      language,
      preferences.notifyBreaking,
      preferences.notifyMatches,
      preferences.notifyResults,
      pushAlert,
    ]
  );

  useEffect(() => {
    loadFeed({ force: false, appendPage: 1 });
  }, [loadFeed]);

  // Auto-refresh interval (60s)
  useEffect(() => {
    if (!preferences.autoRefresh) return;
    const id = window.setInterval(() => {
      loadFeed({ force: true, appendPage: 1 });
    }, 60_000);
    return () => window.clearInterval(id);
  }, [preferences.autoRefresh, loadFeed]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.id)),
    [bookmarks]
  );
  const favoriteTeamIds = useMemo(
    () => new Set(favoriteTeams.map((t) => t.teamId)),
    [favoriteTeams]
  );
  const favoriteSportSlugs = useMemo(
    () => new Set(favoriteSports.map((s) => s.slug)),
    [favoriteSports]
  );

  const handleToggleBookmark = async (article: NewsArticle) => {
    const exists = bookmarkedIds.has(article.id);
    const next = exists
      ? bookmarks.filter((b) => b.id !== article.id)
      : [article, ...bookmarks];
    setBookmarks(next);

    if (user) {
      try {
        if (exists) await removeUserBookmark(article.id);
        else await saveUserBookmark(article);
      } catch {
        // ignore network error
      }
    } else {
      window.localStorage.setItem(GUEST_BOOKMARKS_KEY, JSON.stringify(next));
    }
  };

  const handleToggleFavoriteTeam = async (team: FavoriteTeam) => {
    const exists = favoriteTeamIds.has(team.teamId);
    const next = exists
      ? favoriteTeams.filter((t) => t.teamId !== team.teamId)
      : [team, ...favoriteTeams];
    setFavoriteTeams(next);

    if (user) {
      try {
        if (exists) await removeFavoriteTeam(team.teamId);
        else await addFavoriteTeam(team);
      } catch {
        // ignore
      }
    } else {
      window.localStorage.setItem(GUEST_TEAMS_KEY, JSON.stringify(next));
    }
  };

  const handleToggleFavoriteSport = async (slug: string, name: string) => {
    const exists = favoriteSportSlugs.has(slug);
    const next = exists
      ? favoriteSports.filter((s) => s.slug !== slug)
      : [{ slug, name }, ...favoriteSports];
    setFavoriteSports(next);

    if (user) {
      try {
        if (exists) await removeFavoriteSport(slug);
        else await addFavoriteSport({ slug, name });
      } catch {
        // ignore
      }
    } else {
      window.localStorage.setItem(GUEST_SPORTS_KEY, JSON.stringify(next));
    }
  };

  const handleOpenArticle = async (article: NewsArticle) => {
    setActiveArticle(article);
    const item: ReadingHistoryItem = {
      id: article.id,
      title: article.title,
      url: article.url,
      sourceName: article.sourceName,
      category: article.category,
      readAt: new Date().toISOString(),
    };
    const next = [item, ...history.filter((h) => h.id !== article.id)].slice(0, 50);
    setHistory(next);
    if (user) {
      recordReadingHistory(article).catch(() => {});
    } else {
      window.localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(next));
    }
  };

  const handleUpdatePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      if (patch.region) setRegion(patch.region);
      if (patch.country) setCountry(patch.country);
      if (patch.language) setLanguage(patch.language);
      if (user) {
        saveUserPreferences(next).catch(() => {});
      }
      return next;
    });
  };

  const navigate = (
    target: NavPage,
    opts?: {
      region?: NewsRegion;
      category?: NewsCategory;
      sportSlug?: string;
      leagueSlug?: string;
    }
  ) => {
    if (opts?.region) setRegion(opts.region);
    if (opts?.category) setCategory(opts.category);
    if (opts?.sportSlug) setSelectedSportSlug(opts.sportSlug);
    if (opts?.leagueSlug) setSelectedLeagueSlug(opts.leagueSlug);
    setPage(target);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: Array<{ id: NavPage; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'world-news', label: 'World News', icon: Globe },
    { id: 'live-tv', label: 'Live TV', icon: Tv },
    { id: 'live-sports', label: 'Live Sports', icon: Radio },
    { id: 'football', label: 'Football', icon: Shield },
    { id: 'other-sports', label: 'Other Sports', icon: Trophy },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'about', label: 'About', icon: Info },
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-950 dark:bg-[#0B0D11] dark:text-stone-100 flex flex-col">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B0D11]/95 backdrop-blur-md border-b border-stone-200 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2.5 text-left min-w-0 min-h-[44px]"
            >
              <img src="/icon.svg" alt="" className="w-8 h-8 rounded-lg shrink-0" />
              <span className="font-display text-lg font-bold tracking-tight leading-none text-stone-950 dark:text-white whitespace-nowrap shrink-0">
                YOURSNWEWS
              </span>
            </button>
          </div>

          {/* Desktop Horizontal Primary Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-1"
          >
            {navItems.slice(0, 7).map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-rose-600 text-white'
                      : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Utility Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleUpdatePreferences({
                  theme: preferences.theme === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label="Toggle dark or light theme"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-white/5"
            >
              {preferences.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setAlertsSheetOpen(true)}
              aria-label="Open notifications"
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-white/5"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-rose-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('profile')}
              aria-label="Open user profile"
              className="hidden sm:inline-flex min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-white/10 text-xs font-semibold items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span className="max-w-[110px] truncate">{user ? user.displayName : 'Account'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open all 12 pages menu"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-stone-100 dark:bg-white/5 text-stone-800 dark:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 pt-5 pb-24 xl:pb-10">
        {page === 'home' && (
          <HomeView
            articles={articles}
            breaking={breaking}
            trending={trending}
            matches={matches}
            liveChannels={liveChannels}
            otherSportsHighlight={otherSportsHighlight}
            newsProvider={newsProvider}
            sportsProvider={sportsProvider}
            lastUpdatedIso={newsFetchedAt}
            loading={loadingNews}
            region={region}
            favoriteTeams={favoriteTeams}
            favoriteSports={favoriteSports}
            bookmarkedIds={bookmarkedIds}
            onRefresh={() => loadFeed({ force: true, appendPage: 1 })}
            onNavigate={navigate}
            onQuickSearch={(q) => {
              setSearchQuery(q);
              navigate('search');
            }}
            onToggleBookmark={handleToggleBookmark}
            onOpenArticle={handleOpenArticle}
            onOpenMatch={setActiveMatch}
            onOpenLiveChannel={(channelId) => {
              setSelectedYoutubeStream(null);
              setSelectedChannelId(channelId);
              navigate('live-tv');
            }}
          />
        )}

        <Suspense
          fallback={
            <div className="rounded-2xl p-8 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-center text-sm text-stone-500 dark:text-stone-400">
              Loading section...
            </div>
          }
        >
          {page === 'live-tv' && (
            <LiveTVView
              initialChannelId={selectedChannelId}
              initialYoutubeStream={selectedYoutubeStream}
            />
          )}

          {page === 'world-news' && (
            <WorldNewsView
              articles={articles}
              breaking={breaking}
              trending={trending}
              total={newsTotal}
              hasMore={newsHasMore}
              provider={newsProvider}
              fetchedAt={newsFetchedAt}
              loading={loadingNews}
              loadingMore={loadingMoreNews}
              region={region}
              category={category}
              country={country}
              language={language}
              bookmarkedIds={bookmarkedIds}
              onRegionChange={setRegion}
              onCategoryChange={setCategory}
              onCountryChange={setCountry}
              onLanguageChange={setLanguage}
              onRefresh={() => loadFeed({ force: true, appendPage: 1 })}
              onLoadMore={() => loadFeed({ appendPage: newsPage + 1 })}
              onToggleBookmark={handleToggleBookmark}
              onOpenArticle={handleOpenArticle}
            />
          )}

          {page === 'football' && (
            <FootballCenterView
              initialMatches={matches}
              initialLeagueSlug={selectedLeagueSlug}
              favoriteTeamIds={favoriteTeamIds}
              onToggleFavoriteTeam={handleToggleFavoriteTeam}
              onOpenMatch={setActiveMatch}
            />
          )}

          {(page === 'live-sports' || page === 'other-sports') && (
            <AllSportsView
              mode={page}
              selectedSportSlug={selectedSportSlug}
              favoriteSportSlugs={favoriteSportSlugs}
              favoriteTeamIds={favoriteTeamIds}
              onSelectSport={setSelectedSportSlug}
              onToggleFavoriteSport={handleToggleFavoriteSport}
              onToggleFavoriteTeam={handleToggleFavoriteTeam}
              onOpenMatch={setActiveMatch}
              onOpenLiveChannel={(channelId) => {
                setSelectedYoutubeStream(null);
                setSelectedChannelId(channelId);
                navigate('live-tv');
              }}
            />
          )}

          {page === 'search' && (
            <SearchView
              initialQuery={searchQuery}
              country={country}
              language={language}
              bookmarkedIds={bookmarkedIds}
              favoriteTeamIds={favoriteTeamIds}
              onToggleBookmark={handleToggleBookmark}
              onToggleFavoriteTeam={handleToggleFavoriteTeam}
              onOpenArticle={handleOpenArticle}
              onOpenMatch={setActiveMatch}
              onOpenLiveChannel={(channelId) => {
                setSelectedYoutubeStream(null);
                setSelectedChannelId(channelId);
                navigate('live-tv');
              }}
              onOpenYouTubeStream={(yt) => {
                setSelectedChannelId(null);
                setSelectedYoutubeStream(yt);
                navigate('live-tv');
              }}
              onNavigate={navigate}
            />
          )}

          {page === 'bookmarks' && (
            <BookmarksView
              bookmarks={bookmarks}
              favoriteTeams={favoriteTeams}
              favoriteSports={favoriteSports}
              isSignedIn={Boolean(user)}
              onToggleBookmark={handleToggleBookmark}
              onRemoveTeam={handleToggleFavoriteTeam}
              onRemoveSport={(sp) => handleToggleFavoriteSport(sp.slug, sp.name)}
              onOpenArticle={handleOpenArticle}
              onNavigate={navigate}
            />
          )}

          {page === 'notifications' && (
            <NotificationsView
              notifications={notifications}
              preferences={preferences}
              soundMuted={soundMuted}
              onToggleSound={() => {
                const next = !soundMuted;
                setSoundMuted(next);
                setNotificationSoundMuted(next);
              }}
              onEnablePush={async () => {
                const status = await requestBrowserPushPermission();
                if (status === 'granted') {
                  handleUpdatePreferences({ browserPush: true });
                }
              }}
              onTogglePref={(key) =>
                handleUpdatePreferences({ [key]: !preferences[key] })
              }
              onMarkAllRead={() =>
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
              }
              onClearAll={() => setNotifications([])}
              onOpenTarget={(target) => {
                if (target) navigate(target);
              }}
            />
          )}

          {page === 'profile' && (
            <ProfileView
              user={user}
              bookmarks={bookmarks}
              favoriteTeams={favoriteTeams}
              favoriteSports={favoriteSports}
              history={history}
              onAuthSuccess={(acc) => {
                setUser(acc);
                syncSignedInLibrary();
              }}
              onLoggedOut={() => {
                setUser(null);
                setBookmarks(loadJson<NewsArticle[]>(GUEST_BOOKMARKS_KEY, []));
                setFavoriteTeams(loadJson<FavoriteTeam[]>(GUEST_TEAMS_KEY, []));
                setFavoriteSports(loadJson<FavoriteSport[]>(GUEST_SPORTS_KEY, []));
                setHistory(loadJson<ReadingHistoryItem[]>(GUEST_HISTORY_KEY, []));
              }}
              onNavigate={navigate}
            />
          )}

          {page === 'settings' && (
            <SettingsView
              preferences={preferences}
              health={health}
              isSignedIn={Boolean(user)}
              onUpdatePreferences={handleUpdatePreferences}
            />
          )}

          {page === 'about' && <AboutView />}
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="xl:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0B0D11]/95 backdrop-blur-md border-t border-stone-200 dark:border-white/10 pb-safe"
      >
        <div className="grid grid-cols-5">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              { id: 'world-news', label: 'News', icon: Globe },
              { id: 'live-tv', label: 'Live TV', icon: Tv },
              { id: 'football', label: 'Football', icon: Shield },
              { id: 'search', label: 'Search', icon: Search },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap ${
                  active
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Full 11-Page Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="YOURSNWEWS directory"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs h-full bg-white dark:bg-[#121620] border-l border-stone-200 dark:border-white/10 p-5 flex flex-col justify-between overflow-y-auto"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="font-display text-lg font-bold text-stone-950 dark:text-white">
                  YOURSNWEWS
                </p>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-stone-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = page === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-rose-600 text-white'
                          : 'text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/5'
                      }`}
                    >
                      <span className="inline-flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'notifications' && unreadCount > 0 && (
                        <span className="text-xs font-mono font-bold tabular-nums px-1.5 py-0.5 rounded-md bg-white/15">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-stone-200 dark:border-white/10 space-y-2">
              <a
                href="/api/download/yoursnwews.zip"
                download="YOURSNWEWS.zip"
                className="w-full min-h-[44px] rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold flex items-center justify-center"
              >
                Download YOURSNWEWS.zip
              </a>
            </div>
          </div>
        </div>
      )}

      <NotificationsSheet
        open={alertsSheetOpen}
        notifications={notifications}
        onClose={() => setAlertsSheetOpen(false)}
        onOpenFullPage={() => navigate('notifications')}
        onOpenTarget={(target) => {
          if (target) navigate(target);
        }}
      />

      <ArticleDetailModal
        article={activeArticle}
        isBookmarked={activeArticle ? bookmarkedIds.has(activeArticle.id) : false}
        onClose={() => setActiveArticle(null)}
        onToggleBookmark={handleToggleBookmark}
      />

      <MatchDetailModal
        match={activeMatch}
        allMatches={matches}
        favoriteTeamIds={favoriteTeamIds}
        onToggleFavoriteTeam={handleToggleFavoriteTeam}
        onClose={() => setActiveMatch(null)}
      />

      <OfflineIndicator />
    </div>
  );
}
