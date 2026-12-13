export interface CountryMeta {
  numericId: string;
  iso3: string;
  name: string;
  isEuMember: boolean;
  region: string;
}

export const COUNTRY_META_LIST: CountryMeta[] = [
  // EU-27
  { numericId: '040', iso3: 'AUT', name: 'Austria', isEuMember: true, region: 'EU-27' },
  { numericId: '056', iso3: 'BEL', name: 'Belgium', isEuMember: true, region: 'EU-27' },
  { numericId: '100', iso3: 'BGR', name: 'Bulgaria', isEuMember: true, region: 'EU-27' },
  { numericId: '191', iso3: 'HRV', name: 'Croatia', isEuMember: true, region: 'EU-27' },
  { numericId: '196', iso3: 'CYP', name: 'Cyprus', isEuMember: true, region: 'EU-27' },
  { numericId: '203', iso3: 'CZE', name: 'Czechia', isEuMember: true, region: 'EU-27' },
  { numericId: '208', iso3: 'DNK', name: 'Denmark', isEuMember: true, region: 'EU-27' },
  { numericId: '233', iso3: 'EST', name: 'Estonia', isEuMember: true, region: 'EU-27' },
  { numericId: '246', iso3: 'FIN', name: 'Finland', isEuMember: true, region: 'EU-27' },
  { numericId: '250', iso3: 'FRA', name: 'France', isEuMember: true, region: 'EU-27' },
  { numericId: '276', iso3: 'DEU', name: 'Germany', isEuMember: true, region: 'EU-27' },
  { numericId: '300', iso3: 'GRC', name: 'Greece', isEuMember: true, region: 'EU-27' },
  { numericId: '348', iso3: 'HUN', name: 'Hungary', isEuMember: true, region: 'EU-27' },
  { numericId: '372', iso3: 'IRL', name: 'Ireland', isEuMember: true, region: 'EU-27' },
  { numericId: '380', iso3: 'ITA', name: 'Italy', isEuMember: true, region: 'EU-27' },
  { numericId: '428', iso3: 'LVA', name: 'Latvia', isEuMember: true, region: 'EU-27' },
  { numericId: '440', iso3: 'LTU', name: 'Lithuania', isEuMember: true, region: 'EU-27' },
  { numericId: '442', iso3: 'LUX', name: 'Luxembourg', isEuMember: true, region: 'EU-27' },
  { numericId: '470', iso3: 'MLT', name: 'Malta', isEuMember: true, region: 'EU-27' },
  { numericId: '528', iso3: 'NLD', name: 'Netherlands', isEuMember: true, region: 'EU-27' },
  { numericId: '616', iso3: 'POL', name: 'Poland', isEuMember: true, region: 'EU-27' },
  { numericId: '620', iso3: 'PRT', name: 'Portugal', isEuMember: true, region: 'EU-27' },
  { numericId: '642', iso3: 'ROU', name: 'Romania', isEuMember: true, region: 'EU-27' },
  { numericId: '703', iso3: 'SVK', name: 'Slovakia', isEuMember: true, region: 'EU-27' },
  { numericId: '705', iso3: 'SVN', name: 'Slovenia', isEuMember: true, region: 'EU-27' },
  { numericId: '724', iso3: 'ESP', name: 'Spain', isEuMember: true, region: 'EU-27' },
  { numericId: '752', iso3: 'SWE', name: 'Sweden', isEuMember: true, region: 'EU-27' },

  // Europe & Neighborhood
  { numericId: '792', iso3: 'TUR', name: 'Türkiye', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '804', iso3: 'UKR', name: 'Ukraine', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '826', iso3: 'GBR', name: 'United Kingdom', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '643', iso3: 'RUS', name: 'Russia', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '578', iso3: 'NOR', name: 'Norway', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '756', iso3: 'CHE', name: 'Switzerland', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '688', iso3: 'SRB', name: 'Serbia', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '498', iso3: 'MDA', name: 'Moldova', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '268', iso3: 'GEO', name: 'Georgia', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '008', iso3: 'ALB', name: 'Albania', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '499', iso3: 'MNE', name: 'Montenegro', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '070', iso3: 'BIH', name: 'Bosnia & Herzegovina', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '807', iso3: 'MKD', name: 'North Macedonia', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '112', iso3: 'BLR', name: 'Belarus', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '051', iso3: 'ARM', name: 'Armenia', isEuMember: false, region: 'Europe & Neighborhood' },
  { numericId: '031', iso3: 'AZE', name: 'Azerbaijan', isEuMember: false, region: 'Europe & Neighborhood' },

  // Africa
  { numericId: '710', iso3: 'ZAF', name: 'South Africa', isEuMember: false, region: 'Africa' },
  { numericId: '566', iso3: 'NGA', name: 'Nigeria', isEuMember: false, region: 'Africa' },
  { numericId: '404', iso3: 'KEN', name: 'Kenya', isEuMember: false, region: 'Africa' },
  { numericId: '231', iso3: 'ETH', name: 'Ethiopia', isEuMember: false, region: 'Africa' },
  { numericId: '729', iso3: 'SDN', name: 'Sudan', isEuMember: false, region: 'Africa' },
  { numericId: '728', iso3: 'SSD', name: 'South Sudan', isEuMember: false, region: 'Africa' },
  { numericId: '180', iso3: 'COD', name: 'DR Congo', isEuMember: false, region: 'Africa' },
  { numericId: '706', iso3: 'SOM', name: 'Somalia', isEuMember: false, region: 'Africa' },
  { numericId: '148', iso3: 'TCD', name: 'Chad', isEuMember: false, region: 'Africa' },
  { numericId: '466', iso3: 'MLI', name: 'Mali', isEuMember: false, region: 'Africa' },
  { numericId: '562', iso3: 'NER', name: 'Niger', isEuMember: false, region: 'Africa' },
  { numericId: '854', iso3: 'BFA', name: 'Burkina Faso', isEuMember: false, region: 'Africa' },
  { numericId: '686', iso3: 'SEN', name: 'Senegal', isEuMember: false, region: 'Africa' },
  { numericId: '288', iso3: 'GHA', name: 'Ghana', isEuMember: false, region: 'Africa' },
  { numericId: '508', iso3: 'MOZ', name: 'Mozambique', isEuMember: false, region: 'Africa' },
  { numericId: '024', iso3: 'AGO', name: 'Angola', isEuMember: false, region: 'Africa' },
  { numericId: '834', iso3: 'TZA', name: 'Tanzania', isEuMember: false, region: 'Africa' },
  { numericId: '800', iso3: 'UGA', name: 'Uganda', isEuMember: false, region: 'Africa' },
  { numericId: '646', iso3: 'RWA', name: 'Rwanda', isEuMember: false, region: 'Africa' },
  { numericId: '120', iso3: 'CMR', name: 'Cameroon', isEuMember: false, region: 'Africa' },
  { numericId: '516', iso3: 'NAM', name: 'Namibia', isEuMember: false, region: 'Africa' },

  // MENA
  { numericId: '376', iso3: 'ISR', name: 'Israel', isEuMember: false, region: 'MENA' },
  { numericId: '275', iso3: 'PSE', name: 'Palestine', isEuMember: false, region: 'MENA' },
  { numericId: '818', iso3: 'EGY', name: 'Egypt', isEuMember: false, region: 'MENA' },
  { numericId: '364', iso3: 'IRN', name: 'Iran', isEuMember: false, region: 'MENA' },
  { numericId: '760', iso3: 'SYR', name: 'Syria', isEuMember: false, region: 'MENA' },
  { numericId: '422', iso3: 'LBN', name: 'Lebanon', isEuMember: false, region: 'MENA' },
  { numericId: '400', iso3: 'JOR', name: 'Jordan', isEuMember: false, region: 'MENA' },
  { numericId: '887', iso3: 'YEM', name: 'Yemen', isEuMember: false, region: 'MENA' },
  { numericId: '368', iso3: 'IRQ', name: 'Iraq', isEuMember: false, region: 'MENA' },
  { numericId: '504', iso3: 'MAR', name: 'Morocco', isEuMember: false, region: 'MENA' },
  { numericId: '788', iso3: 'TUN', name: 'Tunisia', isEuMember: false, region: 'MENA' },
  { numericId: '434', iso3: 'LBY', name: 'Libya', isEuMember: false, region: 'MENA' },
  { numericId: '012', iso3: 'DZA', name: 'Algeria', isEuMember: false, region: 'MENA' },
  { numericId: '682', iso3: 'SAU', name: 'Saudi Arabia', isEuMember: false, region: 'MENA' },

  // Americas
  { numericId: '840', iso3: 'USA', name: 'United States', isEuMember: false, region: 'Americas' },
  { numericId: '124', iso3: 'CAN', name: 'Canada', isEuMember: false, region: 'Americas' },
  { numericId: '076', iso3: 'BRA', name: 'Brazil', isEuMember: false, region: 'Americas' },
  { numericId: '032', iso3: 'ARG', name: 'Argentina', isEuMember: false, region: 'Americas' },
  { numericId: '484', iso3: 'MEX', name: 'Mexico', isEuMember: false, region: 'Americas' },
  { numericId: '170', iso3: 'COL', name: 'Colombia', isEuMember: false, region: 'Americas' },
  { numericId: '152', iso3: 'CHL', name: 'Chile', isEuMember: false, region: 'Americas' },
  { numericId: '862', iso3: 'VEN', name: 'Venezuela', isEuMember: false, region: 'Americas' },
  { numericId: '332', iso3: 'HTI', name: 'Haiti', isEuMember: false, region: 'Americas' },

  // Asia-Pacific
  { numericId: '156', iso3: 'CHN', name: 'China', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '356', iso3: 'IND', name: 'India', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '392', iso3: 'JPN', name: 'Japan', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '410', iso3: 'KOR', name: 'South Korea', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '036', iso3: 'AUS', name: 'Australia', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '158', iso3: 'TWN', name: 'Taiwan', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '360', iso3: 'IDN', name: 'Indonesia', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '704', iso3: 'VNM', name: 'Vietnam', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '608', iso3: 'PHL', name: 'Philippines', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '050', iso3: 'BGD', name: 'Bangladesh', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '004', iso3: 'AFG', name: 'Afghanistan', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '104', iso3: 'MMR', name: 'Myanmar', isEuMember: false, region: 'Asia-Pacific' },

  // Additional Global Countries (1985–2026 Full EU Archive Coverage)
  { numericId: '604', iso3: 'PER', name: 'Peru', isEuMember: false, region: 'Americas' },
  { numericId: '218', iso3: 'ECU', name: 'Ecuador', isEuMember: false, region: 'Americas' },
  { numericId: '068', iso3: 'BOL', name: 'Bolivia', isEuMember: false, region: 'Americas' },
  { numericId: '858', iso3: 'URY', name: 'Uruguay', isEuMember: false, region: 'Americas' },
  { numericId: '600', iso3: 'PRY', name: 'Paraguay', isEuMember: false, region: 'Americas' },
  { numericId: '192', iso3: 'CUB', name: 'Cuba', isEuMember: false, region: 'Americas' },
  { numericId: '591', iso3: 'PAN', name: 'Panama', isEuMember: false, region: 'Americas' },
  { numericId: '188', iso3: 'CRI', name: 'Costa Rica', isEuMember: false, region: 'Americas' },
  { numericId: '320', iso3: 'GTM', name: 'Guatemala', isEuMember: false, region: 'Americas' },
  { numericId: '214', iso3: 'DOM', name: 'Dominican Republic', isEuMember: false, region: 'Americas' },
  { numericId: '586', iso3: 'PAK', name: 'Pakistan', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '764', iso3: 'THA', name: 'Thailand', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '458', iso3: 'MYS', name: 'Malaysia', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '554', iso3: 'NZL', name: 'New Zealand', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '398', iso3: 'KAZ', name: 'Kazakhstan', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '860', iso3: 'UZB', name: 'Uzbekistan', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '496', iso3: 'MNG', name: 'Mongolia', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '144', iso3: 'LKA', name: 'Sri Lanka', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '524', iso3: 'NPL', name: 'Nepal', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '116', iso3: 'KHM', name: 'Cambodia', isEuMember: false, region: 'Asia-Pacific' },
  { numericId: '784', iso3: 'ARE', name: 'United Arab Emirates', isEuMember: false, region: 'MENA' },
  { numericId: '634', iso3: 'QAT', name: 'Qatar', isEuMember: false, region: 'MENA' },
  { numericId: '512', iso3: 'OMN', name: 'Oman', isEuMember: false, region: 'MENA' },
  { numericId: '414', iso3: 'KWT', name: 'Kuwait', isEuMember: false, region: 'MENA' },
  { numericId: '894', iso3: 'ZMB', name: 'Zambia', isEuMember: false, region: 'Africa' },
  { numericId: '716', iso3: 'ZWE', name: 'Zimbabwe', isEuMember: false, region: 'Africa' },
  { numericId: '072', iso3: 'BWA', name: 'Botswana', isEuMember: false, region: 'Africa' },
  { numericId: '450', iso3: 'MDG', name: 'Madagascar', isEuMember: false, region: 'Africa' },
  { numericId: '384', iso3: 'CIV', name: 'Côte d\'Ivoire', isEuMember: false, region: 'Africa' },
  { numericId: '352', iso3: 'ISL', name: 'Iceland', isEuMember: false, region: 'Europe & Neighborhood' },
];

