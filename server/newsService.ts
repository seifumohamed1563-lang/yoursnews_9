import crypto from 'node:crypto';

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
  'all',
  'breaking',
  'world',
  'politics',
  'business',
  'technology',
  'science',
  'education',
  'health',
  'economy',
  'entertainment',
  'environment',
  'sports',
  'culture',
]);

const VALID_REGIONS = new Set<NewsRegion>([
  'all',
  'ethiopia',
  'east-africa',
  'west-africa',
  'north-africa',
  'southern-africa',
  'europe',
  'asia',
  'middle-east',
  'north-america',
  'south-america',
  'oceania',
]);

const REQUEST_HEADERS = {
  'User-Agent':
    'YOURSNWEWS/1.0 (Mozilla/5.0; +https://yoursnwews.pages.dev)',
  Accept:
    'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, application/json;q=0.8, */*;q=0.7',
};

const PUBLIC_FEEDS: FeedSource[] = [
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', sourceName: 'BBC World', category: 'world', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', sourceName: 'Al Jazeera', category: 'world', region: 'middle-east', country: 'GLOBAL', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', sourceName: 'NYTimes World', category: 'world', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://www.france24.com/en/rss', sourceName: 'France 24', category: 'world', region: 'europe', country: 'FR', language: 'en' },
  { url: 'https://rss.dw.com/rdf/rss-en-world', sourceName: 'Deutsche Welle', category: 'world', region: 'europe', country: 'DE', language: 'en' },
  // Regional English feeds (including dedicated Ethiopia & Pan-African sources)
  { url: 'https://allafrica.com/tools/headlines/rdf/ethiopia/headlines.rdf', sourceName: 'AllAfrica Ethiopia', category: 'world', region: 'ethiopia', country: 'ET', language: 'en' },
  { url: 'https://news.google.com/rss/search?q=Ethiopia&hl=en-ET&gl=ET&ceid=ET:en', sourceName: 'Google News Ethiopia', category: 'world', region: 'ethiopia', country: 'ET', language: 'en' },
  { url: 'https://allafrica.com/tools/headlines/rdf/africa/headlines.rdf', sourceName: 'AllAfrica', category: 'world', region: 'east-africa', country: 'GLOBAL', language: 'en' },
  { url: 'https://www.africanews.com/feed/rss', sourceName: 'Africanews', category: 'world', region: 'east-africa', country: 'GLOBAL', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml', sourceName: 'BBC Africa', category: 'world', region: 'east-africa', country: 'ET', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml', sourceName: 'BBC Europe', category: 'world', region: 'europe', country: 'GB', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml', sourceName: 'BBC Asia', category: 'world', region: 'asia', country: 'IN', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml', sourceName: 'BBC Middle East', category: 'world', region: 'middle-east', country: 'AE', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml', sourceName: 'BBC North America', category: 'world', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/latin_america/rss.xml', sourceName: 'BBC Latin America', category: 'world', region: 'south-america', country: 'BR', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/world/australia/rss.xml', sourceName: 'BBC Oceania', category: 'world', region: 'oceania', country: 'AU', language: 'en' },
  // Topic feeds
  { url: 'https://feeds.bbci.co.uk/news/politics/rss.xml', sourceName: 'BBC Politics', category: 'politics', region: 'europe', country: 'GB', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml', sourceName: 'NYTimes Politics', category: 'politics', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', sourceName: 'BBC Business', category: 'business', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml', sourceName: 'NYTimes Business', category: 'economy', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', sourceName: 'BBC Technology', category: 'technology', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml', sourceName: 'NYTimes Tech', category: 'technology', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', sourceName: 'BBC Science & Env', category: 'science', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Science.xml', sourceName: 'NYTimes Science', category: 'science', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Climate.xml', sourceName: 'NYTimes Climate', category: 'environment', region: 'north-america', country: 'GLOBAL', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/health/rss.xml', sourceName: 'BBC Health', category: 'health', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Health.xml', sourceName: 'NYTimes Health', category: 'health', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/education/rss.xml', sourceName: 'BBC Education', category: 'education', region: 'europe', country: 'GB', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Education.xml', sourceName: 'NYTimes Education', category: 'education', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/sport/rss.xml', sourceName: 'BBC Sport', category: 'sports', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Sports.xml', sourceName: 'NYTimes Sports', category: 'sports', region: 'north-america', country: 'US', language: 'en' },
  { url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml', sourceName: 'BBC Culture & Arts', category: 'entertainment', region: 'europe', country: 'GLOBAL', language: 'en' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/Arts.xml', sourceName: 'NYTimes Culture', category: 'culture', region: 'north-america', country: 'US', language: 'en' },
  // Multilingual feeds
  { url: 'https://www.france24.com/fr/rss', sourceName: 'France 24 FR', category: 'world', region: 'europe', country: 'FR', language: 'fr' },
  { url: 'https://feeds.bbci.co.uk/afrique/rss.xml', sourceName: 'BBC Afrique', category: 'world', region: 'west-africa', country: 'GLOBAL', language: 'fr' },
  { url: 'https://www.france24.com/es/rss', sourceName: 'France 24 ES', category: 'world', region: 'europe', country: 'ES', language: 'es' },
  { url: 'https://feeds.bbci.co.uk/mundo/rss.xml', sourceName: 'BBC Mundo', category: 'world', region: 'south-america', country: 'GLOBAL', language: 'es' },
  { url: 'https://www.france24.com/ar/rss', sourceName: 'France 24 AR', category: 'world', region: 'middle-east', country: 'AE', language: 'ar' },
  { url: 'https://feeds.bbci.co.uk/arabic/rss.xml', sourceName: 'BBC Arabic', category: 'world', region: 'north-africa', country: 'EG', language: 'ar' },
  { url: 'https://rss.dw.com/rdf/rss-de-all', sourceName: 'DW Deutsch', category: 'world', region: 'europe', country: 'DE', language: 'de' },
  { url: 'https://feeds.bbci.co.uk/portuguese/rss.xml', sourceName: 'BBC Brasil', category: 'world', region: 'south-america', country: 'BR', language: 'pt' },
];

