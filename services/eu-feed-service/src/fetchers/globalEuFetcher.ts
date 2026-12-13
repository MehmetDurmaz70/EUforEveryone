import { COUNTRY_BY_ISO3 } from '../data/geoKeywords';
import { extractGeoAndPolicy } from '../services/geoExtractor';
import { EuNewsItem, SourceHealth } from '../types';

const ECHO_RELIEFWEB_URL =
  'https://api.reliefweb.int/v1/reports?appname=euforcitizens-mis233&filter[field]=source.shortname&filter[value]=ECHO&limit=18&sort[]=date:desc&fields[include][]=title&fields[include][]=body&fields[include][]=url&fields[include][]=date.created&fields[include][]=country.iso3&fields[include][]=country.name';

function cleanMarkdown(raw: string): string {
  return (raw || '')
    .replace(/[#*_>`]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchGlobalEuAidReports(): Promise<{
  items: EuNewsItem[];
  health: SourceHealth;
}> {
  const checkedAt = new Date().toISOString();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(ECHO_RELIEFWEB_URL, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EUforCitizens-MIS233/1.0',
      },
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json: any = await res.json();
    const rows: any[] = Array.isArray(json?.data) ? json.data : [];

    const items: EuNewsItem[] = rows.map((row: any, idx: number) => {
      const f = row.fields || {};
      const title = String(f.title || `EU Humanitarian Aid (ECHO) Report #${idx + 1}`).trim();
      const body = cleanMarkdown(String(f.body || title));
      const url = String(f.url || 'https://civil-protection-humanitarian-aid.ec.europa.eu/');
      const publishedAt = f.date?.created
        ? new Date(f.date.created).toISOString()
        : checkedAt;

      const apiCountries: Array<{ iso3?: string; name?: string }> = Array.isArray(f.country)
        ? f.country
        : [];
      const countries: string[] = [];
      const countryNames: string[] = [];
      let region = 'Global';

      for (const c of apiCountries) {
        const code = String(c.iso3 || '').toUpperCase();
        if (code && !countries.includes(code)) {
          countries.push(code);
          const known = COUNTRY_BY_ISO3.get(code);
          countryNames.push(known?.name || String(c.name || code));
          if (region === 'Global' && known?.region) {
            region = known.region;
          }
        }
      }

      const geo = extractGeoAndPolicy(title, body, 'commission');
      if (countries.length === 0) {
        countries.push(...geo.countries);
        countryNames.push(...geo.countryNames);
        region = geo.region;
      }

      return {
        id: `echo-${row.id || idx}`,
        institution: 'commission',
        institutionName: 'European Commission (ECHO Global Aid)',
        title,
        description: body.slice(0, 750),
        fullText: body.length > 140 ? body.slice(0, 2800) : undefined,
        url,
        publishedAt,
        countries: countries.slice(0, 5),
        countryNames: countryNames.slice(0, 5),
        geoScope: countries.length > 0 ? 'country' : geo.geoScope,
        region,
        regions: Array.from(new Set([region, ...geo.regions])),
        policyArea: 'Global Aid & Development',
        isLiveFetched: true,
      };
    });

    if (items.length === 0) throw new Error('0 ECHO reports parsed');

    return {
      items,
      health: {
        source: 'EU Humanitarian Aid & Global Ops (ECHO / ReliefWeb)',
        institution: 'global',
        url: ECHO_RELIEFWEB_URL,
        status: 'live',
        itemCount: items.length,
        lastChecked: checkedAt,
      },
    };
  } catch (err) {
    return {
      items: [],
      health: {
        source: 'EU Humanitarian Aid & Global Ops (ECHO / ReliefWeb)',
        institution: 'global',
        url: ECHO_RELIEFWEB_URL,
        status: 'fallback',
        itemCount: 0,
        lastChecked: checkedAt,
        error: err instanceof Error ? err.message : 'Unknown error',
      },
    };
  }
}
