export type MediaCategory =
  | 'all'
  | 'international'
  | 'african'
  | 'ethiopian'
  | 'sports'
  | 'technology'
  | 'business';

export type StreamFormat = 'hls' | 'dash' | 'youtube' | 'broadcaster';

export type StreamStatus = 'live' | 'upcoming' | 'finished' | 'broadcaster_portal';

export interface LiveMediaChannel {
  id: string;
  name: string;
  country: string;
  language: string;
  category: Exclude<MediaCategory, 'all'>;
  format: StreamFormat;
  status: StreamStatus;
  description: string;
  streamUrl: string | null;
  embedUrl: string | null;
  officialUrl: string;
  youtubeChannelUrl?: string;
  youtubeVideoId?: string | null;
  broadcasterName: string;
  sport?: string;
  isAuthorized: true;
  lastCheckedAt: string;
}

export interface MediaChannelsResponse {
  channels: LiveMediaChannel[];
  youtubeApiConfigured: boolean;
  counts: {
    live: number;
    upcoming: number;
    broadcaster: number;
  };
  fetchedAt: string;
}

interface ChannelSeed {
  id: string;
  name: string;
  country: string;
  language: string;
  category: Exclude<MediaCategory, 'all'>;
  format: StreamFormat;
  description: string;
  hlsUrl?: string;
  dashUrl?: string;
  youtubeLiveUrl?: string;
  officialUrl: string;
  broadcasterName: string;
  sport?: string;
}

