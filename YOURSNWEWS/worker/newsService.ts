export type NewsRegion =
  | 'all'
  | 'ethiopia'
  | 'east-africa'
  | 'west-africa'
  | 'north-africa'
  | 'southern-africa'
  | 'europe'
  | 'asia'
  | 'middle-east'
  | 'north-america'
  | 'south-america'
  | 'oceania';

export type NewsCategory =
  | 'all'
  | 'breaking'
  | 'world'
  | 'politics'
  | 'business'
  | 'technology'
  | 'science'
  | 'education'
  | 'health'
  | 'economy'
  | 'entertainment'
  | 'environment'
  | 'sports'
  | 'culture';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  url: string;
  imageUrl: string | null;
  sourceName: string;
  category: Exclude<NewsCategory, 'all' | 'breaking'>;
  region: Exclude<NewsRegion, 'all'>;
  country: string;
  language: string;
  publishedAt: string;
  isBreaking: boolean;
  trendingScore: number;
}

export interface NewsResponse {
  items: NewsArticle[];
  breaking: NewsArticle[];
  trending: NewsArticle[];
  provider: string;
  isSampleData: boolean;
  fetchedAt: string;
  category: NewsCategory;
  region: NewsRegion;
  country: string;
  language: string;
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

interface FeedSource {
  url: string;
  sourceName: string;
  category: Exclude<NewsCategory, 'all' | 'breaking'>;
  region: Exclude<NewsRegion, 'all'>;
  country: string;
  language: string;
}

const VALID_CATEGORIES = new Set<NewsCategory>([
  'all', 'breaking', 'world', 'politics', 'business', 'technology', 'science',
  'education', 'health', 'economy', 'entertainment', 'environment', 'sports', 'culture',
]);

const VALID_REGIONS = new Set<NewsRegion>([
  'all', 'ethiopia', 'east-africa', 'west-africa', 'north-africa', 'southern-africa',
  'europe', 'asia', 'middle-east', 'north-america', 'south-america', 'oceania',
]);

const PUBLIC_FEEDS: FeedSource[] = [
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', sourceName: 'BBC World', category: 'world', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', sourceName: 'Al Jazeera', category: 'world', region: 'middle-east', country: 'GLOBAL', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', sourceName: 'NYTimes World', category: 'world', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://www.france24.com/en/rss', sourceName: 'France 24', category: 'world', region: 'europe', country: 'FR', language: 'en' },
  { url: 'https://rss.dw.com/rdf/rss-en-world', sourceName: 'Deutsche Welle', category: 'world', region: 'europe', country: 'DE', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml', sourceName: 'BBC Africa', category: 'world', region: 'east-africa', country: 'ET', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml', sourceName: 'BBC Europe', category: 'world', region: 'europe', country: 'GB', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml', sourceName: 'BBC Asia', category: 'world', region: 'asia', country: 'IN', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml', sourceName: 'BBC Middle East', category: 'world', region: 'middle-east', country: 'AE', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml', sourceName: 'BBC North America', category: 'world', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/latin_america/rss.xml', sourceName: 'BBC Latin America', category: 'world', region: 'south-america', country: 'BR', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/australia/rss.xml', sourceName: 'BBC Oceania', category: 'world', region: 'oceania', country: 'AU', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/politics/rss.xml', sourceName: 'BBC Politics', category: 'politics', region: 'europe', country: 'GB', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', sourceName: 'BBC Business', category: 'business', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', sourceName: 'BBC Technology', category: 'technology', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', sourceName: 'BBC Science & Env', category: 'science', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/health/rss.xml', sourceName: 'BBC Health', category: 'health', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/education/rss.xml', sourceName: 'BBC Education', category: 'education', region: 'europe', country: 'GB', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/sport/rss.xml', sourceName: 'BBC Sport', category: 'sports', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml', sourceName: 'BBC Culture & Arts', category: 'entertainment', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://www.france24.com/fr/rss', sourceName: 'France 24 FR', category: 'world', region: 'europe', country: 'FR', language: 'fr' },
  { url: 'https://feeds.bbci.co.uk/afrique/rss.xml', sourceName: 'BBC Afrique', category: 'world', region: 'west-africa', country: 'GLOBAL', language: 'fr' },
  { url: 'https://feeds.bbci.co.uk/mundo/rss.xml', sourceName: 'BBC Mundo', category: 'world', region: 'south-america', country: 'GLOBAL', language: 'es' },
  { url: 'https://feeds.bbci.co.uk/arabic/rss.xml', sourceName: 'BBC Arabic', category: 'world', region: 'north-africa', country: 'EG', language: 'ar' },
  { url: 'https://rss.dw.com/rdf/rss-de-all', sourceName: 'DW Deutsch', category: 'world', region: 'europe', country: 'DE', language: 'de' },
  { url: 'https://feeds.bbci.co.uk/portuguese/rss.xml', sourceName: 'BBC Brasil', category: 'world', region: 'south-america', country: 'BR', language: 'pt' },
];

