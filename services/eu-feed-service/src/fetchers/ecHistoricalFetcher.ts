import { COUNTRY_BY_ISO3 } from '../data/geoKeywords';
import { extractGeoAndPolicy } from '../services/geoExtractor';
import { EuNewsItem, SourceHealth } from '../types';

const EC_SEARCH_BASE = 'https://ec.europa.eu/commission/presscorner/api/search';
// Sample pages spanning 2026 -> 2025 -> 2024 -> 2023 -> 2022 for fast startup baseline
const SAMPLE_PAGES = [1, 15, 40, 75, 115, 165, 215, 270, 340];

// Live EC Press Corner archive total (updated from API response totalNumber, ~131,706+)
let latestEcTotalRecords = 131706;

export function getEcArchiveTotalRecords(): number {
  return latestEcTotalRecords;
}

function stripHtml(raw: string): string {
  return (raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function mapEcResource(r: any, idx: number, prefix: string, forcedCountryIso3?: string): EuNewsItem {
  const title = stripHtml(String(r.title));
  const lead = stripHtml(String(r.leadText || ''));
  const description =
    lead && lead.toLowerCase() !== title.toLowerCase()
      ? lead
      : `${title} (${r.docutype?.description || 'Commission Bulletin'} · ${r.refCode || ''}).`;
  const refSlug = String(r.refCode || '').replace(/\//g, '_').toLowerCase();
  const itemUrl = refSlug
    ? `https://ec.europa.eu/commission/presscorner/detail/en/${refSlug}`
    : 'https://ec.europa.eu/commission/presscorner/home/en';

  const parsed = new Date(
    `${r.eventDate}T${String(9 + (idx % 9)).padStart(2, '0')}:${String((idx * 7) % 60).padStart(2, '0')}:00.000Z`
  );
  const publishedAt = isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
  const geo = extractGeoAndPolicy(title, description, 'commission', lead);

  const countries = [...geo.countries];
  const countryNames = [...geo.countryNames];
  if (forcedCountryIso3 && !countries.includes(forcedCountryIso3)) {
    const meta = COUNTRY_BY_ISO3.get(forcedCountryIso3);
    if (meta) {
      countries.unshift(meta.iso3);
      countryNames.unshift(meta.name);
    }
  }

  return {
    id: `${prefix}-${r.ky || `${idx}-${refSlug}`}`,
    institution: 'commission',
    institutionName: 'European Commission',
    title,
    description: description.slice(0, 750),
    fullText: lead.length > 140 ? lead : undefined,
    url: itemUrl,
    publishedAt,
    countries,
    countryNames,
    geoScope: countries.length > 0 ? 'country' : geo.geoScope,
    region: geo.region,
    regions: geo.regions,
    policyArea: geo.policyArea,
    procedureRef: geo.procedureRef,
    isLiveFetched: true,
  };
}

async function fetchEcPage(pageNumber: number): Promise<EuNewsItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const url = `${EC_SEARCH_BASE}?language=en&pagesize=35&pagenumber=${pageNumber}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EUforCitizens-MIS233/3.1',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json: any = await res.json();
    if (typeof json?.totalNumber === 'number' && json.totalNumber > 1000) {
      latestEcTotalRecords = json.totalNumber;
    }
    const list: any[] = Array.isArray(json?.docuLanguageListResources)
      ? json.docuLanguageListResources
      : [];

    return list
      .filter((r) => r.title && r.eventDate)
      .map((r: any, idx: number) => mapEcResource(r, idx, `ec-arch-${pageNumber}`));
  } catch {
    return [];
  }
}

export async function fetchEcHistoricalArchive(): Promise<{
  items: EuNewsItem[];
  health: SourceHealth;
}> {
  const checkedAt = new Date().toISOString();
  const batches = await Promise.all(SAMPLE_PAGES.map(fetchEcPage));
  const items = batches.flat();

  return {
    items,
    health: {
      source: `European Commission Press Archive (${latestEcTotalRecords.toLocaleString()} live records)`,
      institution: 'commission',
      url: EC_SEARCH_BASE,
      status: items.length > 0 ? 'live' : 'fallback',
      itemCount: items.length,
      lastChecked: checkedAt,
    },
  };
}

export const CATEGORY_EC_TERMS: Record<string, string> = {
  'Economy & Trade': 'economy',
  'Foreign Policy & Security': 'security',
  'Climate & Energy': 'climate',
  'Agriculture & Food': 'agriculture',
  'Migration & Borders': 'migration',
  'Health & Social Rights': 'health',
  'Transport & Infrastructure': 'transport',
  'Digital & AI': 'digital',
  'Global Aid & Development': 'humanitarian',
  'Enlargement & Neighborhood': 'enlargement',
  'Rule of Law & Democracy': 'democracy',
  'Monetary Policy': 'eurozone',
};

export const SCOPE_EC_TERMS: Record<string, string> = {
  'All Scopes': '',
  'EU-Wide': 'Member States',
  'Middle East': 'Middle East',
  'Black Sea': 'Black Sea',
  Africa: 'Africa',
  'Western Balkans': 'Balkans',
  'Indo-Pacific': 'Asia',
  Americas: 'Latin America',
};

interface CachedFacets {
  fetchedAt: number;
  scope: string;
  total: number;
  categories: Record<string, number>;
}

const facetsCache = new Map<string, CachedFacets>();

async function fetchEcCountOnly(textTerm: string): Promise<number> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const params = new URLSearchParams({
      language: 'en',
      pagesize: '1',
      pagenumber: '1',
    });
    if (textTerm.trim()) params.set('text', textTerm.trim());
    const res = await fetch(`${EC_SEARCH_BASE}?${params.toString()}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EUforCitizens-MIS233/3.2',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return 0;
    const json: any = await res.json();
    const total = Number(json?.totalNumber ?? 0);
    if (!textTerm.trim() && total > 1000) {
      latestEcTotalRecords = total;
    }
    return total;
  } catch {
    return 0;
  }
}

/**
 * Returns live official European Commission Archive counts for ALL 12 EU Policy Categories
 * dynamically recalculated for the selected geographic scope (All Scopes, EU-Wide, Middle East,
 * Black Sea, Africa, Western Balkans, Indo-Pacific, Americas). Cached per scope for 30 minutes!
 */
export async function getEcArchiveFacets(scope = 'All Scopes'): Promise<{
  scope: string;
  archiveTotalRecords: number;
  scopeTotal: number;
  categories: Record<string, number>;
}> {
  const normalizedScope = Object.prototype.hasOwnProperty.call(SCOPE_EC_TERMS, scope) ? scope : 'All Scopes';
  const existing = facetsCache.get(normalizedScope);
  if (existing && Date.now() - existing.fetchedAt < 30 * 60_000) {
    return {
      scope: normalizedScope,
      archiveTotalRecords: latestEcTotalRecords,
      scopeTotal: existing.total,
      categories: existing.categories,
    };
  }

  const scopeTerm = SCOPE_EC_TERMS[normalizedScope] || '';
  const categoryEntries = Object.entries(CATEGORY_EC_TERMS);

  const [scopeTotal, ...catCounts] = await Promise.all([
    fetchEcCountOnly(scopeTerm),
    ...categoryEntries.map(([, catTerm]) =>
      fetchEcCountOnly(scopeTerm ? `${scopeTerm} ${catTerm}` : catTerm)
    ),
  ]);

  const categories: Record<string, number> = {};
  categoryEntries.forEach(([catName], idx) => {
    categories[catName] = catCounts[idx] ?? 0;
  });

  const resolvedScopeTotal = scopeTotal || (normalizedScope === 'All Scopes' ? latestEcTotalRecords : 0);
  facetsCache.set(normalizedScope, {
    fetchedAt: Date.now(),
    scope: normalizedScope,
    total: resolvedScopeTotal,
    categories,
  });

  return {
    scope: normalizedScope,
    archiveTotalRecords: latestEcTotalRecords,
    scopeTotal: resolvedScopeTotal,
    categories,
  };
}

/**
 * Federated live query against the entire 131,706+ EC Press Corner Archive!
 * Supports keyword search (including dual Türkiye + Turkey synonym search), scope + policy category filtering,
 * and true pagination so the browser never loads 150k rows into memory while searching & scrolling the entire corpus.
 */
export async function searchEcLiveArchive(opts: {
  query?: string;
  scope?: string;
  category?: string;
  page?: number;
  pageSize?: number;
  forcedCountryIso3?: string;
}): Promise<{ totalMatching: number; items: EuNewsItem[] }> {
  const page = Math.max(1, opts.page || 1);
  const pageSize = Math.min(50, Math.max(10, opts.pageSize || 24));
  const rawQ = (opts.query || '').trim();
  const scopeTerm = opts.scope && opts.scope !== 'All Scopes' ? SCOPE_EC_TERMS[opts.scope] || '' : '';
  const catTerm = opts.category && opts.category !== 'All' ? CATEGORY_EC_TERMS[opts.category] || '' : '';

  // Build synonym query variants (e.g., searching Türkiye or Turkey queries BOTH!)
  const qNorm = rawQ
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i');
  const baseTerms: string[] = [];
  if (!rawQ) {
    baseTerms.push('');
  } else if (qNorm === 'turkiye' || qNorm === 'turkey') {
    baseTerms.push('Türkiye', 'Turkey');
  } else {
    baseTerms.push(rawQ);
  }

  const queryTerms = baseTerms.map((t) => [scopeTerm, catTerm, t].filter(Boolean).join(' ').trim());

  try {
    const responses = await Promise.all(
      queryTerms.map(async (term) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8500);
        const perSize = queryTerms.length > 1 ? Math.ceil(pageSize / 2) + 4 : pageSize;
        const params = new URLSearchParams({
          language: 'en',
          pagesize: String(perSize),
          pagenumber: String(page),
        });
        if (term) params.set('text', term);
        const res = await fetch(`${EC_SEARCH_BASE}?${params.toString()}`, {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'EUforCitizens-MIS233/3.1',
          },
        });
        clearTimeout(timer);
        if (!res.ok) return { total: 0, items: [] as EuNewsItem[] };
        const json: any = await res.json();
        const total = Number(json?.totalNumber ?? 0);
        if (!term && total > 1000) latestEcTotalRecords = total;
        const list: any[] = Array.isArray(json?.docuLanguageListResources)
          ? json.docuLanguageListResources
          : [];
        return {
          total,
          items: list
            .filter((r) => r.title && r.eventDate)
            .map((r: any, idx: number) => mapEcResource(r, idx, `ec-live-p${page}`, opts.forcedCountryIso3)),
        };
      })
    );

    const seen = new Set<string>();
    const merged: EuNewsItem[] = [];
    let totalMatching = 0;

    for (const r of responses) {
      totalMatching += r.total;
      for (const item of r.items) {
        const key = item.title.toLowerCase().trim();
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }
    }

    merged.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    return {
      totalMatching: totalMatching || merged.length,
      items: merged.slice(0, pageSize),
    };
  } catch {
    return { totalMatching: 0, items: [] };
  }
}
