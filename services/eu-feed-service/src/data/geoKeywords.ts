import { PolicyArea } from '../types';

export interface CountryGeoEntry {
  iso3: string;
  iso2: string;
  numericId: string; // Matches world-atlas TopoJSON feature.id
  name: string;
  isEuMember: boolean;
  region: 'EU-27' | 'Europe & Neighborhood' | 'Americas' | 'MENA' | 'Asia-Pacific' | 'Sub-Saharan Africa';
  keywords: string[];
}

export const COUNTRIES_GEO: CountryGeoEntry[] = [
  // EU-27 Member States
  { iso3: 'AUT', iso2: 'AT', numericId: '040', name: 'Austria', isEuMember: true, region: 'EU-27', keywords: ['austria', 'austrian', 'vienna'] },
  { iso3: 'BEL', iso2: 'BE', numericId: '056', name: 'Belgium', isEuMember: true, region: 'EU-27', keywords: ['belgium', 'belgian', 'antwerp'] },
  { iso3: 'BGR', iso2: 'BG', numericId: '100', name: 'Bulgaria', isEuMember: true, region: 'EU-27', keywords: ['bulgaria', 'bulgarian', 'sofia'] },
  { iso3: 'HRV', iso2: 'HR', numericId: '191', name: 'Croatia', isEuMember: true, region: 'EU-27', keywords: ['croatia', 'croatian', 'zagreb'] },
  { iso3: 'CYP', iso2: 'CY', numericId: '196', name: 'Cyprus', isEuMember: true, region: 'EU-27', keywords: ['cyprus', 'cypriot', 'nicosia'] },
  { iso3: 'CZE', iso2: 'CZ', numericId: '203', name: 'Czechia', isEuMember: true, region: 'EU-27', keywords: ['czechia', 'czech republic', 'czech', 'prague'] },
  { iso3: 'DNK', iso2: 'DK', numericId: '208', name: 'Denmark', isEuMember: true, region: 'EU-27', keywords: ['denmark', 'danish', 'copenhagen', 'greenland'] },
  { iso3: 'EST', iso2: 'EE', numericId: '233', name: 'Estonia', isEuMember: true, region: 'EU-27', keywords: ['estonia', 'estonian', 'tallinn'] },
  { iso3: 'FIN', iso2: 'FI', numericId: '246', name: 'Finland', isEuMember: true, region: 'EU-27', keywords: ['finland', 'finnish', 'helsinki'] },
  { iso3: 'FRA', iso2: 'FR', numericId: '250', name: 'France', isEuMember: true, region: 'EU-27', keywords: ['france', 'french', 'paris'] },
  { iso3: 'DEU', iso2: 'DE', numericId: '276', name: 'Germany', isEuMember: true, region: 'EU-27', keywords: ['germany', 'german', 'berlin', 'munich'] },
  { iso3: 'GRC', iso2: 'GR', numericId: '300', name: 'Greece', isEuMember: true, region: 'EU-27', keywords: ['greece', 'greek', 'athens'] },
  { iso3: 'HUN', iso2: 'HU', numericId: '348', name: 'Hungary', isEuMember: true, region: 'EU-27', keywords: ['hungary', 'hungarian', 'budapest'] },
  { iso3: 'IRL', iso2: 'IE', numericId: '372', name: 'Ireland', isEuMember: true, region: 'EU-27', keywords: ['ireland', 'irish', 'dublin'] },
  { iso3: 'ITA', iso2: 'IT', numericId: '380', name: 'Italy', isEuMember: true, region: 'EU-27', keywords: ['italy', 'italian', 'rome', 'milan'] },
  { iso3: 'LVA', iso2: 'LV', numericId: '428', name: 'Latvia', isEuMember: true, region: 'EU-27', keywords: ['latvia', 'latvian', 'riga'] },
  { iso3: 'LTU', iso2: 'LT', numericId: '440', name: 'Lithuania', isEuMember: true, region: 'EU-27', keywords: ['lithuania', 'lithuanian', 'vilnius'] },
  { iso3: 'LUX', iso2: 'LU', numericId: '442', name: 'Luxembourg', isEuMember: true, region: 'EU-27', keywords: ['luxembourg', 'luxembourgish'] },
  { iso3: 'MLT', iso2: 'MT', numericId: '470', name: 'Malta', isEuMember: true, region: 'EU-27', keywords: ['malta', 'maltese', 'valletta'] },
  { iso3: 'NLD', iso2: 'NL', numericId: '528', name: 'Netherlands', isEuMember: true, region: 'EU-27', keywords: ['netherlands', 'dutch', 'amsterdam', 'rotterdam', 'utrecht', 'the hague'] },
  { iso3: 'POL', iso2: 'PL', numericId: '616', name: 'Poland', isEuMember: true, region: 'EU-27', keywords: ['poland', 'polish', 'warsaw'] },
  { iso3: 'PRT', iso2: 'PT', numericId: '620', name: 'Portugal', isEuMember: true, region: 'EU-27', keywords: ['portugal', 'portuguese', 'lisbon'] },
  { iso3: 'ROU', iso2: 'RO', numericId: '642', name: 'Romania', isEuMember: true, region: 'EU-27', keywords: ['romania', 'romanian', 'bucharest'] },
  { iso3: 'SVK', iso2: 'SK', numericId: '703', name: 'Slovakia', isEuMember: true, region: 'EU-27', keywords: ['slovakia', 'slovak', 'bratislava'] },
  { iso3: 'SVN', iso2: 'SI', numericId: '705', name: 'Slovenia', isEuMember: true, region: 'EU-27', keywords: ['slovenia', 'slovenian', 'ljubljana'] },
  { iso3: 'ESP', iso2: 'ES', numericId: '724', name: 'Spain', isEuMember: true, region: 'EU-27', keywords: ['spain', 'spanish', 'madrid', 'barcelona'] },
  { iso3: 'SWE', iso2: 'SE', numericId: '752', name: 'Sweden', isEuMember: true, region: 'EU-27', keywords: ['sweden', 'swedish', 'stockholm'] },

  // Europe & EU Neighborhood / Enlargement
  { iso3: 'TUR', iso2: 'TR', numericId: '792', name: 'Türkiye', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['turkey', 'türkiye', 'turkiye', 'turkish', 'ankara', 'istanbul'] },
  { iso3: 'UKR', iso2: 'UA', numericId: '804', name: 'Ukraine', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['ukraine', 'ukrainian', 'kyiv', 'kiev'] },
  { iso3: 'GBR', iso2: 'GB', numericId: '826', name: 'United Kingdom', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['united kingdom', 'britain', 'british', 'uk ', 'london', 'brexit'] },
  { iso3: 'RUS', iso2: 'RU', numericId: '643', name: 'Russia', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['russia', 'russian', 'moscow', 'kremlin'] },
  { iso3: 'NOR', iso2: 'NO', numericId: '578', name: 'Norway', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['norway', 'norwegian', 'oslo'] },
  { iso3: 'CHE', iso2: 'CH', numericId: '756', name: 'Switzerland', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['switzerland', 'swiss', 'bern', 'geneva', 'zurich'] },
  { iso3: 'SRB', iso2: 'RS', numericId: '688', name: 'Serbia', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['serbia', 'serbian', 'belgrade'] },
  { iso3: 'MDA', iso2: 'MD', numericId: '498', name: 'Moldova', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['moldova', 'moldovan', 'chisinau'] },
  { iso3: 'GEO', iso2: 'GE', numericId: '268', name: 'Georgia', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['georgia', 'georgian', 'tbilisi'] },
  { iso3: 'ALB', iso2: 'AL', numericId: '008', name: 'Albania', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['albania', 'albanian', 'tirana'] },
  { iso3: 'MNE', iso2: 'ME', numericId: '499', name: 'Montenegro', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['montenegro', 'podgorica'] },
  { iso3: 'BIH', iso2: 'BA', numericId: '070', name: 'Bosnia & Herzegovina', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['bosnia', 'herzegovina', 'sarajevo'] },
  { iso3: 'MKD', iso2: 'MK', numericId: '807', name: 'North Macedonia', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['north macedonia', 'skopje'] },
  { iso3: 'BLR', iso2: 'BY', numericId: '112', name: 'Belarus', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['belarus', 'belarusian', 'minsk'] },
  { iso3: 'ARM', iso2: 'AM', numericId: '051', name: 'Armenia', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['armenia', 'armenian', 'yerevan'] },
  { iso3: 'AZE', iso2: 'AZ', numericId: '031', name: 'Azerbaijan', isEuMember: false, region: 'Europe & Neighborhood', keywords: ['azerbaijan', 'baku'] },

  // Americas
  { iso3: 'USA', iso2: 'US', numericId: '840', name: 'United States', isEuMember: false, region: 'Americas', keywords: ['united states', 'u.s.', 'us ', 'usa', 'washington', 'american', 'transatlantic'] },
  { iso3: 'CAN', iso2: 'CA', numericId: '124', name: 'Canada', isEuMember: false, region: 'Americas', keywords: ['canada', 'canadian', 'ottawa'] },
  { iso3: 'BRA', iso2: 'BR', numericId: '076', name: 'Brazil', isEuMember: false, region: 'Americas', keywords: ['brazil', 'brazilian', 'brasilia', 'mercosur'] },
  { iso3: 'ARG', iso2: 'AR', numericId: '032', name: 'Argentina', isEuMember: false, region: 'Americas', keywords: ['argentina', 'argentine', 'buenos aires'] },
  { iso3: 'MEX', iso2: 'MX', numericId: '484', name: 'Mexico', isEuMember: false, region: 'Americas', keywords: ['mexico', 'mexican'] },
  { iso3: 'VEN', iso2: 'VE', numericId: '862', name: 'Venezuela', isEuMember: false, region: 'Americas', keywords: ['venezuela', 'caracas'] },

  // MENA
  { iso3: 'ISR', iso2: 'IL', numericId: '376', name: 'Israel', isEuMember: false, region: 'MENA', keywords: ['israel', 'israeli', 'tel aviv', 'jerusalem'] },
  { iso3: 'PSE', iso2: 'PS', numericId: '275', name: 'Palestine', isEuMember: false, region: 'MENA', keywords: ['palestine', 'palestinian', 'gaza', 'west bank'] },
  { iso3: 'EGY', iso2: 'EG', numericId: '818', name: 'Egypt', isEuMember: false, region: 'MENA', keywords: ['egypt', 'egyptian', 'cairo'] },
  { iso3: 'IRN', iso2: 'IR', numericId: '364', name: 'Iran', isEuMember: false, region: 'MENA', keywords: ['iran', 'iranian', 'tehran'] },
  { iso3: 'SYR', iso2: 'SY', numericId: '760', name: 'Syria', isEuMember: false, region: 'MENA', keywords: ['syria', 'syrian', 'damascus'] },
  { iso3: 'LBN', iso2: 'LB', numericId: '422', name: 'Lebanon', isEuMember: false, region: 'MENA', keywords: ['lebanon', 'lebanese', 'beirut'] },
  { iso3: 'MAR', iso2: 'MA', numericId: '504', name: 'Morocco', isEuMember: false, region: 'MENA', keywords: ['morocco', 'moroccan', 'rabat'] },
  { iso3: 'TUN', iso2: 'TN', numericId: '788', name: 'Tunisia', isEuMember: false, region: 'MENA', keywords: ['tunisia', 'tunisian'] },
  { iso3: 'SAU', iso2: 'SA', numericId: '682', name: 'Saudi Arabia', isEuMember: false, region: 'MENA', keywords: ['saudi arabia', 'riyadh'] },

  // Asia-Pacific
  { iso3: 'CHN', iso2: 'CN', numericId: '156', name: 'China', isEuMember: false, region: 'Asia-Pacific', keywords: ['china', 'chinese', 'beijing', 'taiwan strait'] },
  { iso3: 'IND', iso2: 'IN', numericId: '356', name: 'India', isEuMember: false, region: 'Asia-Pacific', keywords: ['india', 'indian', 'new delhi'] },
  { iso3: 'JPN', iso2: 'JP', numericId: '392', name: 'Japan', isEuMember: false, region: 'Asia-Pacific', keywords: ['japan', 'japanese', 'tokyo'] },
  { iso3: 'KOR', iso2: 'KR', numericId: '410', name: 'South Korea', isEuMember: false, region: 'Asia-Pacific', keywords: ['south korea', 'korean', 'seoul'] },
  { iso3: 'AUS', iso2: 'AU', numericId: '036', name: 'Australia', isEuMember: false, region: 'Asia-Pacific', keywords: ['australia', 'australian', 'canberra'] },
  { iso3: 'TWN', iso2: 'TW', numericId: '158', name: 'Taiwan', isEuMember: false, region: 'Asia-Pacific', keywords: ['taiwan', 'taipei'] },

  // Sub-Saharan Africa
  { iso3: 'ZAF', iso2: 'ZA', numericId: '710', name: 'South Africa', isEuMember: false, region: 'Sub-Saharan Africa', keywords: ['south africa', 'pretoria'] },
  { iso3: 'NGA', iso2: 'NG', numericId: '566', name: 'Nigeria', isEuMember: false, region: 'Sub-Saharan Africa', keywords: ['nigeria', 'nigerian', 'abuja'] },
  { iso3: 'SDN', iso2: 'SD', numericId: '729', name: 'Sudan', isEuMember: false, region: 'Sub-Saharan Africa', keywords: ['sudan', 'sudanese', 'khartoum'] },
  { iso3: 'COD', iso2: 'CD', numericId: '180', name: 'DR Congo', isEuMember: false, region: 'Sub-Saharan Africa', keywords: ['congo', 'kinshasa'] },
  { iso3: 'ETH', iso2: 'ET', numericId: '231', name: 'Ethiopia', isEuMember: false, region: 'Sub-Saharan Africa', keywords: ['ethiopia', 'addis ababa'] },
];

