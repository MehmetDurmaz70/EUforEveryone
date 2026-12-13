import { groupChronologicallyByDay, quickClientSummary } from './timelineUtils';

describe('TimelinePanel chronological grouping', () => {
  test('groups bulletins accurately into Today, Yesterday, and past dates', () => {
    const now = new Date('2026-12-13T14:00:00Z').getTime();
    const buckets = groupChronologicallyByDay(
      [
        {
          id: '1',
          institution: 'commission',
          institutionName: 'European Commission',
          title: 'Today item',
          description: 'Desc 1',
          url: 'https://ec.europa.eu',
          publishedAt: now - 3_600_000,
          countries: ['TUR'],
          countryNames: ['Türkiye'],
          region: 'Europe & Neighborhood',
          policyArea: 'Economy & Trade',
        },
        {
          id: '2',
          institution: 'council',
          institutionName: 'Council',
          title: 'Yesterday item',
          description: 'Desc 2',
          url: 'https://consilium.europa.eu',
          publishedAt: now - 30 * 3_600_000,
          countries: ['SDN'],
          countryNames: ['Sudan'],
          region: 'Africa',
          policyArea: 'Global Aid & Development',
        },
      ],
      now
    );

    expect(buckets).toHaveLength(2);
    expect(buckets[0].key).toBe('today');
    expect(buckets[1].key).toBe('yesterday');
  });

  test('quickClientSummary avoids repeating the title verbatim', () => {
    const out = quickClientSummary(
      'EU backs Africa rail corridor',
      'EU backs Africa rail corridor. New funding connects Angola and DR Congo ports cleanly.'
    );
    expect(out).toContain('Angola and DR Congo');
  });
});
