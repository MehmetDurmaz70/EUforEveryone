import { EventEmitter } from 'events';
import { buildFallbackMeps, FALLBACK_NEWS, FALLBACK_PROCEDURES } from '../data/fallbackData';
import { EU_INSTITUTIONS, POLITICAL_GROUPS } from '../data/institutions';
import { fetchLiveEpProcedures, fetchLiveMeps } from '../fetchers/epApiFetcher';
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

export class EuFeedStore extends EventEmitter {
  private news: EuNewsItem[] = [...FALLBACK_NEWS];
  private meps: MepMember[] = buildFallbackMeps();
  private procedures: LegislativeProcedure[] = [...FALLBACK_PROCEDURES];
  private sourceHealth: SourceHealth[] = [];
  private lastUpdated: string = new Date().toISOString();
  private pulseCursor = 0;

  async refreshAll(): Promise<EuPulseSnapshot> {
    const [rssRes, mepsRes, epProcRes, votesRes] = await Promise.all([
      fetchAllEuRssFeeds(),
      fetchLiveMeps(),
      fetchLiveEpProcedures(),
      fetchHowTheyVoteProcedures(),
    ]);

    // Merge live RSS news with fallback coverage so every institution & key global regions always have rich items
    const byInstCount = new Map<InstitutionId, number>();
    for (const item of rssRes.items) {
      byInstCount.set(item.institution, (byInstCount.get(item.institution) ?? 0) + 1);
    }

    const mergedNews: EuNewsItem[] = [...rssRes.items];
    for (const fb of FALLBACK_NEWS) {
      // Keep fallback items for institutions that failed live fetch, plus ensure key reference stories are available
      if ((byInstCount.get(fb.institution) ?? 0) < 2) {
        mergedNews.push(fb);
      }
    }

    // Deduplicate by title and sort newest first
    const seen = new Set<string>();
    this.news = mergedNews
      .filter((item) => {
        const key = item.title.toLowerCase().trim();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .slice(0, 64);

    if (mepsRes.meps.length >= 100) {
      this.meps = mepsRes.meps;
    }

    // Combine landmark curated OLP procedures (rich full-cycle data) with live HowTheyVote & EP Procedures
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
      mepsRes.health,
      epProcRes.health,
      votesRes.health,
    ];
    this.lastUpdated = new Date().toISOString();

    const snapshot = this.getSnapshot();
    this.emit('snapshot', snapshot);
    return snapshot;
  }

  getSnapshot(filters?: {
    institutions?: InstitutionId[];
    policyArea?: string;
    country?: string;
    limit?: number;
  }): EuPulseSnapshot {
    let filteredNews = this.news;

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

    // Compute live political group seat distribution from loaded MEPs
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
    totalNews: number;
    liveSources: number;
    totalSources: number;
  } {
    const item = this.news.length > 0 ? this.news[this.pulseCursor % this.news.length] : null;
    this.pulseCursor = (this.pulseCursor + 1) % Math.max(1, this.news.length);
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
