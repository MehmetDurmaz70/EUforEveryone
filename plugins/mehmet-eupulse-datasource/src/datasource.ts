import {
  DataFrame,
  DataQueryRequest,
  DataQueryResponse,
  DataSourceApi,
  DataSourceInstanceSettings,
  FieldType,
  LoadingState,
  MutableDataFrame,
} from '@grafana/data';
import { Observable } from 'rxjs';
import { DEFAULT_QUERY, EuPulseDataSourceOptions, EuPulseQuery, InstitutionId } from './types';

export interface SnapshotResponse {
  timestamp: string;
  totalAvailableNews?: number;
  news: any[];
  institutions: any[];
  meps: any[];
  politicalGroups: any[];
  procedures: any[];
  sourceHealth: any[];
}

export function buildDataFramesFromSnapshot(
  refId: string,
  snapshot: SnapshotResponse,
  wsMeta: {
    status: 'connected' | 'reconnecting' | 'polling' | 'error';
    apiUrl?: string;
    rangeFrom?: number;
    rangeTo?: number;
    allNewsBaseline?: any[];
    lastPulse?: any;
    error?: string;
  }
): DataFrame[] {
  const newsFrame = new MutableDataFrame({
    refId,
    name: 'eu_news',
    fields: [
      { name: 'time', type: FieldType.time },
      { name: 'id', type: FieldType.string },
      { name: 'institution', type: FieldType.string },
      { name: 'institutionName', type: FieldType.string },
      { name: 'title', type: FieldType.string },
      { name: 'description', type: FieldType.string },
      { name: 'fullText', type: FieldType.string },
      { name: 'url', type: FieldType.string },
      { name: 'countries', type: FieldType.string },
      { name: 'countryNames', type: FieldType.string },
      { name: 'geoScope', type: FieldType.string },
      { name: 'region', type: FieldType.string },
      { name: 'regions', type: FieldType.string },
      { name: 'policyArea', type: FieldType.string },
      { name: 'procedureRef', type: FieldType.string },
      { name: 'isLiveFetched', type: FieldType.boolean },
    ],
    meta: {
      custom: {
        timestamp: snapshot.timestamp,
        totalAvailableNews: snapshot.totalAvailableNews ?? (snapshot.news || []).length,
        apiUrl: wsMeta.apiUrl || 'http://localhost:4000',
        rangeFrom: wsMeta.rangeFrom || null,
        rangeTo: wsMeta.rangeTo || null,
        allNewsBaseline: wsMeta.allNewsBaseline || snapshot.news || [],
        institutions: snapshot.institutions || [],
        meps: snapshot.meps || [],
        politicalGroups: snapshot.politicalGroups || [],
        procedures: snapshot.procedures || [],
        sourceHealth: snapshot.sourceHealth || [],
        wsStatus: wsMeta.status,
        lastPulse: wsMeta.lastPulse || null,
        error: wsMeta.error || null,
      },
    },
  });

  for (const item of snapshot.news || []) {
    newsFrame.add({
      time: new Date(item.publishedAt || snapshot.timestamp).getTime(),
      id: String(item.id || ''),
      institution: String(item.institution || 'commission'),
      institutionName: String(item.institutionName || ''),
      title: String(item.title || ''),
      description: String(item.description || ''),
      fullText: String(item.fullText || ''),
      url: String(item.url || ''),
      countries: Array.isArray(item.countries) ? item.countries.join(',') : '',
      countryNames: Array.isArray(item.countryNames) ? item.countryNames.join(', ') : '',
      geoScope: String(item.geoScope || (Array.isArray(item.countries) && item.countries.length > 0 ? 'country' : 'eu-wide')),
      region: String(item.region || 'EU-Wide'),
      regions: Array.isArray(item.regions) ? item.regions.join(',') : String(item.region || 'EU-Wide'),
      policyArea: String(item.policyArea || 'Economy & Trade'),
      procedureRef: String(item.procedureRef || ''),
      isLiveFetched: Boolean(item.isLiveFetched),
    });
  }

  return [newsFrame];
}

