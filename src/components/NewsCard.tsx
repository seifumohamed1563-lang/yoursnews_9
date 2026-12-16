import { Bookmark, Clock, ExternalLink, Newspaper, Radio, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NEWS_REGIONS } from '../data/options';
import { safeExternalUrl } from '../services/urlSafety';
import type { NewsArticle } from '../types';

interface NewsCardProps {
  article: NewsArticle;
  variant?: 'hero' | 'standard' | 'compact';
  isBookmarked: boolean;
  onToggleBookmark: (article: NewsArticle) => void;
  onOpenArticle: (article: NewsArticle) => void;
}

export function formatRelativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return 'Just now';
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function NewsCard({
  article,
  variant = 'standard',
  isBookmarked,
  onToggleBookmark,
  onOpenArticle,
}: NewsCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setCopied(false);
  }, [article.id]);

  const safeUrl = safeExternalUrl(article.url);
  const safeImg = safeExternalUrl(article.imageUrl);

  const regionLabel =
    NEWS_REGIONS.find((r) => r.id === article.region)?.label || article.region;

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareTarget = safeUrl || window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          text: article.summary,
          url: shareTarget,
        });
        return;
      }
      await navigator.clipboard.writeText(shareTarget);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignored
    }
  };

  if (variant === 'compact') {
    return (
      <div
        onClick={() => onOpenArticle(article)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenArticle(article);
          }
        }}
        className="group flex items-start justify-between gap-3 py-3.5 border-b border-stone-200 dark:border-white/10 last:border-b-0 cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-mono text-stone-500 dark:text-stone-400">
            <span className="font-semibold text-rose-600 dark:text-rose-400 truncate">
              {article.sourceName}
            </span>
            <span>·</span>
            <span>{formatRelativeTime(article.publishedAt)}</span>
          </div>
          <h4 className="text-sm font-semibold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors line-clamp-2">
            {article.title}
          </h4>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(article);
          }}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Save article'}
          className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-stone-400 hover:text-rose-600 dark:hover:text-rose-400"
        >
          <Bookmark
            className={`w-4 h-4 ${
              isBookmarked ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400' : ''
            }`}
          />
        </button>
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <article
        onClick={() => onOpenArticle(article)}
        className="group cursor-pointer rounded-3xl overflow-hidden bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 shadow-sm hover:border-rose-500/40 transition-all"
      >
        <div className="grid md:grid-cols-12">
          <div className="md:col-span-7 relative bg-stone-900 min-h-[220px] sm:min-h-[280px]">
            {safeImg && !imgFailed ? (
              <img
                src={safeImg}
                alt={article.title}
                loading="eager"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-stone-900 via-[#151925] to-rose-950/60 p-8">
                <Newspaper className="w-14 h-14 text-white/25" />
              </div>
            )}
          </div>

          <div className="md:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                {article.isBreaking && (
                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold uppercase tracking-wider whitespace-nowrap">
                    <Radio className="w-3.5 h-3.5" />
                    Breaking
                  </span>
                )}
                <span className="text-stone-600 dark:text-stone-300 font-semibold">
                  {article.sourceName}
                </span>
                <span className="text-stone-400">·</span>
                <span className="text-stone-500 dark:text-stone-400 capitalize">
                  {regionLabel}
                </span>
              </div>

              <h3 className="font-display text-xl sm:text-2xl font-bold leading-tight text-stone-950 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                {article.title}
              </h3>

              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300 line-clamp-4">
                {article.summary}
              </p>
            </div>

            <div className="pt-3 border-t border-stone-200 dark:border-white/10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-stone-500 dark:text-stone-400">
                <Clock className="w-3.5 h-3.5" />
                {formatRelativeTime(article.publishedAt)}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleBookmark(article);
                  }}
                  aria-label={isBookmarked ? 'Remove saved article' : 'Save article'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400"
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      isBookmarked ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400' : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share article"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Open original article at ${article.sourceName}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={() => onOpenArticle(article)}
      className="group cursor-pointer flex flex-col justify-between rounded-2xl overflow-hidden bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 hover:border-rose-500/40 transition-colors"
    >
      <div>
        <div className="relative aspect-[16/9] bg-stone-100 dark:bg-black/40 overflow-hidden">
          {safeImg && !imgFailed ? (
            <img
              src={safeImg}
              alt={article.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-stone-200 to-stone-300 dark:from-[#171C28] dark:to-[#0F131D]">
              <Newspaper className="w-9 h-9 text-stone-400 dark:text-white/20" />
            </div>
          )}
        </div>

        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
            <span className="font-semibold text-rose-600 dark:text-rose-400 truncate">
              {article.sourceName}
            </span>
            <span className="text-stone-500 dark:text-stone-400 capitalize shrink-0">
              {article.category}
            </span>
          </div>

          <h3 className="font-display text-base sm:text-lg font-bold leading-snug text-stone-950 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors line-clamp-3">
            {article.title}
          </h3>

          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-2">
            {article.summary}
          </p>
        </div>
      </div>

      <div className="px-4 py-2.5 border-t border-stone-100 dark:border-white/5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
          {regionLabel} · {formatRelativeTime(article.publishedAt)}
        </span>

        <div className="flex items-center gap-0.5">
          {copied && (
            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 mr-1">
              Copied
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark(article);
            }}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Save article'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-400 hover:text-rose-600 dark:hover:text-rose-400"
          >
            <Bookmark
              className={`w-4 h-4 ${
                isBookmarked ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400' : ''
              }`}
            />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share article"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-stone-400 hover:text-stone-900 dark:hover:text-white"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
