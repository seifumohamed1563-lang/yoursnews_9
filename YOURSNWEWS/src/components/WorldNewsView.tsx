import { Filter, Globe, RefreshCw, Search } from 'lucide-react';
import { useState } from 'react';
import {
  COUNTRY_OPTIONS,
  LANGUAGE_OPTIONS,
  NEWS_CATEGORIES,
  NEWS_REGIONS,
} from '../data/options';
import type { NewsArticle, NewsCategory, NewsRegion } from '../types';
import { NewsCard } from './NewsCard';

interface WorldNewsViewProps {
  articles: NewsArticle[];
  breaking: NewsArticle[];
  trending: NewsArticle[];
  total: number;
  hasMore: boolean;
  provider: string;
  fetchedAt: string;
  loading: boolean;
  loadingMore: boolean;
  region: NewsRegion;
  category: NewsCategory;
  country: string;
  language: string;
  bookmarkedIds: Set<string>;
  onRegionChange: (region: NewsRegion) => void;
  onCategoryChange: (cat: NewsCategory) => void;
  onCountryChange: (country: string) => void;
  onLanguageChange: (lang: string) => void;
  onRefresh: () => void;
  onLoadMore: () => void;
  onToggleBookmark: (article: NewsArticle) => void;
  onOpenArticle: (article: NewsArticle) => void;
}

export function WorldNewsView({
  articles,
  breaking,
  trending,
  total,
  hasMore,
  provider,
  fetchedAt,
  loading,
  loadingMore,
  region,
  category,
  country,
  language,
  bookmarkedIds,
  onRegionChange,
  onCategoryChange,
  onCountryChange,
  onLanguageChange,
  onRefresh,
  onLoadMore,
  onToggleBookmark,
  onOpenArticle,
}: WorldNewsViewProps) {
  const [feedTab, setFeedTab] = useState<'latest' | 'breaking' | 'trending'>('latest');
  const [keyword, setKeyword] = useState('');

  const baseList =
    feedTab === 'breaking'
      ? breaking
      : feedTab === 'trending'
      ? trending
      : articles;

  const qLower = keyword.trim().toLowerCase();
  const visibleArticles = qLower
    ? baseList.filter((a) =>
        `${a.title} ${a.summary} ${a.sourceName} ${a.region} ${a.category}`
          .toLowerCase()
          .includes(qLower)
      )
    : baseList;

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold mb-1">
            <Globe className="w-3.5 h-3.5" />
            <span>Global News Desk</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
            World News &amp; Regional Bureaus
          </h1>
          <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-1">
            {provider} · {total} stories indexed · Last update{' '}
            {fetchedAt
              ? new Date(fetchedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })
              : '—'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="min-h-[44px] px-4 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-950 text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Feeds</span>
        </button>
      </header>

      {/* Feed Mode + Filter Bar */}
      <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-white/5 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
            {(
              [
                { id: 'latest', label: 'Latest Feed' },
                { id: 'breaking', label: `Breaking (${breaking.length})` },
                { id: 'trending', label: 'Trending' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFeedTab(t.id)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  feedTab === t.id
                    ? 'bg-rose-600 text-white'
                    : 'text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Filter visible headlines..."
                aria-label="Filter visible news"
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-xs text-stone-900 dark:text-white"
              />
            </div>

            <select
              value={country}
              onChange={(e) => onCountryChange(e.target.value)}
              aria-label="Select country"
              className="min-h-[40px] px-3 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-xs text-stone-900 dark:text-white"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              aria-label="Select language"
              className="min-h-[40px] px-3 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-xs text-stone-900 dark:text-white"
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 11 Regions */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">
            <Filter className="w-3 h-3" />
            <span>Regions</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {NEWS_REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onRegionChange(r.id)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  region === r.id
                    ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-950'
                    : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-white/10'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* 13 Categories */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Categories
          </span>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {NEWS_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setFeedTab('latest');
                  onCategoryChange(c.id);
                }}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  category === c.id
                    ? 'bg-rose-600 text-white'
                    : 'bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-white/10'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Articles Grid */}
      {visibleArticles.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleArticles.map((art) => (
            <NewsCard
              key={art.id}
              article={art}
              isBookmarked={bookmarkedIds.has(art.id)}
              onToggleBookmark={onToggleBookmark}
              onOpenArticle={onOpenArticle}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl p-8 bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-center space-y-2">
          <p className="text-sm font-semibold text-stone-900 dark:text-white">
            {loading
              ? 'Loading verified global stories...'
              : 'No stories matched this region/category combination right now.'}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Try switching Region to All Regions or Category to All Stories to inspect the full live stream.
          </p>
        </div>
      )}

      {/* Pagination Load More */}
      {feedTab === 'latest' && hasMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="min-h-[44px] px-6 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-950 text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loadingMore ? 'Loading more stories...' : 'Load More Stories'}
          </button>
        </div>
      )}
    </div>
  );
}