export function filterSnapshot(
  snapshot: SnapshotResponse,
  query: EuPulseQuery,
  range?: { fromMs?: number; toMs?: number }
): SnapshotResponse {
  const instSet =
    query.institutions && query.institutions.length > 0
      ? new Set<InstitutionId>(query.institutions)
      : null;

  let filteredNews = snapshot.news || [];
  let filteredProcedures = snapshot.procedures || [];

  // Respect Grafana's top-right Time Range picker for BOTH news and laws!
  if (range?.fromMs && range?.toMs && range.toMs > range.fromMs) {
    filteredNews = filteredNews.filter((n) => {
      const ts = new Date(n.publishedAt).getTime();
      return ts >= range.fromMs! && ts <= range.toMs!;
    });
    const spanDays = (range.toMs - range.fromMs) / 86_400_000;
    if (spanDays >= 20) {
      const inRangeProcs = filteredProcedures.filter((p) => {
        const ts = new Date(p.voteResult?.date || p.lastUpdated || Date.now()).getTime();
        return ts >= range.fromMs! && ts <= range.toMs!;
      });
      if (inRangeProcs.length > 0) {
        filteredProcedures = inRangeProcs;
      }
    }
  }

  if (instSet) {
    filteredNews = filteredNews.filter((n) => instSet.has(n.institution));
  }
  if (query.policyArea && query.policyArea !== 'All') {
    filteredNews = filteredNews.filter((n) => n.policyArea === query.policyArea);
  }
  if (query.country && query.country.trim() && query.country.toUpperCase() !== 'ALL') {
    const code = query.country.trim().toUpperCase();
    filteredNews = filteredNews.filter((n) => Array.isArray(n.countries) && n.countries.includes(code));
  }
  if (query.limit && query.limit > 0) {
    filteredNews = filteredNews.slice(0, query.limit);
  }

  return {
    ...snapshot,
    totalAvailableNews: snapshot.totalAvailableNews ?? (snapshot.news || []).length,
    news: filteredNews,
    procedures: filteredProcedures,
  };
}

export class EuPulseDataSource extends DataSourceApi<EuPulseQuery, EuPulseDataSourceOptions> {
  apiUrl: string;
  wsUrl: string;
  enableWebSocket: boolean;

  constructor(instanceSettings: DataSourceInstanceSettings<EuPulseDataSourceOptions>) {
    super(instanceSettings);
    this.apiUrl = (instanceSettings.jsonData?.apiUrl || 'http://localhost:4000').replace(/\/$/, '');
    this.wsUrl = instanceSettings.jsonData?.wsUrl || 'ws://localhost:4000/ws';
    this.enableWebSocket = instanceSettings.jsonData?.enableWebSocket ?? true;
  }