const CHANNEL_SEEDS: ChannelSeed[] = [
  // --- International News (Verified Official HLS & YouTube Live) ---
  {
    id: 'ch_dw_en_hls',
    name: 'DW News (English)',
    country: 'Germany / Global',
    language: 'English',
    category: 'international',
    format: 'hls',
    description: '24/7 international news and analysis from Deutsche Welle.',
    hlsUrl: 'https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8',
    officialUrl: 'https://www.dw.com/en/live-tv/channel-english',
    broadcasterName: 'Deutsche Welle',
  },
  {
    id: 'ch_cbs_news_hls',
    name: 'CBS News 24/7',
    country: 'United States / Global',
    language: 'English',
    category: 'international',
    format: 'hls',
    description: 'Continuous live breaking news coverage from CBS News.',
    hlsUrl: 'https://cbsn-us.cbsnstream.cbsnews.com/out/v1/55a8648e8f134e82a470f83d562deeca/master.m3u8',
    officialUrl: 'https://www.cbsnews.com/live/',
    broadcasterName: 'CBS News',
  },
  {
    id: 'ch_aja_hls',
    name: 'Al Jazeera Arabic Live',
    country: 'Qatar / Middle East',
    language: 'Arabic',
    category: 'international',
    format: 'hls',
    description: 'Official Al Jazeera Arabic 24-hour live news broadcast.',
    hlsUrl: 'https://live-hls-web-aja.getaj.net/AJA/index.m3u8',
    officialUrl: 'https://www.aljazeera.net/live',
    broadcasterName: 'Al Jazeera Media Network',
  },
  {
    id: 'ch_aje_yt',
    name: 'Al Jazeera English',
    country: 'Global',
    language: 'English',
    category: 'international',
    format: 'youtube',
    description: 'Official Al Jazeera English live YouTube broadcast.',
    youtubeLiveUrl: 'https://www.youtube.com/@aljazeeraenglish/live',
    officialUrl: 'https://www.aljazeera.com/live',
    broadcasterName: 'Al Jazeera English',
  },
  {
    id: 'ch_france24_yt',
    name: 'France 24 English',
    country: 'France / Global',
    language: 'English',
    category: 'international',
    format: 'youtube',
    description: 'International news and current affairs from France 24 Paris.',
    youtubeLiveUrl: 'https://www.youtube.com/c/FRANCE24English/live',
    officialUrl: 'https://www.france24.com/en/live',
    broadcasterName: 'France 24',
  },
  {
    id: 'ch_skynews_yt',
    name: 'Sky News Live',
    country: 'United Kingdom',
    language: 'English',
    category: 'international',
    format: 'youtube',
    description: 'Official UK & global breaking news livestream from Sky News.',
    youtubeLiveUrl: 'https://www.youtube.com/@SkyNews/live',
    officialUrl: 'https://news.sky.com/watch-live',
    broadcasterName: 'Sky News',
  },
  {
    id: 'ch_dw_es_hls',
    name: 'DW Español',
    country: 'Germany / Latin America',
    language: 'Spanish',
    category: 'international',
    format: 'hls',
    description: 'Official Deutsche Welle Spanish-language live television feed.',
    hlsUrl: 'https://dwamdstream104.akamaized.net/hls/live/2015530/dwstream104/index.m3u8',
    officialUrl: 'https://www.dw.com/es/tv/en-vivo/s-100837',
    broadcasterName: 'Deutsche Welle',
  },
  {
    id: 'ch_cgtn_hls',
    name: 'CGTN Global',
    country: 'Asia / Global',
    language: 'English',
    category: 'international',
    format: 'hls',
    description: 'Official CGTN English international television stream.',
    hlsUrl: 'https://news.cgtn.com/resource/live/english/cgtn-news.m3u8',
    officialUrl: 'https://www.cgtn.com/tv',
    broadcasterName: 'CGTN',
  },

  // --- African News ---
  {
    id: 'ch_africanews_yt',
    name: 'Africanews Live',
    country: 'Pan-African',
    language: 'English',
    category: 'african',
    format: 'youtube',
    description: 'Pan-African newsroom delivering continuous continental coverage.',
    youtubeLiveUrl: 'https://www.youtube.com/@africanews/live',
    officialUrl: 'https://www.africanews.com/live/',
    broadcasterName: 'Africanews',
  },
  {
    id: 'ch_channelstv_yt',
    name: 'Channels Television',
    country: 'Nigeria / West Africa',
    language: 'English',
    category: 'african',
    format: 'youtube',
    description: 'Live West African & Nigerian news broadcast from Channels TV.',
    youtubeLiveUrl: 'https://www.youtube.com/@channelstelevision/live',
    officialUrl: 'https://www.channelstv.com/live/',
    broadcasterName: 'Channels TV',
  },
  {
    id: 'ch_citizentv_yt',
    name: 'Citizen TV Kenya',
    country: 'Kenya / East Africa',
    language: 'English / Swahili',
    category: 'african',
    format: 'youtube',
    description: 'East African news and live parliamentary/current affairs stream.',
    youtubeLiveUrl: 'https://www.youtube.com/@citizentvkenya/live',
    officialUrl: 'https://citizen.digital/tv',
    broadcasterName: 'Royal Media Services',
  },

  // --- Ethiopian News ---
  {
    id: 'ch_fana_yt',
    name: 'Fana Television (FBC)',
    country: 'Ethiopia',
    language: 'Amharic / Afaan Oromo',
    category: 'ethiopian',
    format: 'youtube',
    description: 'Official Fana Broadcasting Corporate live television stream from Addis Ababa.',
    youtubeLiveUrl: 'https://www.youtube.com/c/FanaBroadcastingCorporate/live',
    officialUrl: 'https://www.fanabc.com/',
    broadcasterName: 'Fana Broadcasting Corporate',
  },
  {
    id: 'ch_ebc_yt',
    name: 'Ethiopian Broadcasting Corp (EBC)',
    country: 'Ethiopia',
    language: 'Amharic / English',
    category: 'ethiopian',
    format: 'youtube',
    description: 'Official EBC national live television stream from Ethiopia.',
    youtubeLiveUrl: 'https://www.youtube.com/c/EBCworld/live',
    officialUrl: 'https://www.ebc.et/',
    broadcasterName: 'EBC Ethiopia',
  },
  {
    id: 'ch_ebs_yt',
    name: 'EBS TV Worldwide',
    country: 'Ethiopia',
    language: 'Amharic',
    category: 'ethiopian',
    format: 'youtube',
    description: 'Official Ethiopian Broadcasting Service live international channel.',
    youtubeLiveUrl: 'https://www.youtube.com/@EBSTVWorldwide/live',
    officialUrl: 'https://ebstv.tv/',
    broadcasterName: 'EBS TV',
  },

  // --- Business News ---
  {
    id: 'ch_bloomberg_hls',
    name: 'Bloomberg Television Live',
    country: 'Global Markets',
    language: 'English',
    category: 'business',
    format: 'hls',
    description: 'Live global financial markets, equities, central banks, and business news.',
    hlsUrl: 'https://www.bloomberg.com/media-manifest/streams/us.m3u8',
    officialUrl: 'https://www.bloomberg.com/live',
    broadcasterName: 'Bloomberg Media',
  },
  {
    id: 'ch_yahoofinance_yt',
    name: 'Yahoo Finance Live',
    country: 'United States / Markets',
    language: 'English',
    category: 'business',
    format: 'youtube',
    description: 'Live market open/close coverage, earnings calls, and economic interviews.',
    youtubeLiveUrl: 'https://www.youtube.com/@YahooFinance/live',
    officialUrl: 'https://finance.yahoo.com/live/',
    broadcasterName: 'Yahoo Finance',
  },
  {
    id: 'ch_cnbc_yt',
    name: 'CNBC Television',
    country: 'United States / Global',
    language: 'English',
    category: 'business',
    format: 'youtube',
    description: 'Official CNBC market clips and live business coverage when on air.',
    youtubeLiveUrl: 'https://www.youtube.com/@CNBCtelevision/live',
    officialUrl: 'https://www.cnbc.com/live-tv/',
    broadcasterName: 'CNBC',
  },

  // --- Technology News ---
  {
    id: 'ch_nasa_yt',
    name: 'NASA Live (Space & Aerospace Tech)',
    country: 'Global',
    language: 'English',
    category: 'technology',
    format: 'youtube',
    description: 'Official NASA livestream covering ISS views, rocket launches, and space technology.',
    youtubeLiveUrl: 'https://www.youtube.com/@NASA/live',
    officialUrl: 'https://plus.nasa.gov/',
    broadcasterName: 'NASA',
  },
  {
    id: 'ch_twit_yt',
    name: 'TWiT Tech Broadcast Network',
    country: 'United States / Global',
    language: 'English',
    category: 'technology',
    format: 'youtube',
    description: 'Live technology commentary, cybersecurity, AI, and developer news broadcasts.',
    youtubeLiveUrl: 'https://www.youtube.com/@TWiT/live',
    officialUrl: 'https://twit.tv/live',
    broadcasterName: 'TWiT Network',
  },

  // --- Sports News & Official Broadcaster Legal Portals ---
  {
    id: 'ch_cbssports_yt',
    name: 'CBS Sports HQ',
    country: 'United States / Global',
    language: 'English',
    category: 'sports',
    format: 'youtube',
    description: 'Official CBS Sports news, highlights, and live analysis channel.',
    youtubeLiveUrl: 'https://www.youtube.com/@CBSSports/live',
    officialUrl: 'https://www.cbssports.com/live/',
    broadcasterName: 'CBS Sports',
    sport: 'Multi-Sport',
  },
  {
    id: 'ch_olympics_yt',
    name: 'Olympics Live Channel',
    country: 'International',
    language: 'English',
    category: 'sports',
    format: 'youtube',
    description: 'Official International Olympic Committee live events & replays.',
    youtubeLiveUrl: 'https://www.youtube.com/@Olympics/live',
    officialUrl: 'https://olympics.com/en/live/',
    broadcasterName: 'Olympics.com',
    sport: 'Athletics & Olympic Sports',
  },
  {
    id: 'ch_fifaplus_portal',
    name: 'FIFA+ Live Football Portal',
    country: 'Global',
    language: 'Multi-Language',
    category: 'sports',
    format: 'broadcaster',
    description: 'Official authorized FIFA+ streaming hub for international football matches & tournaments.',
    officialUrl: 'https://www.plus.fifa.com/',
    broadcasterName: 'FIFA+',
    sport: 'Football',
  },
  {
    id: 'ch_caftv_portal',
    name: 'CAF TV Official African Football',
    country: 'Africa',
    language: 'English / French',
    category: 'sports',
    format: 'broadcaster',
    description: 'Official Confederation of African Football broadcasts, AFCON & CAF Champions League.',
    officialUrl: 'https://www.youtube.com/@CAF_TV/streams',
    broadcasterName: 'CAF Official',
    sport: 'Football',
  },
  {
    id: 'ch_bbcsport_portal',
    name: 'BBC Sport Live Watch',
    country: 'United Kingdom',
    language: 'English',
    category: 'sports',
    format: 'broadcaster',
    description: 'Official BBC Sport broadcaster streams for football, tennis, rugby, cricket & athletics.',
    officialUrl: 'https://www.bbc.com/sport',
    broadcasterName: 'BBC Sport',
    sport: 'Football & Multi-Sport',
  },
  {
    id: 'ch_f1tv_portal',
    name: 'F1 TV Official Stream',
    country: 'Global',
    language: 'English',
    category: 'sports',
    format: 'broadcaster',
    description: 'Official Formula 1 authorized live timing, onboard cameras & race broadcasts.',
    officialUrl: 'https://f1tv.formula1.com/',
    broadcasterName: 'Formula 1',
    sport: 'Formula 1',
  },
  {
    id: 'ch_nba_portal',
    name: 'NBA League Pass Official',
    country: 'United States / Global',
    language: 'English',
    category: 'sports',
    format: 'broadcaster',
    description: 'Authorized official NBA basketball live broadcasts and game replays.',
    officialUrl: 'https://www.nba.com/watch',
    broadcasterName: 'NBA',
    sport: 'Basketball',
  },
  {
    id: 'ch_tennistv_portal',
    name: 'ATP Tennis TV Official',
    country: 'Global',
    language: 'English',
    category: 'sports',
    format: 'broadcaster',
    description: 'Official ATP Tour authorized live tennis streaming portal.',
    officialUrl: 'https://www.tennistv.com/',
    broadcasterName: 'Tennis TV',
    sport: 'Tennis',
  },
  {
    id: 'ch_icctv_portal',
    name: 'ICC.tv Official Cricket',
    country: 'Global',
    language: 'English',
    category: 'sports',
    format: 'broadcaster',
    description: 'Official International Cricket Council authorized live match broadcasts.',
    officialUrl: 'https://www.icc.tv/',
    broadcasterName: 'ICC Cricket',
    sport: 'Cricket',
  },
  {
    id: 'ch_rugby_portal',
    name: 'RugbyPass TV Official',
    country: 'Global',
    language: 'English',
    category: 'sports',
    format: 'broadcaster',
    description: 'Official World Rugby authorized live rugby broadcasts & Sevens series.',
    officialUrl: 'https://rugbypass.tv/',
    broadcasterName: 'World Rugby',
    sport: 'Rugby',
  },
];

