import { ExternalLink, Play, Radio, RefreshCw, Search, Tv, Youtube } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  fetchLiveMediaChannels,
  searchYouTubeLiveStreams,
} from '../services/apiClient';
import { safeExternalUrl } from '../services/urlSafety';
import type {
  LiveMediaChannel,
  MediaCategory,
  StreamFormat,
  YouTubeLiveResult,
} from '../types';
import { LiveVideoPlayer } from './LiveVideoPlayer';

interface LiveTVViewProps {
  initialChannelId?: string | null;
  initialYoutubeStream?: YouTubeLiveResult | null;
}

const MEDIA_CATEGORIES: Array<{ id: MediaCategory; label: string }> = [
  { id: 'all', label: 'All Channels' },
  { id: 'international', label: 'International News' },
  { id: 'african', label: 'African News' },
  { id: 'ethiopian', label: 'Ethiopian News' },
  { id: 'sports', label: 'Sports News & TV' },
  { id: 'technology', label: 'Technology News' },
  { id: 'business', label: 'Business News' },
];

export function LiveTVView({ initialChannelId, initialYoutubeStream }: LiveTVViewProps) {
  const [category, setCategory] = useState<MediaCategory>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | StreamFormat>('all');
  const [channels, setChannels] = useState<LiveMediaChannel[]>([]);
  const [activeChannel, setActiveChannel] = useState<LiveMediaChannel | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchedAt, setFetchedAt] = useState('');
  const [ytApiConfigured, setYtApiConfigured] = useState(false);

  const [ytQuery, setYtQuery] = useState('');
  const [ytResults, setYtResults] = useState<YouTubeLiveResult[] | null>(null);
  const [ytSearching, setYtSearching] = useState(false);
  const [ytProvider, setYtProvider] = useState('');

  const buildYoutubeChannel = useCallback((item: YouTubeLiveResult): LiveMediaChannel => ({
    id: `yt_${item.videoId}`,
    name: item.title,
    country: 'Global',
    language: 'Live',
    category: 'international',
    format: 'youtube',
    status: item.status,
    description: `Official YouTube Live broadcast by ${item.channelTitle}.`,
    streamUrl: null,
    embedUrl: item.embedUrl,
    officialUrl: item.watchUrl,
    youtubeVideoId: item.videoId,
    broadcasterName: item.channelTitle,
    isAuthorized: true,
    lastCheckedAt: item.publishedAt,
  }), []);

  const loadChannels = async (force = false) => {
    setLoading(true);
    try {
      const res = await fetchLiveMediaChannels({
        category,
        format: formatFilter,
        force,
      });
      setChannels(res.channels);
      setFetchedAt(res.fetchedAt);
      setYtApiConfigured(res.youtubeApiConfigured);

      setActiveChannel((prev) => {
        if (initialYoutubeStream) {
          return buildYoutubeChannel(initialYoutubeStream);
        }
        if (initialChannelId) {
          const found = res.channels.find((c) => c.id === initialChannelId);
          if (found) return found;
        }
        if (prev && (prev.id.startsWith('yt_') || res.channels.some((c) => c.id === prev.id))) {
          return prev;
        }
        return (
          res.channels.find((c) => c.status === 'live') ||
          res.channels[0] ||
          null
        );
      });
    } catch {
      // keep existing
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialYoutubeStream) {
      setActiveChannel(buildYoutubeChannel(initialYoutubeStream));
    }
  }, [initialYoutubeStream, buildYoutubeChannel]);

  useEffect(() => {
    loadChannels(false);
  }, [category, formatFilter, initialChannelId]);

  const handleYoutubeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ytQuery.trim()) return;
    setYtSearching(true);
    try {
      const res = await searchYouTubeLiveStreams(ytQuery.trim());
      setYtResults(res.items);
      setYtProvider(res.provider);
      setYtApiConfigured(res.apiConfigured);
    } catch {
      // ignore
    } finally {
      setYtSearching(false);
    }
  };

  const playYoutubeResult = (item: YouTubeLiveResult) => {
    setActiveChannel(buildYoutubeChannel(item));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold mb-1">
            <Tv className="w-3.5 h-3.5" />
            <span>Authorized Live Broadcasts</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-950 dark:text-white">
            Live TV, YouTube Live &amp; Broadcaster Streams
          </h1>
          <p className="text-xs font-mono text-stone-500 dark:text-stone-400 mt-1">
            Official HLS/DASH TV, verified YouTube Live embeds, and legal sports broadcasters
            {fetchedAt
              ? ` · Synced ${new Date(fetchedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadChannels(true)}
          disabled={loading}
          className="min-h-[42px] px-4 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-2 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Live Status</span>
        </button>
      </header>

      {/* Active Video Player */}
      <LiveVideoPlayer
        channel={activeChannel}
        onRetryChannel={() => loadChannels(true)}
      />

      {/* YouTube Live Search Bar */}
      <section className="rounded-2xl bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 p-4 space-y-3">
        <form onSubmit={handleYoutubeSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Youtube className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={ytQuery}
              onChange={(e) => setYtQuery(e.target.value)}
              placeholder="Search live YouTube news, Ethiopia TV, Al Jazeera, F1, or sports streams..."
              aria-label="Search YouTube Live videos"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-stone-50 dark:bg-black/30 border border-stone-200 dark:border-white/10 text-sm text-stone-950 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={ytSearching}
            className="min-h-[44px] px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{ytSearching ? 'Searching...' : 'Search YouTube Live'}</span>
          </button>
        </form>

        <p className="text-[11px] font-mono text-stone-500 dark:text-stone-400">
          {ytApiConfigured
            ? 'YouTube Data API v3 active — searches live global YouTube streams in real time.'
            : 'Searching verified official live channels. Add YOUTUBE_API_KEY in server secrets to expand search across all public YouTube Live streams.'}
        </p>

        {ytResults && (
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-stone-500">
              <span>
                {ytProvider} · {ytResults.length} live stream(s)
              </span>
              <button
                type="button"
                onClick={() => setYtResults(null)}
                className="text-rose-600 dark:text-rose-400 font-semibold"
              >
                Clear
              </button>
            </div>
            {ytResults.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ytResults.map((yt) => {
                  const safeThumb = safeExternalUrl(yt.thumbnailUrl);
                  return (
                    <button
                      key={yt.videoId}
                      type="button"
                      onClick={() => playYoutubeResult(yt)}
                      className="text-left p-3 rounded-xl bg-stone-50 dark:bg-white/5 border border-stone-200 dark:border-white/10 hover:border-rose-500/40 flex items-center gap-3"
                    >
                      {safeThumb && (
                        <img
                          src={safeThumb}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-20 h-12 object-cover rounded-lg shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono font-bold uppercase text-rose-500 inline-flex items-center gap-1">
                          <Radio className="w-3 h-3" />
                          <span>{yt.status}</span>
                        </p>
                        <p className="text-xs font-bold text-stone-950 dark:text-white line-clamp-2">
                          {yt.title}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {yt.channelTitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-stone-500">
                No active live streams matched &ldquo;{ytQuery}&rdquo;.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Category & Format Filters */}
      <section className="space-y-3">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {MEDIA_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                category === c.id
                  ? 'bg-rose-600 text-white'
                  : 'bg-white dark:bg-[#131722] border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-300'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All Stream Types' },
              { id: 'hls', label: 'HLS Live TV (.m3u8)' },
              { id: 'youtube', label: 'YouTube Live Embeds' },
              { id: 'broadcaster', label: 'Official Sports Broadcasters' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormatFilter(f.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-mono font-semibold ${
                formatFilter === f.id
                  ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-950'
                  : 'bg-stone-100 dark:bg-white/5 text-stone-600 dark:text-stone-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Channel Grid */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {channels.map((ch) => {
          const isSelected = activeChannel?.id === ch.id;
          return (
            <div
              key={ch.id}
              onClick={() => {
                setActiveChannel(ch);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveChannel(ch);
                }
              }}
              className={`cursor-pointer p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-500'
                  : 'bg-white dark:bg-[#131722] border-stone-200 dark:border-white/10 hover:border-rose-500/40'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span
                    className={`font-bold uppercase inline-flex items-center gap-1.5 ${
                      ch.status === 'live'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : ch.status === 'broadcaster_portal'
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {ch.status === 'live' && <Radio className="w-3.5 h-3.5" />}
                    {ch.status === 'broadcaster_portal'
                      ? 'Official Portal'
                      : ch.status.toUpperCase()}
                  </span>
                  <span className="text-stone-500 dark:text-stone-400 uppercase">
                    {ch.format}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-stone-950 dark:text-white">
                  {ch.name}
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                  {ch.description}
                </p>
              </div>

              <div className="pt-2.5 border-t border-stone-100 dark:border-white/5 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400 truncate">
                  {ch.country} · {ch.language}
                </span>

                {ch.format === 'broadcaster' && safeExternalUrl(ch.officialUrl) ? (
                  <a
                    href={safeExternalUrl(ch.officialUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-sky-600 dark:text-sky-400 inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                  >
                    <span>Watch</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <Play className="w-3.5 h-3.5" />
                    <span>{isSelected ? 'Playing' : 'Watch Live'}</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
