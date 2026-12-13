import { XMLParser } from 'fast-xml-parser';
import { EuNewsItem, InstitutionId, SourceHealth } from '../types';
import { extractGeoAndPolicy } from '../services/geoExtractor';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
});

interface FeedConfig {
  source: string;
  institution: InstitutionId;
  institutionName: string;
  url: string;
}

export const EU_RSS_FEEDS: FeedConfig[] = [
  {
    source: 'European Commission Press Corner',
    institution: 'commission',
    institutionName: 'European Commission',
    url: 'https://ec.europa.eu/commission/presscorner/api/rss?language=en',
  },
  {
    source: 'European Parliament Press Releases',
    institution: 'parliament',
    institutionName: 'European Parliament',
    url: 'https://www.europarl.europa.eu/rss/doc/press-releases/en.xml',
  },
  {
    source: 'European Parliament Committees (AFET/DEVE/ENVI)',
    institution: 'parliament',
    institutionName: 'European Parliament (Committees)',
    url: 'https://www.europarl.europa.eu/rss/doc/press-releases-committees/en.xml',
  },
  {
    source: 'Council of the EU Press Releases',
    institution: 'council',
    institutionName: 'Council of the EU',
    url: 'https://www.consilium.europa.eu/en/rss/pressreleases.ashx',
  },
  {
    source: 'European Central Bank Press Releases',
    institution: 'ecb',
    institutionName: 'European Central Bank',
    url: 'https://www.ecb.europa.eu/rss/press.html',
  },
];

function stripHtml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function asText(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return stripHtml(val);
  if (typeof val === 'object' && '#text' in (val as Record<string, unknown>)) {
    return stripHtml(String((val as Record<string, unknown>)['#text']));
  }
  return stripHtml(String(val));
}

function asLink(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val)) {
    for (const item of val) {
      const candidate = asLink(item);
      if (candidate) return candidate;
    }
    return '';
  }
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (typeof obj['@_href'] === 'string') return obj['@_href'];
    if (typeof obj['#text'] === 'string') return obj['#text'];
  }
  return '';
}

function parseDate(raw: unknown, fallbackIndex: number): string {
  const txt = asText(raw);
  if (txt) {
    const parsed = new Date(txt);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  // If an upstream RSS feed (e.g. Council ashx) omits standard pubDate, stagger realistically by order
  return new Date(Date.now() - (fallbackIndex * 3 + 1) * 3_600_000).toISOString();
}

async function fetchArticleBody(url: string): Promise<string> {
  if (!url || !url.startsWith('http')) return '';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3800);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'EUforCitizens-MIS233-AcademicResearch/3.0',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const html = await res.text();
    // Strip scripts, styles, nav, footer and collect meaningful paragraph text
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
      .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');
    const paras = Array.from(cleaned.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
      .map((m) => stripHtml(m[1]))
      .filter((p) => p.length > 45 && !/cookie|javascript|privacy policy|all rights reserved/i.test(p));
    return paras.slice(0, 12).join(' ').slice(0, 2800);
  } catch {
    return '';
  }
}

async function fetchSingleFeed(feed: FeedConfig): Promise<{ items: EuNewsItem[]; health: SourceHealth }> {
  const checkedAt = new Date().toISOString();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'EUforCitizens-MIS233-AcademicResearch/3.0 (+https://github.com/MehmetDurmaz70/EUforCitizens)',
        Accept: 'application/rss+xml, application/xml, text/xml, application/atom+xml, */*',
      },
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const xml = await res.text();
    const doc = xmlParser.parse(xml);

    let rawItems: unknown[] = [];
    if (doc?.rss?.channel?.item) {
      rawItems = Array.isArray(doc.rss.channel.item) ? doc.rss.channel.item : [doc.rss.channel.item];
    } else if (doc?.['rdf:RDF']?.item) {
      rawItems = Array.isArray(doc['rdf:RDF'].item) ? doc['rdf:RDF'].item : [doc['rdf:RDF'].item];
    } else if (doc?.feed?.entry) {
      rawItems = Array.isArray(doc.feed.entry) ? doc.feed.entry : [doc.feed.entry];
    }

    const sliced = rawItems.slice(0, 35);
    // Extract full body text for the 6 newest bulletins per feed so countries mentioned inside the body are caught!
    const fullBodies = await Promise.all(
      sliced.slice(0, 6).map((entry: any) => fetchArticleBody(asLink(entry.link) || asText(entry.guid)))
    );

    const items: EuNewsItem[] = sliced
      .map((entry: any, idx: number): EuNewsItem | null => {
        const title = asText(entry.title) || `${feed.institutionName} update`;
        const rawDesc =
          asText(entry.description) ||
          asText(entry.summary) ||
          asText(entry['content:encoded']) ||
          asText(entry.content) ||
          '';
        const fullText = idx < 6 && fullBodies[idx] ? fullBodies[idx] : undefined;
        const description =
          rawDesc && rawDesc.toLowerCase() !== title.toLowerCase()
            ? rawDesc
            : fullText
            ? fullText.slice(0, 420)
            : `${feed.institutionName} published an official bulletin regarding "${title}".`;
        const candidateUrl = asLink(entry.link) || asText(entry.guid);
        if (!candidateUrl || !candidateUrl.startsWith('http') || candidateUrl.includes('presscorner/home/en')) {
          return null;
        }
        const url = candidateUrl;
        const publishedAt = parseDate(
          entry.pubDate || entry['a10:updated'] || entry['dc:date'] || entry.published || entry.updated,
          idx
        );
        const geo = extractGeoAndPolicy(title, description, feed.institution, fullText || '');
        const safeId = `${feed.institution}-${idx}-${Buffer.from(title.slice(0, 40)).toString('base64url').slice(0, 14)}`;

        return {
          id: safeId,
          institution: feed.institution,
          institutionName: feed.institutionName,
          title,
          description: description.slice(0, 750),
          fullText,
          url,
          publishedAt,
          countries: geo.countries,
          countryNames: geo.countryNames,
          geoScope: geo.geoScope,
          region: geo.region,
          regions: geo.regions,
          policyArea: geo.policyArea,
          procedureRef: geo.procedureRef,
          isLiveFetched: true,
        };
      })
      .filter((x): x is EuNewsItem => x !== null);

    if (items.length === 0) throw new Error('Parsed 0 items from feed');

    return {
      items,
      health: {
        source: feed.source,
        institution: feed.institution,
        url: feed.url,
        status: 'live',
        itemCount: items.length,
        lastChecked: checkedAt,
      },
    };
  } catch (err) {
    return {
      items: [],
      health: {
        source: feed.source,
        institution: feed.institution,
        url: feed.url,
        status: 'fallback',
        itemCount: 0,
        lastChecked: checkedAt,
        error: err instanceof Error ? err.message : 'Unknown error',
      },
    };
  }
}

export async function fetchAllEuRssFeeds(): Promise<{ items: EuNewsItem[]; health: SourceHealth[] }> {
  const results = await Promise.all(EU_RSS_FEEDS.map(fetchSingleFeed));
  return {
    items: results.flatMap((r) => r.items),
    health: results.map((r) => r.health),
  };
}