export const BY_NUMERIC_ID = new Map(COUNTRY_META_LIST.map((c) => [c.numericId, c]));
export const BY_ISO3 = new Map(COUNTRY_META_LIST.map((c) => [c.iso3, c]));

// Multi-region geopolitical memberships (countries like Türkiye, Egypt, Ukraine, Greece belong to multiple EU scopes!)
export const MULTI_REGION_MAP: Record<string, string[]> = {
  TUR: ['Europe & Neighborhood', 'Black Sea', 'Middle East'],
  EGY: ['Africa', 'Middle East'],
  MAR: ['Africa', 'Middle East'],
  TUN: ['Africa', 'Middle East'],
  LBY: ['Africa', 'Middle East'],
  DZA: ['Africa', 'Middle East'],
  UKR: ['Europe & Neighborhood', 'Black Sea'],
  GEO: ['Europe & Neighborhood', 'Black Sea'],
  RUS: ['Europe & Neighborhood', 'Black Sea'],
  ARM: ['Europe & Neighborhood', 'Black Sea'],
  AZE: ['Europe & Neighborhood', 'Black Sea'],
  MDA: ['Europe & Neighborhood', 'Black Sea'],
  ROU: ['EU-27', 'Black Sea'],
  BGR: ['EU-27', 'Black Sea', 'Western Balkans'],
  GRC: ['EU-27', 'Middle East', 'Western Balkans'],
  CYP: ['EU-27', 'Middle East'],
  HRV: ['EU-27', 'Western Balkans'],
  SVN: ['EU-27', 'Western Balkans'],
  SRB: ['Europe & Neighborhood', 'Western Balkans'],
  ALB: ['Europe & Neighborhood', 'Western Balkans'],
  MNE: ['Europe & Neighborhood', 'Western Balkans'],
  BIH: ['Europe & Neighborhood', 'Western Balkans'],
  MKD: ['Europe & Neighborhood', 'Western Balkans'],
  ISR: ['Middle East'],
  PSE: ['Middle East'],
  IRN: ['Middle East'],
  SYR: ['Middle East'],
  LBN: ['Middle East'],
  JOR: ['Middle East'],
  YEM: ['Middle East'],
  IRQ: ['Middle East'],
  SAU: ['Middle East'],
};

export function getCountryRegions(iso3: string): string[] {
  const code = (iso3 || '').toUpperCase();
  if (MULTI_REGION_MAP[code]) return MULTI_REGION_MAP[code];
  const meta = BY_ISO3.get(code);
  if (!meta) return ['Global'];
  if (meta.region === 'MENA') return ['Middle East'];
  if (meta.region === 'Asia-Pacific') return ['Indo-Pacific'];
  return [meta.region];
}

export const INSTITUTION_COLORS: Record<string, string> = {
  commission: '#2563EB',
  parliament: '#7C3AED',
  council: '#D97706',
  ecb: '#059669',
  joint: '#0891B2',
};

export const INSTITUTION_LABELS: Record<string, string> = {
  commission: 'Commission',
  parliament: 'Parliament',
  council: 'Council',
  ecb: 'ECB',
  joint: 'Joint EU',
};
