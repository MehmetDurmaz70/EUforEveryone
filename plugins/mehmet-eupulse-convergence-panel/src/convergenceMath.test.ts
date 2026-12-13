import { analyzeConvergence } from './convergenceMath';

describe('analyzeConvergence', () => {
  test('computes strongest institutional pair, independent institution, and AI benchmark', () => {
    const result = analyzeConvergence([
      {
        institution: 'commission',
        title: 'Clean energy hydrogen deal with Netherlands',
        description: 'Commission expands green energy transition across Netherlands and Germany.',
        policyArea: 'Climate & Energy',
        countries: ['NLD', 'DEU'],
        countryNames: ['Netherlands', 'Germany'],
      },
      {
        institution: 'council',
        title: 'Council backs clean energy hydrogen grid',
        description: 'Ministers adopt green energy transition pact for Netherlands and Germany.',
        policyArea: 'Climate & Energy',
        countries: ['NLD', 'DEU'],
        countryNames: ['Netherlands', 'Germany'],
      },
      {
        institution: 'parliament',
        title: 'Parliament debates asylum and rule of law',
        description: 'MEPs vote on migration governance and fundamental rights.',
        policyArea: 'Rule of Law & Democracy',
        countries: ['ITA', 'GRC'],
        countryNames: ['Italy', 'Greece'],
      },
      {
        institution: 'ecb',
        title: 'ECB sets deposit interest rate for inflation',
        description: 'Monetary policy committee tracks Eurozone core inflation dynamics.',
        policyArea: 'Monetary Policy',
        countries: ['DEU', 'FRA'],
        countryNames: ['Germany', 'France'],
      },
    ]);

    expect(result.strongestPair.a).toBe('commission');
    expect(result.strongestPair.b).toBe('council');
    expect(result.strongestPair.score).toBeGreaterThan(0.3);
    expect(result.benchmark.sampleCount).toBe(4);
    expect(result.benchmark.textRankAvgMs).toBeGreaterThan(0);
    expect(result.benchmark.tfIdfAvgMs).toBeGreaterThan(0);
  });
});
