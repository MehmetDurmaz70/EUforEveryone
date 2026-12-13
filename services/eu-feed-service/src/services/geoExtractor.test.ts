import { extractGeoAndPolicy } from './geoExtractor';

describe('extractGeoAndPolicy', () => {
  test('extracts Türkiye, Germany, and Enlargement policy with procedure ref', () => {
    const res = extractGeoAndPolicy(
      'Commission discusses EU-Türkiye Customs Union under 2021/0214(COD)',
      'Talks with Ankara and Berlin address enlargement dialogue and CBAM standards.',
      'commission'
    );
    expect(res.countries).toContain('TUR');
    expect(res.countries).toContain('DEU');
    expect(res.procedureRef).toBe('2021/0214(COD)');
    expect(res.policyArea).toBe('Enlargement & Neighborhood');
  });

  test('maps Euro area ECB statements to Eurozone hubs and Monetary Policy', () => {
    const res = extractGeoAndPolicy(
      'ECB Governing Council keeps interest rates unchanged',
      'Euro area inflation converges toward the 2% medium-term monetary policy target.',
      'ecb'
    );
    expect(res.policyArea).toBe('Monetary Policy');
    expect(res.countries.length).toBeGreaterThanOrEqual(3);
    expect(res.countries).toContain('DEU');
  });

  test('detects Ukraine and Foreign Policy & Security', () => {
    const res = extractGeoAndPolicy(
      'Council strengthens sanctions and defence aid for Ukraine',
      'EU foreign ministers reviewed humanitarian support for Kyiv and security guarantees.',
      'council'
    );
    expect(res.countries).toContain('UKR');
    expect(res.policyArea).toBe('Foreign Policy & Security');
  });
});
