import { COUNTRIES_GEO, POLICY_KEYWORDS } from '../data/geoKeywords';
import { GeoScope, InstitutionId, PolicyArea } from '../types';

export interface GeoAnalysisResult {
  countries: string[];
  countryNames: string[];
  geoScope: GeoScope;
  region: string;
  regions: string[];
  policyArea: PolicyArea;
  procedureRef?: string;
}

const PROCEDURE_REGEX = /\b(20\d{2}\/\d{4}\((?:COD|CNS|APP|INI|NLE|RSP)\))/i;

export const REGIONAL_SCOPES: Array<{ regex: RegExp; region: string }> = [
  { regex: /\b(black sea|cross-regional security|caucasus)\b/i, region: 'Black Sea' },
  { regex: /\b(middle east|gaza|levant|red sea|mena|persian gulf|mediterranean)\b/i, region: 'Middle East' },
  { regex: /\b(sub-saharan africa|african union|africa|sahel|horn of africa|west africa|east africa|great lakes)\b/i, region: 'Africa' },
  { regex: /\b(western balkans|balkan|enlargement package)\b/i, region: 'Western Balkans' },
  { regex: /\b(indo-pacific|asean|south asia|east asia|asia-pacific)\b/i, region: 'Indo-Pacific' },
  { regex: /\b(mercosur|latin america|caribbean|celac|americas)\b/i, region: 'Americas' },
  { regex: /\b(eastern partnership|eastern flank|eastern neighbourhood)\b/i, region: 'Eastern Partnership' },
];

export function extractGeoAndPolicy(
  title: string,
  description: string,
  institution: InstitutionId,
  fullText = ''
): GeoAnalysisResult {
  const combined = ` ${title} ${description} ${fullText} `.toLowerCase();
  const matchedCodes: string[] = [];
  const matchedNames: string[] = [];
  const matchedRegions: string[] = [];

  // 1. Direct country mentions across title + description + full body
  for (const country of COUNTRIES_GEO) {
    for (const kw of country.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z\\u00c0-\\u024f])${escaped}([^a-z\\u00c0-\\u024f]|$)`, 'i');
      if (regex.test(combined)) {
        if (!matchedCodes.includes(country.iso3)) {
          matchedCodes.push(country.iso3);
          matchedNames.push(country.name);
        }
        break;
      }
    }
  }

  // 2. Explicit Regional / Continental scopes
  for (const hint of REGIONAL_SCOPES) {
    if (hint.regex.test(combined) && !matchedRegions.includes(hint.region)) {
      matchedRegions.push(hint.region);
    }
  }

  // 3. Determine clean 3-layer GeoScope (NO fake country padding!)
  let geoScope: GeoScope = 'eu-wide';
  let primaryRegion = 'EU-Wide';

  if (matchedCodes.length > 0) {
    geoScope = 'country';
    const firstCountry = COUNTRIES_GEO.find((c) => c.iso3 === matchedCodes[0]);
    primaryRegion = matchedRegions[0] || firstCountry?.region || 'Europe & Neighborhood';
    if (!matchedRegions.includes(primaryRegion)) {
      matchedRegions.push(primaryRegion);
    }
  } else if (matchedRegions.length > 0) {
    geoScope = 'region';
    primaryRegion = matchedRegions[0];
  } else {
    geoScope = 'eu-wide';
    primaryRegion = 'EU-Wide';
    matchedRegions.push('EU-Wide');
    if (institution === 'ecb' || combined.includes('euro area') || combined.includes('eurozone')) {
      if (!matchedRegions.includes('Eurozone')) matchedRegions.push('Eurozone');
    }
  }

  // 4. Policy area scoring (title counts double)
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

  const procMatch = `${title} ${description} ${fullText}`.match(PROCEDURE_REGEX);

  return {
    countries: matchedCodes.slice(0, 10),
    countryNames: matchedNames.slice(0, 10),
    geoScope,
    region: primaryRegion,
    regions: matchedRegions,
    policyArea: bestArea,
    procedureRef: procMatch ? procMatch[1].toUpperCase() : undefined,
  };
}