  private async fetchSnapshot(
    query: EuPulseQuery,
    range?: { fromMs?: number; toMs?: number }
  ): Promise<SnapshotResponse> {
    const params = new URLSearchParams();
    if (query.institutions && query.institutions.length > 0) {
      params.set('institutions', query.institutions.join(','));
    }
    if (query.policyArea && query.policyArea !== 'All') {
      params.set('policyArea', query.policyArea);
    }
    if (query.country && query.country.trim() && query.country.toUpperCase() !== 'ALL') {
      params.set('country', query.country.trim().toUpperCase());
    }
    if (range?.fromMs && range?.toMs) {
      params.set('from', String(range.fromMs));
      params.set('to', String(range.toMs));
    }
    if (query.limit && query.limit > 0) {
      params.set('limit', String(query.limit));
    }
    // Cache-busting timestamp so Grafana Refresh always gets fresh server response
    params.set('_t', String(Date.now()));

    const res = await fetch(`${this.apiUrl}/api/snapshot?${params.toString()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`EU Feed Service responded with HTTP ${res.status}`);
    }
    return (await res.json()) as SnapshotResponse;
  }

  query(
    options: DataQueryRequest<EuPulseQuery>
  ): ReturnType<DataSourceApi<EuPulseQuery, EuPulseDataSourceOptions>['query']> {
    const target: EuPulseQuery = {
      ...DEFAULT_QUERY,
      ...(options.targets[0] || { refId: 'A' }),
    };
    const shouldStream = this.enableWebSocket && (target.useWebSocket ?? true);
    const fromMs = options.range?.from?.valueOf();
    const toMs = options.range?.to?.valueOf();
    const activeRange = fromMs && toMs ? { fromMs, toMs } : undefined;

    return new Observable<DataQueryResponse>((subscriber) => {
      let ws: WebSocket | null = null;
      let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
      let closed = false;
      let latestSnapshot: SnapshotResponse | null = null;
      let lastPulse: any = null;

      const emitFrames = (
        status: 'connected' | 'reconnecting' | 'polling' | 'error',
        errorMsg?: string
      ) => {
        if (closed || !latestSnapshot) return;
        const filtered = filterSnapshot(latestSnapshot, target, activeRange);
        subscriber.next({
          data: buildDataFramesFromSnapshot(target.refId, filtered, {
            status,
            apiUrl: this.apiUrl,
            rangeFrom: fromMs,
            rangeTo: toMs,
            allNewsBaseline: (latestSnapshot.news || []).slice(0, 600),
            lastPulse,
            error: errorMsg,
          }),
          state: shouldStream ? LoadingState.Streaming : LoadingState.Done,
        });
      };

      // 1. Immediate REST fetch with active Grafana [from, to] range
      this.fetchSnapshot(target, activeRange)
        .then((snap) => {
          latestSnapshot = snap;
          emitFrames(shouldStream ? 'reconnecting' : 'polling');
          if (!shouldStream) {
            subscriber.complete();
          }
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : 'Unable to reach EU Feed Service';
          subscriber.next({
            data: buildDataFramesFromSnapshot(
              target.refId,
              {
                timestamp: new Date().toISOString(),
                news: [],
                institutions: [],
                meps: [],
                politicalGroups: [],
                procedures: [],
                sourceHealth: [],
              },
              { status: 'error', apiUrl: this.apiUrl, rangeFrom: fromMs, rangeTo: toMs, error: msg }
            ),
            error: { message: `EU Pulse Feed Service unreachable (${this.apiUrl}): ${msg}` },
            state: LoadingState.Error,
          });
          if (!shouldStream) {
            subscriber.complete();
          }
        });

      // 2. Live WebSocket stream filtered by the active Grafana time window
      const connectWs = () => {
        if (closed || !shouldStream || typeof WebSocket === 'undefined') return;
        try {
          ws = new WebSocket(this.wsUrl);
          ws.onopen = () => {
            emitFrames('connected');
          };
          ws.onmessage = (evt) => {
            try {
              const msg = JSON.parse(String(evt.data));
              if (msg.type === 'snapshot' && msg.payload) {
                latestSnapshot = msg.payload as SnapshotResponse;
                emitFrames('connected');
              } else if (msg.type === 'pulse' && msg.payload) {
                lastPulse = msg.payload;
                emitFrames('connected');
              }
            } catch {
              // ignore malformed frames
            }
          };
          ws.onerror = () => {
            emitFrames('reconnecting');
          };
          ws.onclose = () => {
            if (!closed && shouldStream) {
              emitFrames('reconnecting');
              reconnectTimer = setTimeout(connectWs, 4000);
            }
          };
        } catch (err) {
          emitFrames('error', err instanceof Error ? err.message : 'WebSocket failed');
        }
      };

      if (shouldStream) {
        connectWs();
      }

      return () => {
        closed = true;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      };
    }) as any;
  }

  async testDatasource() {
    try {
      const res = await fetch(`${this.apiUrl}/api/health`, { cache: 'no-store' });
      if (!res.ok) {
        return {
          status: 'error',
          message: `EU Feed Service returned HTTP ${res.status}`,
        };
      }
      const health = await res.json();
      return {
        status: 'success',
        message: `Connected — ${health.newsCount} global EU bulletins, ${health.mepCount} MEPs, ${health.procedureCount} laws (${health.liveSources}/${health.totalSources} official EU sources live).`,
      };
    } catch (err) {
      return {
        status: 'error',
        message: `Cannot connect to ${this.apiUrl}: ${err instanceof Error ? err.message : 'Network error'}`,
      };
    }
  }
}
