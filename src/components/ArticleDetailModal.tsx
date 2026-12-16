import { Bookmark, Clock, ExternalLink, Globe, Share2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NEWS_REGIONS } from '../data/options';
import { safeExternalUrl } from '../services/urlSafety';
import type { NewsArticle } from '../types';

interface ArticleDetailModalProps {
  article: NewsArticle | null;
  isBookmarked: boolean;
  onClose: () => void;
  onToggleBookmark: (article: NewsArticle) => void;
}

export function ArticleDetailModal({
  article,
  isBookmarked,
  onClose,
  onToggleBookmark,
}: ArticleDetailModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setCopied(false);
  }, [article?.id]);

  useEffect(() => {
    if (!article) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, onClose]);

  if (!article) return null;

  const safeUrl = safeExternalUrl(article.url);
  const safeImg = safeExternalUrl(article.imageUrl);
  const regionLabel =
    NEWS_REGIONS.find((r) => r.id === article.region)?.label || article.region;

  const handleShare = async () => {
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
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // user cancelled
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
    >
      <article
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#121620] border border-stone-200 dark:border-white/15 shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3.5 bg-white/95 dark:bg-[#121620]/95 backdrop-blur-md border-b border-stone-200 dark:border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold truncate">
              {article.sourceName}
            </span>
            <span className="text-stone-400 dark:text-stone-600">·</span>
            <span className="text-xs text-stone-500 dark:text-stone-400 capitalize truncate">
              {article.category}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article details"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-stone-600 hover:text-stone-950 dark:text-stone-400 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          {safeImg && !imgFailed && (
            <div className="overflow-hidden rounded-2xl bg-stone-100 dark:bg-black/40 aspect-[16/9]">
              <img
                src={safeImg}
                alt={article.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-stone-500 dark:text-stone-400">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              {regionLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {new Date(article.publishedAt).toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-stone-950 dark:text-white">
            {article.title}
          </h2>

          <p className="text-base leading-relaxed text-stone-700 dark:text-stone-300 whitespace-pre-line">
            {article.content && article.content.length > article.summary.length
              ? article.content
              : article.summary}
          </p>

          <div className="pt-4 border-t border-stone-200 dark:border-white/10 flex flex-wrap items-center gap-3">
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[200px] min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Read Full Report at {article.sourceName}</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            )}

            <button
              type="button"
              onClick={() => onToggleBookmark(article)}
              className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                isBookmarked
                  ? 'border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                  : 'border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-white/5 text-stone-800 dark:text-stone-200'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-white/5 text-stone-800 dark:text-stone-200 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>{copied ? 'Link Copied' : 'Share'}</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
