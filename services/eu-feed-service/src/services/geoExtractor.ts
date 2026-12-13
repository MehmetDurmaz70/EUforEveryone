import { COUNTRIES_GEO, POLICY_KEYWORDS } from '../data/geoKeywords';
import { InstitutionId, PolicyArea } from '../types';

export interface GeoAnalysisResult {
  countries: string[];
  countryNames: string[];
  region: string;
  policyArea: PolicyArea;
  procedureRef?: string;
}

const PROCEDURE_REGEX = /\b(20\d{2}\/\d{4}\((?:COD|CNS|APP|INI|NLE|RSP)\))/i;

const REGIONAL_HINTS: Array<{ regex: RegExp; iso3s: string[]; region: string }> = [
  { regex: /\b(sub-saharan africa|african union|sahel|horn of africa|west africa|east africa)\b/i, iso3s: ['ETH', 'KEN', 'SDN', 'SEN'], region: 'Africa' },
  { regex: /\b(middle east|gaza|levant|red sea)\b/i, iso3s: ['PSE', 'ISR', 'EGY', 'LBN'], region: 'MENA' },
  { regex: /\b(mercosur|latin america|caribbean)\b/i, iso3s: ['BRA', 'ARG', 'COL'], region: 'Americas' },
  { regex: /\b(indo-pacific|asean|south asia)\b/i, iso3s: ['IND', 'IDN', 'JPN', 'VNM'], region: 'Asia-Pacific' },
  { regex: /\b(western balkans|enlargement package)\b/i, iso3s: ['SRB', 'ALB', 'MNE', 'BIH'], region: 'Europe & Neighborhood' },
];

export function extractGeoAndPolicy(
  title: string,
  description: string,
  institution: InstitutionId
): GeoAnalysisResult {
  const combined = ` ${title} ${description} `.toLowerCase();
  const matchedCodes: string[] = [];
  const matchedNames: string[] = [];
  let detectedRegion = 'EU-Wide';

  for (const country of COUNTRIES_GEO) {
    for (const kw of country.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, 'i');
      if (regex.test(combined)) {
        if (!matchedCodes.includes(country.iso3)) {
          matchedCodes.push(country.iso3);
          matchedNames.push(country.name);
          if (detectedRegion === 'EU-Wide') {
            detectedRegion = country.region;
          }
        }
        break;
      }
    }
  }

  // Regional fallback if broad region is named without explicit country
  if (matchedCodes.length === 0) {
    for (const hint of REGIONAL_HINTS) {
      if (hint.regex.test(combined)) {
        detectedRegion = hint.region;
        for (const code of hint.iso3s) {
          const c = COUNTRIES_GEO.find((x) => x.iso3 === code);
          if (c && !matchedCodes.includes(c.iso3)) {
            matchedCodes.push(c.iso3);
            matchedNames.push(c.name);
          }
        }
        break;
      }
    }
  }

  // Eurozone ECB statements map across major Eurozone hubs
  if (matchedCodes.length === 0 && institution === 'ecb') {
    if (combined.includes('euro area') || combined.includes('eurozone') || combined.includes('ecb')) {
      detectedRegion = 'EU-27';
      for (const code of ['DEU', 'FRA', 'ITA', 'ESP', 'NLD']) {
        const entry = COUNTRIES_GEO.find((c) => c.iso3 === code);
        if (entry) {
          matchedCodes.push(entry.iso3);
          matchedNames.push(entry.name);
        }
      }
    }
  }

  // NOTE: We intentionally do NOT dump untagged EU-wide bulletins onto Belgium (BEL).
  // They stay tagged as region: 'EU-Wide' with countries: [] so Belgium isn't artificially inflated!

  let bestArea: PolicyArea = institution === 'ecb' ? 'Monetary Policy' : 'Economy & Trade';
  let bestScore = 0;

  (Object.keys(POLICY_KEYWORDS) as PolicyArea[]).forEach((area) => {
    const kws = POLICY_KEYWORDS[area];
    let score = 0;
    for (const kw of kws) {
      if (combined.includes(kw)) {
        score += title.toLowerCase().includes(kw) ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestArea = area;
    }
  });

  const procMatch = `${title} ${description}`.match(PROCEDURE_REGEX);

  return {
    countries: matchedCodes.slice(0, 6),
    countryNames: matchedNames.slice(0, 6),
    region: detectedRegion,
    policyArea: bestArea,
    procedureRef: procMatch ? procMatch[1].toUpperCase() : undefined,
  };
}
