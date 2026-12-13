import { COUNTRIES_GEO, POLICY_KEYWORDS } from '../data/geoKeywords';
import { InstitutionId, PolicyArea } from '../types';

export interface GeoAnalysisResult {
  countries: string[];
  countryNames: string[];
  policyArea: PolicyArea;
  procedureRef?: string;
}

const PROCEDURE_REGEX = /\b(20\d{2}\/\d{4}\((?:COD|CNS|APP|INI|NLE|RSP)\))\b/i;

export function extractGeoAndPolicy(
  title: string,
  description: string,
  institution: InstitutionId
): GeoAnalysisResult {
  const combined = ` ${title} ${description} `.toLowerCase();
  const matchedCodes: string[] = [];
  const matchedNames: string[] = [];

  for (const country of COUNTRIES_GEO) {
    for (const kw of country.keywords) {
      // Word-boundary friendly check to avoid false positives (e.g., "iran" inside "iranian" is fine, "us " is padded)
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, 'i');
      if (regex.test(combined)) {
        if (!matchedCodes.includes(country.iso3)) {
          matchedCodes.push(country.iso3);
          matchedNames.push(country.name);
        }
        break;
      }
    }
  }

  // If ECB mentions euro area / eurozone without specific country, tag key Eurozone hub (DEU, FRA, NLD, ITA, ESP)
  if (matchedCodes.length === 0 && institution === 'ecb') {
    if (combined.includes('euro area') || combined.includes('eurozone') || combined.includes('ecb')) {
      for (const code of ['DEU', 'FRA', 'ITA', 'ESP', 'NLD']) {
        const entry = COUNTRIES_GEO.find((c) => c.iso3 === code);
        if (entry) {
          matchedCodes.push(entry.iso3);
          matchedNames.push(entry.name);
        }
      }
    }
  }

  // If EU-wide policy with no explicit country mentioned, assign headquarters hub so it remains map-inspectable
  if (matchedCodes.length === 0) {
    if (institution === 'parliament') {
      matchedCodes.push('FRA', 'BEL');
      matchedNames.push('France', 'Belgium');
    } else if (institution === 'ecb') {
      matchedCodes.push('DEU');
      matchedNames.push('Germany');
    } else {
      matchedCodes.push('BEL');
      matchedNames.push('Belgium');
    }
  }

  // Score policy areas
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
    policyArea: bestArea,
    procedureRef: procMatch ? procMatch[1].toUpperCase() : undefined,
  };
}
