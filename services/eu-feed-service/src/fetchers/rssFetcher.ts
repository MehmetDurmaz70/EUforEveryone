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

async function fetchSingleFeed(feed: FeedConfig): Promise<{ items: EuNewsItem[]; health: SourceHealth }> {
  const checkedAt = new Date().toISOString();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'EUforCitizens-MIS233-AcademicResearch/1.0 (+https://github.com/MehmetDurmaz70/EUforCitizens)',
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

    const items: EuNewsItem[] = rawItems.slice(0, 20).map((entry: any, idx: number) => {
      const title = asText(entry.title) || `${feed.institutionName} update`;
      const rawDesc =
        asText(entry.description) ||
        asText(entry.summary) ||
        asText(entry['content:encoded']) ||
        asText(entry.content) ||
        '';
      // Ensure description carries rich context if RSS description is empty or identical to title
      const description =
        rawDesc && rawDesc.toLowerCase() !== title.toLowerCase()
          ? rawDesc
          : `${feed.institutionName} published an official bulletin regarding "${title}". Open the official source link to read the complete EU text and legislative context.`;
      const url = asLink(entry.link) || asText(entry.guid) || feed.url;
      const publishedAt = parseDate(
        entry.pubDate || entry['a10:updated'] || entry['dc:date'] || entry.published || entry.updated,
        idx
      );
      const geo = extractGeoAndPolicy(title, description, feed.institution);
      const safeId = `${feed.institution}-${idx}-${Buffer.from(title.slice(0, 40)).toString('base64url').slice(0, 14)}`;

      return {
        id: safeId,
        institution: feed.institution,
        institutionName: feed.institutionName,
        title,
        description: description.slice(0, 750),
        url,
        publishedAt,
        countries: geo.countries,
        countryNames: geo.countryNames,
        region: geo.region,
        policyArea: geo.policyArea,
        procedureRef: geo.procedureRef,
        isLiveFetched: true,
      };
    });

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