const cache = new Map<string, { expiresAt: number; items: NewsArticle[]; provider: string }>();
const CACHE_TTL_MS = 60 * 1000;

function decodeHtml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function stripTags(input: string): string {
  return decodeHtml(input)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = decodeHtml(raw).trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function extractTag(block: string, tags: string[]): string {
  for (const tag of tags) {
    const re = new RegExp(
      `<(?:[a-zA-Z0-9_-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tag}>`,
      'i'
    );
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
  const direct = extractTag(block, ['link', 'guid']);
  if (direct) return direct;
  const rdfAbout = block.match(/<item\b[^>]*\brdf:about=["']([^"']+)["']/i);
  return rdfAbout?.[1] || '';
}

function extractImageFromBlock(block: string): string | null {
  const mediaMatch = block.match(
    /<(?:media:thumbnail|media:content|enclosure)\b[^>]*\burl=["'](https?:\/\/[^"']+)["'][^>]*>/i
  );
  if (mediaMatch?.[1]) return sanitizeHttpUrl(mediaMatch[1]);
  const decoded = decodeHtml(block);
  const imgMatch = decoded.match(/<img\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/i);
  if (imgMatch?.[1]) return sanitizeHttpUrl(imgMatch[1]);
  return null;
}

function inferCategory(
  title: string,
  summary: string,
  fallback: Exclude<NewsCategory, 'all' | 'breaking'>
): Exclude<NewsCategory, 'all' | 'breaking'> {
  const text = `${title} ${summary}`.toLowerCase();
  if (fallback === 'science' && /\b(climate|carbon|warming|emissions|forest|ocean|wildfire|flood|pollution)\b/.test(text)) {
    return 'environment';
  }
  if (fallback === 'business' && /\b(inflation|gdp|central bank|interest rate|recession|economy|imf|tariff)\b/.test(text)) {
    return 'economy';
  }
  if (fallback === 'entertainment' && /\b(museum|heritage|literature|opera|gallery|exhibition|tradition)\b/.test(text)) {
    return 'culture';
  }
  if (fallback !== 'world') return fallback;

  if (/\b(football|soccer|premier league|champions league|fifa|uefa|basketball|tennis|cricket|formula 1|olympic)\b/.test(text)) return 'sports';
  if (/\b(ai|software|cyber|chip|semiconductor|tech|startup|robot|app|smartphone)\b/.test(text)) return 'technology';
  if (/\b(climate|carbon|emissions|biodiversity|renewable|solar|glacier)\b/.test(text)) return 'environment';
  if (/\b(vaccine|hospital|medical|health|disease|who|cancer|mental health)\b/.test(text)) return 'health';
  if (/\b(university|school|student|education|scholarship|campus)\b/.test(text)) return 'education';
  if (/\b(nasa|space|planet|genome|quantum|physics|researchers|scientists)\b/.test(text)) return 'science';
  if (/\b(inflation|gdp|central bank|trade deficit|economy|imf|world bank)\b/.test(text)) return 'economy';
  if (/\b(market|stocks|earnings|bank|startup|merger|investor|oil price)\b/.test(text)) return 'business';
  if (/\b(election|parliament|president|prime minister|senate|diplomat|treaty|sanction|minister)\b/.test(text)) return 'politics';
  if (/\b(film|movie|music|festival|album|actor|cinema|grammy|oscar)\b/.test(text)) return 'entertainment';
  if (/\b(museum|heritage|art|culture|theatre|architecture)\b/.test(text)) return 'culture';
  return fallback;
}

function inferRegion(
  title: string,
  summary: string,
  fallback: Exclude<NewsRegion, 'all'>
): Exclude<NewsRegion, 'all'> {
  const text = `${title} ${summary}`.toLowerCase();
  if (/\b(ethiopia|ethiopian|addis ababa|tigray|amhara|oromia)\b/.test(text)) return 'ethiopia';
  if (/\b(kenya|nairobi|tanzania|uganda|rwanda|somalia|sudan|eritrea|djibouti|east africa)\b/.test(text)) return 'east-africa';
  if (/\b(nigeria|lagos|abuja|ghana|accra|senegal|ivory coast|mali|niger|west africa)\b/.test(text)) return 'west-africa';
  if (/\b(egypt|cairo|morocco|tunisia|algeria|libya|north africa)\b/.test(text)) return 'north-africa';
  if (/\b(south africa|johannesburg|cape town|zimbabwe|zambia|botswana|namibia|mozambique|southern africa)\b/.test(text)) return 'southern-africa';
  if (/\b(australia|new zealand|sydney|melbourne|fiji|papua|pacific islands|oceania)\b/.test(text)) return 'oceania';
  if (/\b(brazil|argentina|chile|colombia|peru|venezuela|bogota|buenos aires|south america)\b/.test(text)) return 'south-america';
  if (/\b(united states|usa|washington|new york|canada|toronto|mexico|north america)\b/.test(text)) return 'north-america';
  if (/\b(israel|gaza|palestine|iran|saudi|uae|dubai|qatar|syria|lebanon|iraq|yemen|middle east)\b/.test(text)) return 'middle-east';
  if (/\b(china|beijing|india|delhi|japan|tokyo|korea|indonesia|vietnam|thailand|pakistan|asia)\b/.test(text)) return 'asia';
  if (/\b(uk|britain|london|france|paris|germany|berlin|italy|spain|ukraine|kyiv|poland|brussels|europe)\b/.test(text)) return 'europe';
  return fallback;
}

function parseRssXml(xml: string, source: FeedSource): NewsArticle[] {
  const blocks = [
    ...(xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? []),
    ...(xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? []),
  ];

  const nowMs = Date.now();
  const articles: NewsArticle[] = [];

  for (const block of blocks.slice(0, 22)) {
    const title = stripTags(extractTag(block, ['title']));
    if (!title) continue;

    const url = sanitizeHttpUrl(extractAtomLink(block));
    if (!url) continue;

    const rawBody =
      extractTag(block, ['encoded', 'content']) ||
      extractTag(block, ['description', 'summary']);
    const cleanBody = stripTags(rawBody) || title;
    const summary =
      cleanBody.length > 260
        ? `${cleanBody.slice(0, 257).trimEnd()}...`
        : cleanBody;

    const rawDate = extractTag(block, ['pubDate', 'published', 'updated', 'date']);
    const parsedDate = rawDate ? new Date(stripTags(rawDate)) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const ageHours = Math.max(0, (nowMs - new Date(publishedAt).getTime()) / 3_600_000);
    const isBreaking = ageHours <= 6;
    const imageUrl = extractImageFromBlock(block);
    const category = inferCategory(title, summary, source.category);
    const region =
      source.region === 'ethiopia'
        ? 'ethiopia'
        : inferRegion(title, summary, source.region);
    const trendingScore = Math.max(10, Math.round(100 - ageHours * 3 + (imageUrl ? 12 : 0)));

    articles.push({
      id: `news_${crypto.createHash('sha1').update(url).digest('hex').slice(0, 14)}`,
      title,
      summary,
      content: cleanBody,
      url,
      imageUrl,
      sourceName: source.sourceName,
      category,
      region,
      country: source.country,
      language: source.language,
      publishedAt,
      isBreaking,
      trendingScore,
    });
  }

  return articles;
}

async function fetchSingleFeed(source: FeedSource): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: REQUEST_HEADERS,
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRssXml(xml, source);
  } catch {
    return [];
  }
}

