import { EventEmitter } from 'events';
import { buildFallbackMeps, FALLBACK_PROCEDURES, GLOBAL_ARCHIVE_NEWS } from '../data/fallbackData';
import { EU_INSTITUTIONS, POLITICAL_GROUPS } from '../data/institutions';
import { fetchEcHistoricalArchive } from '../fetchers/ecHistoricalFetcher';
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
    const [rssRes, ecArchRes, echoRes, mepsRes, epProcRes, votesRes] = await Promise.all([
      fetchAllEuRssFeeds(),
      fetchEcHistoricalArchive(),
      fetchGlobalEuAidReports(),
      fetchLiveMeps(),
      fetchLiveEpProcedures(),
      fetchHowTheyVoteProcedures(),
    ]);

    // Merge live RSS + 5-year EC Press Corner Archive + Global ECHO Aid + Historical Milestones
    const mergedNews: EuNewsItem[] = [
      ...rssRes.items,
      ...ecArchRes.items,
      ...echoRes.items,
      ...GLOBAL_ARCHIVE_NEWS,
    ];

    const seen = new Set<string>();
    this.news = mergedNews
      .filter((item) => {
        const key = item.title.toLowerCase().trim();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .slice(0, 600);

    if (mepsRes.meps.length >= 100) {
      this.meps = mepsRes.meps;
    }

    // Merge landmark OLP laws + 5-year HowTheyVote main votes + EP Open Data procedures
    const liveProcedures = [...votesRes.procedures, ...epProcRes.procedures];
    const procSeen = new Set<string>();
    this.procedures = [...FALLBACK_PROCEDURES, ...liveProcedures]
      .filter((p) => {
        const k = `${p.reference.toUpperCase()}-${p.shortTitle.slice(0, 24).toLowerCase()}`;
        if (procSeen.has(k)) return false;
        procSeen.add(k);
        return true;
      })
      .sort((a, b) => {
        const da = new Date(a.voteResult?.date || a.lastUpdated || 0).getTime();
        const db = new Date(b.voteResult?.date || b.lastUpdated || 0).getTime();
        return db - da;
      });

    this.sourceHealth = [
      ...rssRes.health,
      ecArchRes.health,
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

  findMepById(id: string): MepMember | undefined {
    return this.meps.find((m) => m.id === id);
  }

  getSnapshot(filters?: SnapshotFilters): EuPulseSnapshot {
    let filteredNews = this.news;
    let filteredProcedures = this.procedures;

    let rangeApplied: { from: number; to: number } | undefined;
    if (filters?.fromMs && filters?.toMs && filters.toMs > filters.fromMs) {
      rangeApplied = { from: filters.fromMs, to: filters.toMs };
      filteredNews = filteredNews.filter((n) => {
        const ts = new Date(n.publishedAt).getTime();
        return ts >= filters.fromMs! && ts <= filters.toMs!;
      });
      // Filter laws & votes by selected time range too (keep active laws if narrow window)
      const rangeSpanDays = (filters.toMs - filters.fromMs) / 86_400_000;
      if (rangeSpanDays >= 20) {
        const inRangeProcs = filteredProcedures.filter((p) => {
          const ts = new Date(p.voteResult?.date || p.lastUpdated).getTime();
          return ts >= filters.fromMs! && ts <= filters.toMs!;
        });
        if (inRangeProcs.length > 0) {
          filteredProcedures = inRangeProcs;
        }
      }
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
      procedures: filteredProcedures,
      sourceHealth: this.sourceHealth,
    };
  }

  nextLivePulse(): {
    timestamp: string;
    eventId: string;
    highlightedItem: EuNewsItem | null;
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
      totalNews: this.news.length,
      liveSources,
      totalSources: this.sourceHealth.length,
    };
  }
}