export const COUNTRY_BY_ISO3 = new Map(COUNTRIES_GEO.map((c) => [c.iso3, c]));
export const COUNTRY_BY_ISO2 = new Map(COUNTRIES_GEO.map((c) => [c.iso2, c]));

export const POLICY_KEYWORDS: Record<PolicyArea, string[]> = {
  'Monetary Policy': [
    'interest rate', 'inflation', 'euro area', 'eurozone', 'ecb', 'monetary policy',
    'central bank', 'deposit facility', 'digital euro', 'liquidity', 'banking supervision', 'governing council',
  ],
  'Digital & AI': [
    'artificial intelligence', 'ai act', 'digital', 'cyber', 'semiconductor', 'chips',
    'data protection', 'gdpr', 'platform', 'dma', 'dsa', 'tech', 'cloud', 'algorithm',
  ],
  'Climate & Energy': [
    'climate', 'green deal', 'emissions', 'carbon', 'cbam', 'renewable', 'energy',
    'hydrogen', 'nature restoration', 'biodiversity', 'clean tech', 'net-zero', 'electricity', 'gas',
  ],
  'Enlargement & Neighborhood': [
    'enlargement', 'accession', 'candidate', 'western balkans', 'customs union',
    'türkiye', 'turkey', 'moldova', 'albania', 'serbia', 'montenegro', 'georgia', 'neighborhood', 'neighbourhood',
  ],
  'Foreign Policy & Security': [
    'sanctions', 'defence', 'defense', 'security', 'nato', 'ukraine', 'russia', 'gaza',
    'middle east', 'foreign affairs', 'peace', 'humanitarian', 'military', 'geopolitical', 'hybrid threat',
  ],
  'Rule of Law & Democracy': [
    'rule of law', 'human rights', 'democracy', 'asylum', 'migration', 'schengen',
    'parliament', 'election', 'court of justice', 'transparency', 'anti-corruption', 'media freedom',
  ],
  'Economy & Trade': [
    'trade', 'tariff', 'single market', 'competitiveness', 'budget', 'gdp', 'investment',
    'state aid', 'antitrust', 'merger', 'mercosur', 'industry', 'cohesion', 'recovery', 'customs', 'agriculture',
  ],
};