async function fetchGNews(
  apiKey: string,
  category: NewsCategory,
  country: string,
  language: string,
  query: string
): Promise<NewsArticle[] | null> {
  const map: Record<NewsCategory, string> = {
    all: 'general',
    breaking: 'breaking-news',
    world: 'world',
    politics: 'nation',
    business: 'business',
    technology: 'technology',
    science: 'science',
    education: 'general',
    health: 'health',
    economy: 'business',
    entertainment: 'entertainment',
    environment: 'science',
    sports: 'sports',
    culture: 'entertainment',
  };

  const params = new URLSearchParams({
    apikey: apiKey,
    lang: language,
    max: '30',
  });
  if (country !== 'GLOBAL') params.set('country', country.toLowerCase());

  const endpoint = query
    ? `https://gnews.io/api/v4/search?${params.toString()}&q=${encodeURIComponent(query)}`
    : `https://gnews.io/api/v4/top-headlines?${params.toString()}&category=${map[category]}`;

  try {
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      articles?: Array<{
        title?: string;
        description?: string;
        content?: string;
        url?: string;
        image?: string;
        publishedAt?: string;
        source?: { name?: string };
      }>;
    };
    if (!Array.isArray(data.articles)) return null;

    const nowMs = Date.now();
    return data.articles
      .map((a): NewsArticle | null => {
        const url = sanitizeHttpUrl(a.url);
        const title = (a.title || '').trim();
        if (!url || !title) return null;
        const publishedAt = a.publishedAt || new Date().toISOString();
        const ageHours = Math.max(0, (nowMs - new Date(publishedAt).getTime()) / 3_600_000);
        const fallbackCat: Exclude<NewsCategory, 'all' | 'breaking'> =
          category === 'all' || category === 'breaking' ? 'world' : category;
        const summary = (a.description || title).trim();
        return {
          id: `gnews_${crypto.createHash('sha1').update(url).digest('hex').slice(0, 14)}`,
          title,
          summary,
          content: (a.content || summary).trim(),
          url,
          imageUrl: sanitizeHttpUrl(a.image),
          sourceName: a.source?.name || 'GNews',
          category: inferCategory(title, summary, fallbackCat),
          region: inferRegion(title, summary, 'europe'),
          country,
          language,
          publishedAt,
          isBreaking: ageHours <= 6,
          trendingScore: Math.max(10, Math.round(100 - ageHours * 3)),
        };
      })
      .filter((x): x is NewsArticle => x !== null);
  } catch {
    return null;
  }
}