async function sha1Short(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .slice(0, 7)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function decodeHtml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function stripTags(input: string): string {
  return decodeHtml(input).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function sanitizeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const u = new URL(decodeHtml(raw).trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

function extractTag(block: string, tags: string[]): string {
  for (const tag of tags) {
    const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tag}>`, 'i');
    const match = block.match(re);
    if (match?.[1]) return match[1].trim();
  }
  return '';
}

function extractAtomLink(block: string): string {
  const linkTags = block.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const href = tag.match(/href=["']([^"']+)["']/i);
    if (href?.[1]) return href[1];
  }
  return extractTag(block, ['link', 'guid']);
}

function extractImageFromBlock(block: string): string | null {
  const mediaMatch = block.match(/<(?:media:thumbnail|media:content|enclosure)\b[^>]*\burl=["'](https?:\/\/[^"']+)["'][^>]*>/i);
  if (mediaMatch?.[1]) return sanitizeHttpUrl(mediaMatch[1]);
  const imgMatch = decodeHtml(block).match(/<img\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/i);
  return imgMatch?.[1] ? sanitizeHttpUrl(imgMatch[1]) : null;
}

function inferRegion(title: string, summary: string, fallback: Exclude<NewsRegion, 'all'>): Exclude<NewsRegion, 'all'> {
  const text = `${title} ${summary}`.toLowerCase();
  if (/\b(ethiopia|ethiopian|addis ababa|tigray|amhara|oromia)\b/.test(text)) return 'ethiopia';
  if (/\b(kenya|nairobi|tanzania|uganda|rwanda|somalia|sudan|eritrea|djibouti|east africa)\b/.test(text)) return 'east-africa';
  if (/\b(nigeria|lagos|abuja|ghana|accra|senegal|west africa)\b/.test(text)) return 'west-africa';
  if (/\b(egypt|cairo|morocco|tunisia|algeria|libya|north africa)\b/.test(text)) return 'north-africa';
  if (/\b(south africa|johannesburg|cape town|zimbabwe|zambia|southern africa)\b/.test(text)) return 'southern-africa';
  if (/\b(australia|new zealand|sydney|oceania)\b/.test(text)) return 'oceania';
  if (/\b(brazil|argentina|chile|colombia|south america)\b/.test(text)) return 'south-america';
  if (/\b(united states|usa|washington|new york|canada|north america)\b/.test(text)) return 'north-america';
  if (/\b(israel|gaza|iran|saudi|uae|qatar|middle east)\b/.test(text)) return 'middle-east';
  if (/\b(china|beijing|india|delhi|japan|tokyo|korea|asia)\b/.test(text)) return 'asia';
  if (/\b(uk|britain|london|france|paris|germany|berlin|italy|spain|ukraine|europe)\b/.test(text)) return 'europe';
  return fallback;
}

function inferCategory(title: string, summary: string, fallback: Exclude<NewsCategory, 'all' | 'breaking'>): Exclude<NewsCategory, 'all' | 'breaking'> {
  const text = `${title} ${summary}`.toLowerCase();
  if (fallback === 'science' && /\b(climate|carbon|warming|emissions|forest|ocean)\b/.test(text)) return 'environment';
  if (fallback === 'business' && /\b(inflation|gdp|central bank|interest rate|economy|imf)\b/.test(text)) return 'economy';
  if (fallback === 'entertainment' && /\b(museum|heritage|literature|gallery|culture)\b/.test(text)) return 'culture';
  if (fallback !== 'world') return fallback;
  if (/\b(football|soccer|premier league|champions league|cricket|tennis|formula 1)\b/.test(text)) return 'sports';
  if (/\b(ai|software|cyber|chip|tech|startup|robot)\b/.test(text)) return 'technology';
  if (/\b(climate|carbon|renewable|solar|glacier)\b/.test(text)) return 'environment';
  if (/\b(vaccine|hospital|medical|health|who)\b/.test(text)) return 'health';
  if (/\b(university|school|student|education)\b/.test(text)) return 'education';
  if (/\b(nasa|space|planet|genome|quantum|science)\b/.test(text)) return 'science';
  if (/\b(inflation|gdp|central bank|economy|imf)\b/.test(text)) return 'economy';
  if (/\b(market|stocks|bank|investor|business)\b/.test(text)) return 'business';
  if (/\b(election|parliament|president|minister|diplomat|politics)\b/.test(text)) return 'politics';
  return fallback;
}

async function parseRssXml(xml: string, source: FeedSource): Promise<NewsArticle[]> {
  const blocks = [
    ...(xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? []),
    ...(xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? []),
  ];
  const nowMs = Date.now();
  const articles: NewsArticle[] = [];

  for (const block of blocks.slice(0, 20)) {
    const title = stripTags(extractTag(block, ['title']));
    const url = sanitizeHttpUrl(extractAtomLink(block));
    if (!title || !url) continue;

    const cleanBody = stripTags(extractTag(block, ['encoded', 'content']) || extractTag(block, ['description', 'summary'])) || title;
    const summary = cleanBody.length > 260 ? `${cleanBody.slice(0, 257).trimEnd()}...` : cleanBody;
    const rawDate = extractTag(block, ['pubDate', 'published', 'updated', 'date']);
    const parsedDate = rawDate ? new Date(stripTags(rawDate)) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();
    const ageHours = Math.max(0, (nowMs - new Date(publishedAt).getTime()) / 3_600_000);
    const imageUrl = extractImageFromBlock(block);

    articles.push({
      id: `news_${await sha1Short(url)}`,
      title,
      summary,
      content: cleanBody,
      url,
      imageUrl,
      sourceName: source.sourceName,
      category: inferCategory(title, summary, source.category),
      region: inferRegion(title, summary, source.region),
      country: source.country,
      language: source.language,
      publishedAt,
      isBreaking: ageHours <= 6,
      trendingScore: Math.max(10, Math.round(100 - ageHours * 3 + (imageUrl ? 12 : 0))),
    });
  }
  return articles;
}

async function fetchSingleFeed(source: FeedSource): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: { 'User-Agent': 'YOURSNWEWS/1.0 (Cloudflare Worker)' },
      signal: AbortSignal.timeout(6500),
    });
    if (!res.ok) return [];
    return parseRssXml(await res.text(), source);
  } catch {
    return [];
  }
}

export async function getRealTimeNews(
  options: {
    category?: string;
    region?: string;
    country?: string;
    lang?: string;
    q?: string;
    page?: number;
    limit?: number;
    force?: boolean;
  },
  env: { CACHE?: KVNamespace; GNEWS_API_KEY?: string }
): Promise<NewsResponse> {
  const category = VALID_CATEGORIES.has((options.category || 'all').toLowerCase() as NewsCategory)
    ? ((options.category || 'all').toLowerCase() as NewsCategory)
    : 'all';
  const region = VALID_REGIONS.has((options.region || 'all').toLowerCase() as NewsRegion)
    ? ((options.region || 'all').toLowerCase() as NewsRegion)
    : 'all';
  const country = (options.country || 'GLOBAL').toUpperCase().slice(0, 8);
  const language = (options.lang || 'en').toLowerCase().slice(0, 5);
  const query = (options.q || '').trim().slice(0, 120);
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(50, Math.max(6, Number(options.limit) || 18));

  const cacheKey = `news:${language}:${country}`;
  let baseItems: NewsArticle[] | null = null;
  let provider = 'Global Trusted RSS (BBC · NYT · Al Jazeera · France 24 · DW)';

  if (!options.force && env.CACHE) {
    const cached = await env.CACHE.get(cacheKey, 'json') as { items: NewsArticle[]; provider: string } | null;
    if (cached?.items) {
      baseItems = cached.items;
      provider = cached.provider;
    }
  }

  if (!baseItems) {
    const langFeeds = PUBLIC_FEEDS.filter((f) => f.language === language);
    const selected = langFeeds.length > 0 ? langFeeds : PUBLIC_FEEDS.filter((f) => f.language === 'en');
    const batches = await Promise.all(selected.map(fetchSingleFeed));
    const seen = new Set<string>();
    const merged: NewsArticle[] = [];
    for (const art of batches.flat()) {
      if (!seen.has(art.url)) {
        seen.add(art.url);
        merged.push(art);
      }
    }
    merged.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    baseItems = merged;
    if (env.CACHE && merged.length > 0) {
      await env.CACHE.put(cacheKey, JSON.stringify({ items: merged, provider }), { expirationTtl: 60 });
    }
  }

  const qLower = query.toLowerCase();
  const filtered = baseItems.filter((art) => {
    if (category === 'breaking' && !art.isBreaking) return false;
    if (category !== 'all' && category !== 'breaking' && art.category !== category) return false;
    if (region !== 'all' && art.region !== region) return false;
    if (qLower && !`${art.title} ${art.summary} ${art.sourceName} ${art.region} ${art.category}`.toLowerCase().includes(qLower)) {
      return false;
    }
    return true;
  });

  const start = (page - 1) * limit;
  return {
    items: filtered.slice(start, start + limit),
    breaking: baseItems.filter((a) => a.isBreaking).slice(0, 8),
    trending: [...baseItems].sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 8),
    provider,
    isSampleData: false,
    fetchedAt: new Date().toISOString(),
    category,
    region,
    country,
    language,
    page,
    limit,
    total: filtered.length,
    hasMore: start + limit < filtered.length,
  };
}
