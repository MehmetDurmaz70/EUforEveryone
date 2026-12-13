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
  GeoScope,
  InstitutionId,
  LegislativeProcedure,
  MepDetailedProfile,
  MepMember,
  SourceHealth,
} from '../types';
import { EuSqliteStore } from './dbStore';
import { extractGeoAndPolicy } from './geoExtractor';

export interface SnapshotFilters {
  institutions?: InstitutionId[];
  policyArea?: string;
  country?: string;
  geoScope?: GeoScope;
  region?: string;
  fromMs?: number;
  toMs?: number;
  limit?: number;
}

export class EuFeedStore extends EventEmitter {
  private db = new EuSqliteStore();
  private news: EuNewsItem[] = [];
  private meps: MepMember[] = buildFallbackMeps();
  private procedures: LegislativeProcedure[] = [...FALLBACK_PROCEDURES];
  private sourceHealth: SourceHealth[] = [];
  private lastUpdated: string = new Date().toISOString();
  private pulseCursor = 0;

  async init(): Promise<void> {
    await this.db.init();
    const persistedNews = this.db.getAllDocuments(1500);
    if (persistedNews.length > 0) {
      this.news = persistedNews;
    }

    const persistedProcs = this.db.getAllProcedures();
    if (persistedProcs.length > 0) {
      this.procedures = persistedProcs;
    } else {
      this.db.upsertProcedures(FALLBACK_PROCEDURES);
    }
  }

  async refreshAll(): Promise<EuPulseSnapshot> {
    await this.db.init();

    const [rssRes, ecArchRes, echoRes, mepsRes, epProcRes, votesRes] = await Promise.all([
      fetchAllEuRssFeeds(),
      fetchEcHistoricalArchive(),
      fetchGlobalEuAidReports(),
      fetchLiveMeps(),
      fetchLiveEpProcedures(),
      fetchHowTheyVoteProcedures(),
    ]);

    // Persist ONLY authentic live-fetched EU documents with valid article URLs.
    // Never merge synthetic seed items (GLOBAL_ARCHIVE_NEWS) when live EU feeds succeed!
    const liveIncoming: EuNewsItem[] = [
      ...rssRes.items,
      ...ecArchRes.items,
      ...echoRes.items,
    ].filter((item) => {
      const u = (item.url || '').trim();
      return (
        u.startsWith('http') &&
        !u.includes('presscorner/home/en') &&
        !u.endsWith('/rss/pressreleases.ashx') &&
        !u.endsWith('/rss/press.html')
      );
    });

    if (liveIncoming.length > 0) {
      this.db.purgeSyntheticSeedDocuments();
      this.db.upsertDocuments(liveIncoming);
      this.news = this.db.getAllDocuments(1500);
    } else if (this.news.length === 0) {
      // Strictly offline emergency fallback only when 0 live docs and 0 DB docs exist
      this.news = [...GLOBAL_ARCHIVE_NEWS];
    }

    if (mepsRes.meps.length >= 100) {
      this.meps = mepsRes.meps;
    }

    // Merge landmark OLP laws + 5-year HowTheyVote main votes + enriched EP Open Data procedures
    const liveProcedures = [...votesRes.procedures, ...epProcRes.procedures];
    const procSeen = new Set<string>();
    const mergedProcedures = [...FALLBACK_PROCEDURES, ...liveProcedures].filter((p) => {
      const k = `${p.reference.toUpperCase()}-${p.shortTitle.slice(0, 24).toLowerCase()}`;
      if (procSeen.has(k)) return false;
      procSeen.add(k);
      return true;
    });

    this.db.upsertProcedures(mergedProcedures);
    this.procedures = this.db.getAllProcedures().sort((a, b) => {
      const da = new Date(a.introducedDate || a.lastUpdated || 0).getTime();
      const db = new Date(b.introducedDate || b.lastUpdated || 0).getTime();
      return da - db;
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

  importHistoricalDocuments(
    rawItems: Array<{
      title: string;
      description?: string;
      fullText?: string;
      url?: string;
      publishedAt?: string;
      institution?: InstitutionId;
    }>
  ): number {
    const mapped: EuNewsItem[] = rawItems
      .filter((r) => r && r.title)
      .map((r, idx) => {
        const inst: InstitutionId = r.institution || 'council';
        const instName =
          inst === 'commission'
            ? 'European Commission'
            : inst === 'parliament'
            ? 'European Parliament'
            : inst === 'ecb'
            ? 'European Central Bank'
            : 'Council of the EU';
        const desc = r.description || (r.fullText ? r.fullText.slice(0, 400) : r.title);
        const geo = extractGeoAndPolicy(r.title, desc, inst, r.fullText || '');
        return {
          id: `imp-${Date.now()}-${idx}`,
          institution: inst,
          institutionName: instName,
          title: r.title.trim(),
          description: desc.slice(0, 750),
          fullText: r.fullText,
          url: r.url || 'https://www.consilium.europa.eu/en/press/',
          publishedAt: r.publishedAt ? new Date(r.publishedAt).toISOString() : new Date().toISOString(),
          countries: geo.countries,
          countryNames: geo.countryNames,
          geoScope: geo.geoScope,
          region: geo.region,
          regions: geo.regions,
          policyArea: geo.policyArea,
          procedureRef: geo.procedureRef,
          isLiveFetched: false,
        };
      });

    const count = this.db.upsertDocuments(mapped);
    this.news = this.db.getAllDocuments(1200);
    return count;
  }

  searchDocuments(query: string, limit = 150): EuNewsItem[] {
    return this.db.searchDocuments(query, limit);
  }

  persistDocuments(items: EuNewsItem[]): void {
    if (items.length === 0) return;
    this.db.upsertDocuments(items);
    this.news = this.db.getAllDocuments(1500);
  }

  getCachedMepProfile(id: string): MepDetailedProfile | null {
    return this.db.getCachedMepProfile(id);
  }

  saveMepProfile(profile: MepDetailedProfile): void {
    this.db.saveMepProfile(profile);
  }

  getDbStats() {
    return this.db.getStats();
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
      const rangeSpanDays = (filters.toMs - filters.fromMs) / 86_400_000;
      if (rangeSpanDays >= 20) {
        const inRangeProcs = filteredProcedures.filter((p) => {
          const ts = new Date(p.voteResult?.date || p.lastUpdated || p.introducedDate).getTime();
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

    if (filters?.geoScope) {
      filteredNews = filteredNews.filter((n) => n.geoScope === filters.geoScope);
    }

    if (filters?.region && filters.region !== 'All') {
      const targetReg = filters.region.toLowerCase();
      filteredNews = filteredNews.filter(
        (n) =>
          n.region.toLowerCase() === targetReg ||
          (n.regions || []).some((r) => r.toLowerCase() === targetReg)
      );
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
      politicalGroups,
      meps: this.meps,
      procedures: filteredProcedures,
      sourceHealth: this.sourceHealth,
    };
  }

  nextLivePulse(): EuNewsItem | null {
    if (this.news.length === 0) return null;
    const item = this.news[this.pulseCursor % this.news.length];
    this.pulseCursor = (this.pulseCursor + 1) % this.news.length;
    return item;
  }
}
