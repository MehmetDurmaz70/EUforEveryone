import {
  computeInstitutionalConvergence,
  summarizeTextRank,
  summarizeTfIdf,
} from './clientAiEngine';
import { EuNewsItem } from '../types';

const SAMPLE_ARTICLE =
  'The European Commission unveiled new clean industrial rules to support manufacturing competitiveness across Germany and the Netherlands. ' +
  'Under the proposed legislation, clean hydrogen and offshore wind grid projects receive faster cross-border permitting. ' +
  'Industry groups welcomed streamlined reporting requirements for small and medium enterprises across the single market. ' +
  'Final negotiations with the European Parliament and the Council are expected to conclude before year end.';

const SAMPLE_NEWS: EuNewsItem[] = [
  {
    id: '1',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'Commission advances Ukraine defence and energy grid aid',
    description: 'Clean energy infrastructure and security support for Ukraine and Poland.',
    url: 'https://ec.europa.eu',
    publishedAt: '2026-12-13T08:00:00.000Z',
    countries: ['UKR', 'POL'],
    countryNames: ['Ukraine', 'Poland'],
    region: 'Europe & Neighborhood',
    policyArea: 'Foreign Policy & Security',
    isLiveFetched: true,
  },
  {
    id: '2',
    institution: 'parliament',
    institutionName: 'European Parliament',
    title: 'MEPs vote on Ukraine defence industry programme',
    description: 'Joint defence procurement and security links between Ukraine, Poland, and France.',
    url: 'https://europarl.europa.eu',
    publishedAt: '2026-12-13T08:30:00.000Z',
    countries: ['UKR', 'POL', 'FRA'],
    countryNames: ['Ukraine', 'Poland', 'France'],
    region: 'Europe & Neighborhood',
    policyArea: 'Foreign Policy & Security',
    isLiveFetched: true,
  },
  {
    id: '3',
    institution: 'council',
    institutionName: 'Council of the EU',
    title: 'Council adopts sanctions enforcement package on Ukraine crisis',
    description: 'Ministers aligned energy grid repairs and security assistance for Ukraine.',
    url: 'https://consilium.europa.eu',
    publishedAt: '2026-12-13T09:00:00.000Z',
    countries: ['UKR', 'BEL'],
    countryNames: ['Ukraine', 'Belgium'],
    region: 'Europe & Neighborhood',
    policyArea: 'Foreign Policy & Security',
    isLiveFetched: true,
  },
  {
    id: '4',
    institution: 'ecb',
    institutionName: 'European Central Bank',
    title: 'ECB holds deposit facility interest rate steady in Frankfurt',
    description: 'Euro area monetary policy remains focused on 2% inflation stability.',
    url: 'https://ecb.europa.eu',
    publishedAt: '2026-12-13T09:30:00.000Z',
    countries: ['DEU', 'FRA'],
    countryNames: ['Germany', 'France'],
    region: 'EU-27',
    policyArea: 'Monetary Policy',
    isLiveFetched: true,
  },
];

describe('Client-Side AI Engine', () => {
  test('TextRank extracts concise summary and keywords', () => {
    const res = summarizeTextRank(SAMPLE_ARTICLE, 2);
    expect(res.method).toBe('textrank');
    expect(res.summary.length).toBeGreaterThan(40);
    expect(res.summary.length).toBeLessThan(SAMPLE_ARTICLE.length);
    expect(res.keywords.length).toBeGreaterThan(0);
    expect(res.latencyMs).toBeGreaterThan(0);
  });

  test('TF-IDF extracts corpus-aware summary and keywords', () => {
    const res = summarizeTfIdf(SAMPLE_ARTICLE, [SAMPLE_ARTICLE, 'ECB monetary inflation policy rate'], 2);
    expect(res.method).toBe('tfidf');
    expect(res.summary.length).toBeGreaterThan(40);
    expect(res.compressionRatio).toBeLessThan(1);
  });

  test('Convergence engine detects symmetric 4x4 matrix and UKR multi-institution overlap', () => {
    const conv = computeInstitutionalConvergence(SAMPLE_NEWS);
    expect(conv.matrix).toHaveLength(4);
    expect(conv.matrix[0][0]).toBe(1);
    expect(conv.matrix[0][1]).toBe(conv.matrix[1][0]);
    // Commission & Parliament share Ukraine defence topic more strongly than ECB
    expect(conv.matrix[0][1]).toBeGreaterThan(conv.matrix[0][3]);
    expect(conv.overlapCountries[0].iso3).toBe('UKR');
    expect(conv.overlapCountries[0].count).toBe(3);
  });
});
