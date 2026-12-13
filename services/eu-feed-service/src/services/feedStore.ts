import { EventEmitter } from 'events';
import { buildFallbackMeps, FALLBACK_PROCEDURES, GLOBAL_ARCHIVE_NEWS } from '../data/fallbackData';
import { EU_INSTITUTIONS, POLITICAL_GROUPS } from '../data/institutions';
import { fetchLiveEpProcedures, fetchLiveMeps } from '../fetchers/epApiFetcher';
import { fetchGlobalEuAidReports } from '../fetchers/globalEuFetcher';
import { fetchAllEuRssFeeds } from '../fetchers/rssFetcher';
import { fetchHowTheyVoteProcedures } from '../fetchers/votesFetcher';
import {
  EuNewsItem,
  EuPulseSnapshot,
  InstitutionId,
  LegislativeProcedure,
  MepMember,
  SourceHealth,
} from '../types';

export interface SnapshotFilters {
  institutions?: InstitutionId[];
  policyArea?: string;
  country?: string;
  fromMs?: number;
  toMs?: number;
  limit?: number;
}

export class EuFeedStore extends EventEmitter {
  private news: EuNewsItem[] = [...GLOBAL_ARCHIVE_NEWS];
  private meps: MepMember[] = buildFallbackMeps();
  private procedures: LegislativeProcedure[] = [...FALLBACK_PROCEDURES];
  private sourceHealth: SourceHealth[] = [];
  private lastUpdated: string = new Date().toISOString();
  private pulseCursor = 0;

  async refreshAll(): Promise<EuPulseSnapshot> {
    const [rssRes, echoRes, mepsRes, epProcRes, votesRes] = await Promise.all([
      fetchAllEuRssFeeds(),
      fetchGlobalEuAidReports(),
      fetchLiveMeps(),
      fetchLiveEpProcedures(),
      fetchHowTheyVoteProcedures(),
    ]);

    // Merge live EU RSS + live EU ECHO Global Aid reports + 1-year curated global archive
    // so both recent live news AND long time-range queries (30d / 90d / 1 year) show authentic global coverage!
    const mergedNews: EuNewsItem[] = [...rssRes.items, ...echoRes.items, ...GLOBAL_ARCHIVE_NEWS];

    const seen = new Set<string>();
    this.news = mergedNews
      .filter((item) => {
        const key = item.title.toLowerCase().trim();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .slice(0, 300);

    if (mepsRes.meps.length >= 100) {
      this.meps = mepsRes.meps;
    }

    const liveProcedures = [...votesRes.procedures, ...epProcRes.procedures];
    const procSeen = new Set<string>();
    this.procedures = [...FALLBACK_PROCEDURES, ...liveProcedures].filter((p) => {
      const k = p.reference.toUpperCase();
      if (procSeen.has(k)) return false;
      procSeen.add(k);
      return true;
    });

    this.sourceHealth = [
      ...rssRes.health,
      echoRes.health,
      mepsRes.health,
      epProcRes.health,
      votesRes.health,
    ];
    this.lastUpdated = new Date().toISOString();

    const snapshot = this.getSnapshot();
    this.emit('snapshot', snapshot);
    return snapshot;
  }

  getSnapshot(filters?: SnapshotFilters): EuPulseSnapshot {
    let filteredNews = this.news;

    // Apply Grafana Time Range filter [fromMs, toMs]
    let rangeApplied: { from: number; to: number } | undefined;
    if (filters?.fromMs && filters?.toMs && filters.toMs > filters.fromMs) {
      rangeApplied = { from: filters.fromMs, to: filters.toMs };
      const inRange = filteredNews.filter((n) => {
        const ts = new Date(n.publishedAt).getTime();
        return ts >= filters.fromMs! && ts <= filters.toMs!;
      });
      // If a narrow live window (e.g. Last 6h on a weekend) has very few RSS posts, still respect it faithfully
      filteredNews = inRange;
    }

    if (filters?.institutions && filters.institutions.length > 0) {
      const set = new Set(filters.institutions);
      filteredNews = filteredNews.filter((n) => set.has(n.institution));
    }

    if (filters?.policyArea && filters.policyArea !== 'All') {
      filteredNews = filteredNews.filter((n) => n.policyArea === filters.policyArea);
    }

    if (filters?.country && filters.country !== 'ALL') {
      const c = filters.country.toUpperCase();
      filteredNews = filteredNews.filter((n) => n.countries.includes(c));
    }

    if (filters?.limit && filters.limit > 0) {
      filteredNews = filteredNews.slice(0, filters.limit);
    }

    const groupSeatCounts = new Map<string, number>();
    for (const m of this.meps) {
      groupSeatCounts.set(m.politicalGroup, (groupSeatCounts.get(m.politicalGroup) ?? 0) + 1);
    }

    const politicalGroups = POLITICAL_GROUPS.map((g) => ({
      ...g,
      seats: groupSeatCounts.get(g.shortName) ?? g.seats,
    }));

    return {
      timestamp: this.lastUpdated,
      rangeApplied,
      totalAvailableNews: this.news.length,
      news: filteredNews,
      institutions: EU_INSTITUTIONS,
      meps: this.meps,
      politicalGroups,
      procedures: this.procedures,
      sourceHealth: this.sourceHealth,
    };
  }

  nextLivePulse(): {
    timestamp: string;
    eventId: string;
    highlightedItem: EuNewsItem | null;
    wireFeed: EuNewsItem[];
    totalNews: number;
    liveSources: number;
    totalSources: number;
  } {
    const geoTagged = this.news.filter((n) => n.countries.length > 0);
    const pool = geoTagged.length > 0 ? geoTagged : this.news;
    const item = pool.length > 0 ? pool[this.pulseCursor % pool.length] : null;
    this.pulseCursor = (this.pulseCursor + 1) % Math.max(1, pool.length);
    const liveSources = this.sourceHealth.filter((s) => s.status === 'live').length;
    return {
      timestamp: new Date().toISOString(),
      eventId: `pulse-${Date.now()}`,
      highlightedItem: item,
      wireFeed: this.news.slice(0, 15),
      totalNews: this.news.length,
      liveSources,
      totalSources: this.sourceHealth.length,
    };
  }
}
