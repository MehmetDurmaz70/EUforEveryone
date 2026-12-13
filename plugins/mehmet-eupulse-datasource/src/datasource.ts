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
  wsMeta: { status: 'connected' | 'reconnecting' | 'polling' | 'error'; lastPulse?: any; error?: string }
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
      { name: 'url', type: FieldType.string },
      { name: 'countries', type: FieldType.string },
      { name: 'countryNames', type: FieldType.string },
      { name: 'policyArea', type: FieldType.string },
      { name: 'procedureRef', type: FieldType.string },
      { name: 'isLiveFetched', type: FieldType.boolean },
    ],
    meta: {
      custom: {
        timestamp: snapshot.timestamp,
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
      url: String(item.url || ''),
      countries: Array.isArray(item.countries) ? item.countries.join(',') : '',
      countryNames: Array.isArray(item.countryNames) ? item.countryNames.join(', ') : '',
      policyArea: String(item.policyArea || 'Economy & Trade'),
      procedureRef: String(item.procedureRef || ''),
      isLiveFetched: Boolean(item.isLiveFetched),
    });
  }

  return [newsFrame];
}

function filterSnapshot(snapshot: SnapshotResponse, query: EuPulseQuery): SnapshotResponse {
  const instSet =
    query.institutions && query.institutions.length > 0
      ? new Set<InstitutionId>(query.institutions)
      : null;

  let filteredNews = snapshot.news || [];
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

  return { ...snapshot, news: filteredNews };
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

  private async fetchSnapshot(query: EuPulseQuery): Promise<SnapshotResponse> {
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
    if (query.limit && query.limit > 0) {
      params.set('limit', String(query.limit));
    }

    const res = await fetch(`${this.apiUrl}/api/snapshot?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`EU Feed Service responded with HTTP ${res.status}`);
    }
    return (await res.json()) as SnapshotResponse;
  }

  query(options: DataQueryRequest<EuPulseQuery>): ReturnType<DataSourceApi<EuPulseQuery, EuPulseDataSourceOptions>['query']> {
    const target: EuPulseQuery = {
      ...DEFAULT_QUERY,
      ...(options.targets[0] || { refId: 'A' }),
    };
    const shouldStream = this.enableWebSocket && (target.useWebSocket ?? true);

    return new Observable<DataQueryResponse>((subscriber) => {
      let ws: WebSocket | null = null;
      let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
      let closed = false;
      let latestSnapshot: SnapshotResponse | null = null;
      let lastPulse: any = null;

      const emitFrames = (status: 'connected' | 'reconnecting' | 'polling' | 'error', errorMsg?: string) => {
        if (closed || !latestSnapshot) return;
        const filtered = filterSnapshot(latestSnapshot, target);
        subscriber.next({
          data: buildDataFramesFromSnapshot(target.refId, filtered, {
            status,
            lastPulse,
            error: errorMsg,
          }),
          state: shouldStream ? LoadingState.Streaming : LoadingState.Done,
        });
      };

      // 1. Immediate REST fetch so panels paint instantly
      this.fetchSnapshot(target)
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
              { status: 'error', error: msg }
            ),
            error: { message: `EU Pulse Feed Service unreachable (${this.apiUrl}): ${msg}` },
            state: LoadingState.Error,
          });
          if (!shouldStream) {
            subscriber.complete();
          }
        });

      // 2. Live WebSocket stream when enabled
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
              // ignore non-JSON frames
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
      const res = await fetch(`${this.apiUrl}/api/health`);
      if (!res.ok) {
        return {
          status: 'error',
          message: `EU Feed Service returned HTTP ${res.status}`,
        };
      }
      const health = await res.json();
      return {
        status: 'success',
        message: `Connected to EU Pulse Feed Service — ${health.newsCount} news items, ${health.mepCount} MEPs, ${health.procedureCount} legislative procedures (${health.liveSources}/${health.totalSources} official EU sources live).`,
      };
    } catch (err) {
      return {
        status: 'error',
        message: `Cannot connect to ${this.apiUrl}: ${err instanceof Error ? err.message : 'Network error'}`,
      };
    }
  }
}