let cachedChannels: { expiresAt: number; data: LiveMediaChannel[] } | null = null;
const CACHE_TTL_MS = 90_000;

async function checkHlsLive(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; YOURSNWEWS/1.0)' },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return false;
    const text = await res.text();
    return text.includes('#EXTM3U');
  } catch {
    return false;
  }
}

async function resolveYoutubeLiveChannel(liveUrl: string): Promise<{
  videoId: string | null;
  isLive: boolean;
}> {
  try {
    const res = await fetch(liveUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return { videoId: null, isLive: false };
    const html = await res.text();
    const idMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
    const isLive =
      html.includes('"isLive":true') || html.includes('"isLiveContent":true');
    return {
      videoId: idMatch?.[1] ?? null,
      isLive,
    };
  } catch {
    return { videoId: null, isLive: false };
  }
}

async function resolveSeed(seed: ChannelSeed): Promise<LiveMediaChannel> {
  const nowIso = new Date().toISOString();

  if (seed.format === 'hls' && seed.hlsUrl) {
    const ok = await checkHlsLive(seed.hlsUrl);
    return {
      id: seed.id,
      name: seed.name,
      country: seed.country,
      language: seed.language,
      category: seed.category,
      format: 'hls',
      status: ok ? 'live' : 'upcoming',
      description: seed.description,
      streamUrl: seed.hlsUrl,
      embedUrl: null,
      officialUrl: seed.officialUrl,
      broadcasterName: seed.broadcasterName,
      sport: seed.sport,
      isAuthorized: true,
      lastCheckedAt: nowIso,
    };
  }

  if (seed.format === 'youtube' && seed.youtubeLiveUrl) {
    const yt = await resolveYoutubeLiveChannel(seed.youtubeLiveUrl);
    const embedUrl = yt.videoId
      ? `https://www.youtube-nocookie.com/embed/${yt.videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
      : null;
    return {
      id: seed.id,
      name: seed.name,
      country: seed.country,
      language: seed.language,
      category: seed.category,
      format: 'youtube',
      status: yt.isLive && yt.videoId ? 'live' : yt.videoId ? 'finished' : 'upcoming',
      description: seed.description,
      streamUrl: null,
      embedUrl,
      officialUrl: seed.officialUrl,
      youtubeChannelUrl: seed.youtubeLiveUrl,
      youtubeVideoId: yt.videoId,
      broadcasterName: seed.broadcasterName,
      sport: seed.sport,
      isAuthorized: true,
      lastCheckedAt: nowIso,
    };
  }

  return {
    id: seed.id,
    name: seed.name,
    country: seed.country,
    language: seed.language,
    category: seed.category,
    format: 'broadcaster',
    status: 'broadcaster_portal',
    description: seed.description,
    streamUrl: null,
    embedUrl: null,
    officialUrl: seed.officialUrl,
    broadcasterName: seed.broadcasterName,
    sport: seed.sport,
    isAuthorized: true,
    lastCheckedAt: nowIso,
  };
}

export async function getLiveMediaChannels(options: {
  category?: string;
  format?: string;
  q?: string;
  force?: boolean;
}): Promise<MediaChannelsResponse> {
  let channels: LiveMediaChannel[];
  if (!options.force && cachedChannels && cachedChannels.expiresAt > Date.now()) {
    channels = cachedChannels.data;
  } else {
    channels = await Promise.all(CHANNEL_SEEDS.map(resolveSeed));
    // Sort live HLS & YouTube Live first, then upcoming/finished, then broadcaster portals
    const prio: Record<StreamStatus, number> = {
      live: 0,
      upcoming: 1,
      finished: 2,
      broadcaster_portal: 3,
    };
    channels.sort((a, b) => prio[a.status] - prio[b.status]);
    cachedChannels = { expiresAt: Date.now() + CACHE_TTL_MS, data: channels };
  }

  const cat = (options.category || 'all').toLowerCase();
  const fmt = (options.format || 'all').toLowerCase();
  const qLower = (options.q || '').trim().toLowerCase();

  const filtered = channels.filter((ch) => {
    if (cat !== 'all' && ch.category !== cat) return false;
    if (fmt !== 'all' && ch.format !== fmt) return false;
    if (qLower) {
      const hay = `${ch.name} ${ch.country} ${ch.category} ${ch.broadcasterName} ${ch.sport || ''} ${ch.description}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

  return {
    channels: filtered,
    youtubeApiConfigured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    counts: {
      live: filtered.filter((c) => c.status === 'live').length,
      upcoming: filtered.filter((c) => c.status === 'upcoming').length,
      broadcaster: filtered.filter((c) => c.status === 'broadcaster_portal').length,
    },
    fetchedAt: new Date().toISOString(),
  };
}

export interface YouTubeLiveResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string | null;
  embedUrl: string;
  watchUrl: string;
  publishedAt: string;
  status: 'live' | 'upcoming';
}

export async function searchYouTubeLiveStreams(query: string): Promise<{
  items: YouTubeLiveResult[];
  apiConfigured: boolean;
  provider: string;
}> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const cleanQuery = query.trim().slice(0, 100);

  if (apiKey && cleanQuery) {
    try {
      const params = new URLSearchParams({
        part: 'snippet',
        eventType: 'live',
        type: 'video',
        maxResults: '12',
        q: cleanQuery,
        safeSearch: 'moderate',
        key: apiKey,
      });
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          items?: Array<{
            id?: { videoId?: string };
            snippet?: {
              title?: string;
              channelTitle?: string;
              publishedAt?: string;
              liveBroadcastContent?: string;
              thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
            };
          }>;
        };
        const items: YouTubeLiveResult[] = (json.items ?? [])
          .filter((it) => Boolean(it.id?.videoId))
          .map((it) => {
            const vid = it.id!.videoId!;
            return {
              videoId: vid,
              title: it.snippet?.title || 'Live Broadcast',
              channelTitle: it.snippet?.channelTitle || 'YouTube Live',
              thumbnailUrl:
                it.snippet?.thumbnails?.high?.url ||
                it.snippet?.thumbnails?.medium?.url ||
                null,
              embedUrl: `https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&rel=0&modestbranding=1&playsinline=1`,
              watchUrl: `https://www.youtube.com/watch?v=${vid}`,
              publishedAt: it.snippet?.publishedAt || new Date().toISOString(),
              status:
                it.snippet?.liveBroadcastContent === 'upcoming'
                  ? 'upcoming'
                  : 'live',
            };
          });
        return {
          items,
          apiConfigured: true,
          provider: 'YouTube Data API v3',
        };
      }
    } catch {
      // fall through to curated official channel search
    }
  }

  // Without YOUTUBE_API_KEY, match against verified live official channels only (never fake streams)
  const media = await getLiveMediaChannels({ q: cleanQuery });
  const ytItems: YouTubeLiveResult[] = media.channels
    .filter((ch) => ch.format === 'youtube' && ch.youtubeVideoId && ch.status === 'live')
    .map((ch) => ({
      videoId: ch.youtubeVideoId!,
      title: `${ch.name} — Live Broadcast`,
      channelTitle: ch.broadcasterName,
      thumbnailUrl: `https://i.ytimg.com/vi/${ch.youtubeVideoId}/hqdefault.jpg`,
      embedUrl: ch.embedUrl!,
      watchUrl: `https://www.youtube.com/watch?v=${ch.youtubeVideoId}`,
      publishedAt: ch.lastCheckedAt,
      status: 'live',
    }));

  return {
    items: ytItems,
    apiConfigured: Boolean(apiKey),
    provider: apiKey
      ? 'YouTube Data API v3'
      : 'Verified Official Broadcaster Live Channels',
  };
}
