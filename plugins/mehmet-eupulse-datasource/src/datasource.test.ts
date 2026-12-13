jest.mock('@grafana/data', () => {
  class MutableDataFrame {
    refId: string;
    name: string;
    fields: Array<{ name: string; type: string; values: any[] }>;
    meta: any;
    length = 0;

    constructor(init: any) {
      this.refId = init.refId;
      this.name = init.name;
      this.meta = init.meta;
      this.fields = (init.fields || []).map((f: any) => ({ ...f, values: [] }));
    }

    add(row: Record<string, any>) {
      for (const f of this.fields) {
        f.values.push(row[f.name]);
      }
      this.length++;
    }
  }

  return {
    MutableDataFrame,
    FieldType: { time: 'time', string: 'string', boolean: 'boolean', number: 'number' },
    LoadingState: { Done: 'Done', Streaming: 'Streaming', Error: 'Error' },
    DataSourceApi: class {},
  };
});

import { buildDataFramesFromSnapshot, filterSnapshot } from './datasource';

describe('EuPulse DataSource helpers', () => {
  test('converts EU Pulse snapshot into Grafana DataFrame with custom metadata', () => {
    const frames = buildDataFramesFromSnapshot(
      'A',
      {
        timestamp: '2026-12-13T10:00:00.000Z',
        news: [
          {
            id: 'n1',
            institution: 'commission',
            institutionName: 'European Commission',
            title: 'AI Act enters new phase',
            description: 'Compliance guidance published.',
            url: 'https://ec.europa.eu',
            publishedAt: '2026-12-13T09:00:00.000Z',
            countries: ['DEU', 'NLD'],
            countryNames: ['Germany', 'Netherlands'],
            region: 'EU-27',
            policyArea: 'Digital & AI',
            procedureRef: '2021/0106(COD)',
            isLiveFetched: true,
          },
        ],
        institutions: [{ id: 'commission', name: 'European Commission' }],
        meps: [{ id: 'm1', fullName: 'Test MEP', politicalGroup: 'EPP' }],
        politicalGroups: [],
        procedures: [{ id: 'p1', reference: '2021/0106(COD)' }],
        sourceHealth: [{ source: 'EC RSS', status: 'live', itemCount: 10 }],
      },
      { status: 'connected' }
    );

    expect(frames).toHaveLength(1);
    expect(frames[0].name).toBe('eu_news');
    expect(frames[0].length).toBe(1);
    expect(frames[0].meta?.custom?.wsStatus).toBe('connected');
    expect(frames[0].meta?.custom?.meps).toHaveLength(1);
  });

  test('filters snapshot news accurately by Grafana time picker range [fromMs, toMs]', () => {
    const now = Date.now();
    const snap = {
      timestamp: new Date(now).toISOString(),
      news: [
        { id: 'recent', institution: 'commission', publishedAt: new Date(now - 2 * 3_600_000).toISOString(), countries: ['TUR'] },
        { id: 'old', institution: 'council', publishedAt: new Date(now - 200 * 86_400_000).toISOString(), countries: ['KEN'] },
      ],
      institutions: [],
      meps: [],
      politicalGroups: [],
      procedures: [],
      sourceHealth: [],
    };

    const last6h = filterSnapshot(snap, { refId: 'A' }, { fromMs: now - 6 * 3_600_000, toMs: now });
    expect(last6h.news.map((n) => n.id)).toEqual(['recent']);

    const last1y = filterSnapshot(snap, { refId: 'A' }, { fromMs: now - 365 * 86_400_000, toMs: now });
    expect(last1y.news.map((n) => n.id)).toEqual(['recent', 'old']);
  });
});