export async function getRealTimeNews(options: {
  category?: string;
  region?: string;
  country?: string;
  lang?: string;
  q?: string;
  page?: number;
  limit?: number;
  force?: boolean;
}): Promise<NewsResponse> {
  const rawCategory = (options.category || 'all').toLowerCase() as NewsCategory;
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'all';

  const rawRegion = (options.region || 'all').toLowerCase() as NewsRegion;
  const region = VALID_REGIONS.has(rawRegion) ? rawRegion : 'all';

  const country = (options.country || 'GLOBAL').toUpperCase().slice(0, 8);
  const language = (options.lang || 'en').toLowerCase().slice(0, 5);
  const query = (options.q || '').trim().slice(0, 120);
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(50, Math.max(6, Number(options.limit) || 18));

  const poolKey = language;
  let baseItems: NewsArticle[] | null = null;
  let provider = 'Global Trusted RSS (BBC · NYT · Al Jazeera · AllAfrica · France 24 · DW)';

  const gnewsKey = process.env.GNEWS_API_KEY?.trim();
  if (gnewsKey) {
    baseItems = await fetchGNews(gnewsKey, category, country, language, query);
    if (baseItems && baseItems.length > 0) {
      provider = 'GNews Real-Time API';
    }
  }

  if (!baseItems || baseItems.length === 0) {
    const cached = cache.get(poolKey);
    if (!options.force && cached && cached.expiresAt > Date.now()) {
      baseItems = cached.items;
      provider = cached.provider;
    } else {
      const langFeeds = PUBLIC_FEEDS.filter((f) => f.language === language);
      const selectedFeeds =
        langFeeds.length > 0
          ? langFeeds
          : PUBLIC_FEEDS.filter((f) => f.language === 'en');

      const uniqueFeeds = Array.from(
        new Map(selectedFeeds.map((f) => [`${f.url}|${f.category}`, f])).values()
      );
      const batches = await Promise.all(uniqueFeeds.map(fetchSingleFeed));
      const seen = new Set<string>();
      const merged: NewsArticle[] = [];
      for (const art of batches.flat()) {
        if (seen.has(art.url)) continue;
        seen.add(art.url);
        merged.push(art);
      }
      merged.sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      baseItems = merged;
      cache.set(poolKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        items: merged,
        provider,
      });
    }
  }

  const qLower = query.toLowerCase();
  const filtered = baseItems.filter((art) => {
    if (category === 'breaking' && !art.isBreaking) return false;
    if (category !== 'all' && category !== 'breaking' && art.category !== category) {
      return false;
    }
    if (region !== 'all' && art.region !== region) {
      return false;
    }
    if (country !== 'GLOBAL' && country !== 'ALL') {
      const matchesCountry =
        art.country === country ||
        (country === 'ET' && art.region === 'ethiopia');
      if (!matchesCountry && region === 'all') {
        // Still allow matching region stories when country-specific RSS isn't isolated
        const countryRegionMap: Record<string, NewsRegion> = {
          ET: 'east-africa',
          KE: 'east-africa',
          NG: 'west-africa',
          GH: 'west-africa',
          EG: 'north-africa',
          ZA: 'southern-africa',
          GB: 'europe',
          FR: 'europe',
          DE: 'europe',
          ES: 'europe',
          IN: 'asia',
          JP: 'asia',
          AE: 'middle-east',
          US: 'north-america',
          CA: 'north-america',
          BR: 'south-america',
          AU: 'oceania',
        };
        const mappedRegion = countryRegionMap[country];
        if (mappedRegion && art.region !== mappedRegion && art.region !== 'ethiopia') {
          return false;
        }
      }
    }
    if (qLower) {
      const hay = `${art.title} ${art.summary} ${art.sourceName} ${art.region} ${art.category}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

  const start = (page - 1) * limit;
  const paged = filtered.slice(start, start + limit);
  const breaking = baseItems.filter((a) => a.isBreaking).slice(0, 8);
  const trending = [...baseItems]
    .sort((a, b) => b.trendingScore - a.trendingScore)
    .slice(0, 8);

  return {
    items: paged,
    breaking,
    trending,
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
