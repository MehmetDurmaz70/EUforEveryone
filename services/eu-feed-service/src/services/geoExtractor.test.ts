import { extractGeoAndPolicy } from './geoExtractor';

describe('extractGeoAndPolicy', () => {
  test('extracts Türkiye, Germany, and Enlargement policy with procedure ref', () => {
    const res = extractGeoAndPolicy(
      'Commission discusses EU-Türkiye Customs Union under 2021/0214(COD)',
      'Talks with Ankara and Berlin address enlargement dialogue and CBAM standards.',
      'commission'
    );
    expect(res.geoScope).toBe('country');
    expect(res.countries).toContain('TUR');
    expect(res.countries).toContain('DEU');
    expect(res.procedureRef).toBe('2021/0214(COD)');
    expect(res.policyArea).toBe('Enlargement & Neighborhood');
  });

  test('detects countries mentioned only inside fullText body beyond headline', () => {
    const res = extractGeoAndPolicy(
      '21st package of sanctions: EU targets energy and crypto circumvention',
      'The Council adopted restrictive measures.',
      'council',
      'Entities operating across Turkey and third-country transit corridors were listed.'
    );
    expect(res.geoScope).toBe('country');
    expect(res.countries).toContain('TUR');
  });

  test('classifies broad Eurozone ECB statements as eu-wide without fake country padding', () => {
    const res = extractGeoAndPolicy(
      'ECB Governing Council keeps interest rates unchanged',
      'Euro area inflation converges toward the 2% medium-term monetary policy target.',
      'ecb'
    );
    expect(res.policyArea).toBe('Monetary Policy');
    expect(res.geoScope).toBe('eu-wide');
    expect(res.regions).toContain('EU-Wide');
    expect(res.regions).toContain('Eurozone');
    expect(res.countries).toHaveLength(0);
  });

  test('classifies regional Middle East / Black Sea statements as region scope', () => {
    const res = extractGeoAndPolicy(
      'Co-Chairs Conclusions on Cross-Regional Security and Connectivity',
      'Ministers reviewed stability and resilience across the Black Sea region.',
      'council'
    );
    expect(res.geoScope).toBe('region');
    expect(res.region).toBe('Black Sea');
    expect(res.countries).toHaveLength(0);
  });
});
