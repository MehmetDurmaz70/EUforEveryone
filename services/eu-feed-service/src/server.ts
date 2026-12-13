import cors from 'cors';
import express from 'express';
import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { COUNTRY_BY_ISO3 } from './data/geoKeywords';
import { FALLBACK_PROCEDURES } from './data/fallbackData';
import {
  getEcArchiveFacets,
  getEcArchiveTotalRecords,
  getMapCountryArchiveCounts,
  searchEcLiveArchive,
} from './fetchers/ecHistoricalFetcher';
import { fetchMepDetailedProfile } from './fetchers/epApiFetcher';
import {
  fetchHowTheyVoteLawDetail,
  getLawsArchiveTotalCount,
  searchHowTheyVoteArchive,
} from './fetchers/votesFetcher';
import { EuFeedStore } from './services/feedStore';
import { GeoScope, InstitutionId } from './types';

const PORT = Number(process.env.PORT || 4000);
const REFRESH_MS = Number(process.env.REFRESH_INTERVAL_MS || 180_000);
const PULSE_MS = Number(process.env.WS_PULSE_INTERVAL_MS || 8_000);

const app = express();
app.use(cors());
app.use(express.json());

const store = new EuFeedStore();
const portraitUrlCache = new Map<string, string | null>();

function parseFilters(query: express.Request['query']) {
  const instParam = typeof query.institutions === 'string' ? query.institutions : '';
  const institutions = instParam
    ? (instParam.split(',').filter(Boolean) as InstitutionId[])
    : undefined;
  const policyArea = typeof query.policyArea === 'string' ? query.policyArea : undefined;
  const country = typeof query.country === 'string' ? query.country : undefined;
  const geoScope =
    query.geoScope === 'country' || query.geoScope === 'region' || query.geoScope === 'eu-wide'
      ? (query.geoScope as GeoScope)
      : undefined;
  const region = typeof query.region === 'string' ? query.region : undefined;
  const fromMs = query.from ? Number(query.from) : undefined;
  const toMs = query.to ? Number(query.to) : undefined;
  const limit = query.limit ? Number(query.limit) : undefined;
  return {
    institutions,
    policyArea,
    country,
    geoScope,
    region,
    fromMs: Number.isFinite(fromMs) ? fromMs : undefined,
    toMs: Number.isFinite(toMs) ? toMs : undefined,
    limit: Number.isFinite(limit) ? limit : undefined,
  };
}

app.get('/api/health', (_req, res) => {
  const snap = store.getSnapshot();
  const liveCount = snap.sourceHealth.filter((s) => s.status === 'live').length;
  res.json({
    status: 'ok',
    service: 'eu-feed-service',
    timestamp: snap.timestamp,
    newsCount: snap.news.length,
    mepCount: snap.meps.length,
    procedureCount: snap.procedures.length,
    liveSources: liveCount,
    totalSources: snap.sourceHealth.length,
    database: store.getDbStats(),
    sources: snap.sourceHealth,
  });
});

// Full-text synonym-aware SQLite search across headlines & scraped full bodies
app.get('/api/search', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const limit = req.query.limit ? Number(req.query.limit) : 150;
  const items = store.searchDocuments(q, Number.isFinite(limit) ? limit : 150);
  res.json({ query: q, total: items.length, archiveTotalRecords: getEcArchiveTotalRecords(), items });
});

// Dynamic Live Category & Scope Facet Counts across 131,706+ EC Press Corner records (supports date range!)
app.get('/api/archive/facets', async (req, res) => {
  const scope = typeof req.query.scope === 'string' ? req.query.scope.trim() : 'All Scopes';
  const fromDate = typeof req.query.fromDate === 'string' ? req.query.fromDate.trim() : undefined;
  const toDate = typeof req.query.toDate === 'string' ? req.query.toDate.trim() : undefined;
  const facets = await getEcArchiveFacets(scope, fromDate || undefined, toDate || undefined);
  res.json(facets);
});

// Period-aware global country archive totals for accurate World Choropleth shading (All Archive vs EU Mandate Terms)
app.get('/api/map/counts', async (req, res) => {
  const fromDate = typeof req.query.fromDate === 'string' ? req.query.fromDate.trim() : undefined;
  const toDate = typeof req.query.toDate === 'string' ? req.query.toDate.trim() : undefined;
  const counts = await getMapCountryArchiveCounts(fromDate || undefined, toDate || undefined);
  res.json({
    fromDate: fromDate || null,
    toDate: toDate || null,
    countriesCount: Object.keys(counts).length,
    counts,
  });
});

// Federated 131,706+ Live EU Archive — 40-by-40 Pagination, Date Range, Oldest/Newest Sort, Scope, Multi-Category & Multi-Institution!
app.get('/api/archive', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const scope = typeof req.query.scope === 'string' ? req.query.scope.trim() : 'All Scopes';
  const rawCategory = typeof req.query.category === 'string' ? req.query.category.trim() : 'All';
  const rawCategories = typeof req.query.categories === 'string' ? req.query.categories.trim() : '';
  const selectedCategories = rawCategories
    ? rawCategories
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && s !== 'All')
    : rawCategory && rawCategory !== 'All'
    ? [rawCategory]
    : [];

  const rawInsts = typeof req.query.institutions === 'string' ? req.query.institutions.trim() : '';
  const allowedInsts: InstitutionId[] = rawInsts
    ? rawInsts
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s): s is InstitutionId => ['commission', 'parliament', 'council', 'ecb'].includes(s))
    : ['commission', 'parliament', 'council', 'ecb'];
  const effectiveInsts: InstitutionId[] =
    allowedInsts.length > 0 ? allowedInsts : ['commission', 'parliament', 'council', 'ecb'];
  const includeCommission = effectiveInsts.includes('commission');

  const fromDate = typeof req.query.fromDate === 'string' ? req.query.fromDate.trim() : undefined;
  const toDate = typeof req.query.toDate === 'string' ? req.query.toDate.trim() : undefined;
  const sort: 'desc' | 'asc' = req.query.sort === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(50, Math.max(10, Number(req.query.pageSize || 40)));

  const fromMs = fromDate ? new Date(`${fromDate}T00:00:00Z`).getTime() : null;
  const toMs = toDate ? new Date(`${toDate}T23:59:59Z`).getTime() : null;
  const scopeLow = scope.toLowerCase();

  const matchesLocalFilters = (item: any) => {
    if (!effectiveInsts.includes(item.institution)) return false;
    if (selectedCategories.length > 0 && !selectedCategories.includes(item.policyArea)) return false;
    if (scope !== 'All Scopes') {
      const regs = [item.region, ...(item.regions || [])].map((r: string) => String(r || '').toLowerCase());
      if (scopeLow === 'eu-wide') {
        if (item.geoScope !== 'eu-wide' && !regs.includes('eu-wide')) return false;
      } else if (scopeLow === 'middle east') {
        if (!regs.some((r: string) => r.includes('middle east') || r === 'mena')) return false;
      } else if (!regs.some((r: string) => r.includes(scopeLow))) {
        return false;
      }
    }
    const ts = new Date(item.publishedAt).getTime();
    if (fromMs && ts < fromMs) return false;
    if (toMs && ts > toMs) return false;
    return true;
  };

  // Case 1: User filtered to ONLY non-Commission institutions (Parliament / Council / ECB) -> paginate full live SQLite/RSS pool
  if (!includeCommission) {
    const rawLocal = q ? store.searchDocuments(q, 500) : store.getSnapshot({ limit: 1500 }).news;
    const matched = rawLocal.filter(matchesLocalFilters);
    matched.sort((a, b) =>
      sort === 'asc'
        ? new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
        : new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
    const totalMatching = matched.length;
    const totalPages = Math.max(1, Math.ceil(totalMatching / pageSize));
    const startIdx = (page - 1) * pageSize;
    const slice = matched.slice(startIdx, startIdx + pageSize);

    res.json({
      query: q,
      scope,
      category: selectedCategories.length === 1 ? selectedCategories[0] : 'All',
      categories: selectedCategories,
      institutions: effectiveInsts,
      fromDate: fromDate || null,
      toDate: toDate || null,
      sort,
      page,
      pageSize,
      archiveTotalRecords: getEcArchiveTotalRecords(),
      matchingTotal: totalMatching,
      totalPages,
      hasMore: page < totalPages,
      items: slice,
    });
    return;
  }

  // Case 2: Commission included (alone or combined with Parliament / Council / ECB)
  let ecRes: { totalMatching: number; totalPages: number; hasMore: boolean; items: any[] };
  if (selectedCategories.length <= 1) {
    const singleCat = selectedCategories[0] || 'All';
    ecRes = await searchEcLiveArchive({
      query: q,
      scope,
      category: singleCat,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      sort,
      page,
      pageSize,
    });
    if (ecRes.items.length > 0) {
      const tagged = ecRes.items.map((item) => ({
        ...item,
        policyArea: singleCat !== 'All' ? (singleCat as any) : item.policyArea,
        regions:
          scope && scope !== 'All Scopes'
            ? Array.from(new Set([scope, ...(item.regions || [])]))
            : item.regions,
      }));
      store.persistDocuments(tagged);
      ecRes.items = tagged;
    }
  } else {
    // Multi-category live federated search across up to 6 selected categories in parallel
    const catsToQuery = selectedCategories.slice(0, 6);
    const perCatSize = Math.max(10, Math.ceil(pageSize / catsToQuery.length) + 4);
    const batches = await Promise.all(
      catsToQuery.map(async (cat) => {
        const r = await searchEcLiveArchive({
          query: q,
          scope,
          category: cat,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          sort,
          page,
          pageSize: perCatSize,
        });
        return {
          ...r,
          items: r.items.map((item) => ({
            ...item,
            policyArea: cat as any,
            regions:
              scope && scope !== 'All Scopes'
                ? Array.from(new Set([scope, ...(item.regions || [])]))
                : item.regions,
          })),
        };
      })
    );
    const totalMatching = batches.reduce((acc, b) => acc + b.totalMatching, 0);
    const totalPages = Math.max(1, Math.ceil(totalMatching / pageSize));
    const mergedEc = batches.flatMap((b) => b.items);
    if (mergedEc.length > 0) store.persistDocuments(mergedEc);
    ecRes = {
      totalMatching,
      totalPages,
      hasMore: page < totalPages,
      items: mergedEc,
    };
  }

  // Merge fresh live SQLite/RSS bulletins matching the selected institutions/categories/scope on Page 1 (Newest First)
  const localPool = q ? store.searchDocuments(q, 80) : store.getSnapshot({ limit: 150 }).news;
  const localHits =
    page === 1 && sort === 'desc' ? localPool.filter(matchesLocalFilters).slice(0, 18) : [];

  const seen = new Set<string>();
  const items = [...localHits, ...ecRes.items]
    .filter((item) => {
      if (!effectiveInsts.includes(item.institution)) return false;
      const key = item.title.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) =>
      sort === 'asc'
        ? new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
        : new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )
    .slice(0, Math.max(pageSize, localHits.length + pageSize));

  res.json({
    query: q,
    scope,
    category: selectedCategories.length === 1 ? selectedCategories[0] : 'All',
    categories: selectedCategories,
    institutions: effectiveInsts,
    fromDate: fromDate || null,
    toDate: toDate || null,
    sort,
    page,
    pageSize,
    archiveTotalRecords: getEcArchiveTotalRecords(),
    matchingTotal: Math.max(ecRes.totalMatching, items.length),
    totalPages: ecRes.totalPages,
    hasMore: ecRes.hasMore,
    items,
  });
});

// On-Demand Deep Country Archive (40-by-40, supports date range & sort, synchronized with bottom wire!)
app.get('/api/country/:iso3/archive', async (req, res) => {
  const iso3 = String(req.params.iso3 || '').toUpperCase().trim();
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(50, Math.max(10, Number(req.query.pageSize || 40)));
  const fromDate = typeof req.query.fromDate === 'string' ? req.query.fromDate.trim() : undefined;
  const toDate = typeof req.query.toDate === 'string' ? req.query.toDate.trim() : undefined;
  const sort: 'desc' | 'asc' = req.query.sort === 'asc' ? 'asc' : 'desc';
  const meta = COUNTRY_BY_ISO3.get(iso3);
  const queryName = meta?.name || iso3;

  const ecRes = await searchEcLiveArchive({
    query: queryName,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    sort,
    page,
    pageSize,
    forcedCountryIso3: meta ? iso3 : undefined,
  });

  if (ecRes.items.length > 0) {
    store.persistDocuments(ecRes.items);
  }

  const fromMs = fromDate ? new Date(`${fromDate}T00:00:00Z`).getTime() : null;
  const toMs = toDate ? new Date(`${toDate}T23:59:59Z`).getTime() : null;
  const localHits =
    page === 1 && sort === 'desc'
      ? store.searchDocuments(queryName, 30).filter((item) => {
          if (item.institution === 'commission') return false;
          const ts = new Date(item.publishedAt).getTime();
          if (fromMs && ts < fromMs) return false;
          if (toMs && ts > toMs) return false;
          return true;
        })
      : [];

  const seen = new Set<string>();
  const items = [...localHits, ...ecRes.items]
    .filter((item) => {
      const key = item.title.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) =>
      sort === 'asc'
        ? new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
        : new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

  res.json({
    iso3,
    countryName: queryName,
    page,
    pageSize,
    sort,
    archiveTotalRecords: getEcArchiveTotalRecords(),
    matchingTotal: Math.max(ecRes.totalMatching, items.length),
    totalPages: ecRes.totalPages,
    hasMore: ecRes.hasMore,
    items,
  });
});

// Import historical archive JSON directly into persistent SQLite database
app.post('/api/admin/import', (req, res) => {
  const rows = Array.isArray(req.body?.items) ? req.body.items : Array.isArray(req.body) ? req.body : [];
  if (rows.length === 0) {
    res.status(400).json({ error: 'Provide JSON array under items[]' });
    return;
  }
  const imported = store.importHistoricalDocuments(rows);
  res.json({ status: 'ok', imported, database: store.getDbStats() });
});

app.get('/api/snapshot', (req, res) => {
  res.json(store.getSnapshot(parseFilters(req.query)));
});

app.get('/api/news', (req, res) => {
  const snap = store.getSnapshot(parseFilters(req.query));
  res.json({
    timestamp: snap.timestamp,
    totalAvailableNews: snap.totalAvailableNews,
    items: snap.news,
    sourceHealth: snap.sourceHealth,
  });
});

app.get('/api/institutions', (_req, res) => {
  const snap = store.getSnapshot();
  res.json({
    timestamp: snap.timestamp,
    institutions: snap.institutions,
    politicalGroups: snap.politicalGroups,
    mepsCount: snap.meps.length,
  });
});

app.get('/api/meps', (req, res) => {
  const snap = store.getSnapshot();
  const group = typeof req.query.group === 'string' ? req.query.group : undefined;
  const country = typeof req.query.country === 'string' ? req.query.country.toUpperCase() : undefined;

  let meps = snap.meps;
  if (group && group !== 'ALL') meps = meps.filter((m) => m.politicalGroup === group);
  if (country && country !== 'ALL') meps = meps.filter((m) => m.countryCode === country);
  res.json({ timestamp: snap.timestamp, total: meps.length, politicalGroups: snap.politicalGroups, meps });
});

// Live on-demand individual MEP intelligence (EP committees + HowTheyVote individual votes + EP speeches), cached in SQLite!
app.get('/api/mep/:id/profile', async (req, res) => {
  const id = String(req.params.id || '').trim();
  const cached = store.getCachedMepProfile(id);
  if (cached) {
    res.json(cached);
    return;
  }
  const member = store.findMepById(id);
  const profile = await fetchMepDetailedProfile(id, member);
  if (profile.fetchedLive) {
    store.saveMepProfile(profile);
  }
  res.json(profile);
});

// Resolves & caches official Wikipedia portrait thumbnail URL for EU Commissioners, Council & ECB leaders
app.get('/api/portrait', async (req, res) => {
  const rawName = typeof req.query.name === 'string' ? req.query.name.trim() : '';
  if (!rawName) {
    res.status(400).json({ url: null });
    return;
  }
  if (portraitUrlCache.has(rawName)) {
    res.json({ name: rawName, url: portraitUrlCache.get(rawName) });
    return;
  }
  try {
    const slug = encodeURIComponent(rawName.replace(/\s+/g, '_'));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'EUforCitizens-AcademicStudentProject/2.0 (mailto:durmazmehmet70@gmail.com)' },
    });
    clearTimeout(timer);
    if (!r.ok) {
      portraitUrlCache.set(rawName, null);
      res.json({ name: rawName, url: null });
      return;
    }
    const j: any = await r.json();
    const thumb = j?.thumbnail?.source || j?.originalimage?.source || null;
    portraitUrlCache.set(rawName, thumb);
    res.json({ name: rawName, url: thumb });
  } catch {
    portraitUrlCache.set(rawName, null);
    res.json({ name: rawName, url: null });
  }
});

app.get('/api/procedures', (req, res) => {
  const snap = store.getSnapshot(parseFilters(req.query));
  res.json({
    timestamp: snap.timestamp,
    total: snap.procedures.length,
    lawsArchiveTotal: getLawsArchiveTotalCount(),
    procedures: snap.procedures,
  });
});

// Federated 2,577+ Full Historical EU Laws & Parliamentary Votes Archive (Paginated + Searchable!)
app.get('/api/laws/archive', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'all';
  const term = typeof req.query.term === 'string' ? req.query.term.trim() : 'all';
  const sort: 'desc' | 'asc' = req.query.sort === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(40, Math.max(10, Number(req.query.pageSize || 30)));

  const htv = await searchHowTheyVoteArchive({ query: q, page, pageSize, sort, term });

  // Merge landmark curated OLP bills (AI Act, CBAM, EDIP, Digital Euro...) on Page 1 when matching query
  const qLow = q.toLowerCase();
  const landmarkMatches =
    page === 1
      ? FALLBACK_PROCEDURES.filter((p) => {
          if (!qLow) return true;
          return `${p.title} ${p.shortTitle} ${p.reference} ${p.policyArea} ${p.summary}`
            .toLowerCase()
            .includes(qLow);
        })
      : [];

  const seen = new Set<string>();
  let items = [...landmarkMatches, ...htv.items].filter((p) => {
    const k = `${p.reference.toUpperCase()}-${p.shortTitle.slice(0, 24).toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  if (status === 'completed' || status === 'adopted') {
    items = items.filter((p) => p.currentStage === 'adopted' || p.progressPercent === 100);
  } else if (status === 'active') {
    items = items.filter((p) => p.currentStage !== 'adopted' && p.progressPercent !== 100);
  }

  items.sort((a, b) =>
    sort === 'asc'
      ? new Date(a.introducedDate || a.lastUpdated).getTime() - new Date(b.introducedDate || b.lastUpdated).getTime()
      : new Date(b.lastUpdated || b.introducedDate).getTime() - new Date(a.lastUpdated || a.introducedDate).getTime()
  );

  res.json({
    query: q,
    status,
    term,
    sort,
    page,
    pageSize,
    lawsArchiveTotal: getLawsArchiveTotalCount(),
    matchingTotal: Math.max(htv.totalMatching, items.length),
    totalPages: htv.totalPages,
    hasMore: htv.hasMore,
    items,
  });
});

// On-demand exact party-by-party roll-call vote breakdown for ANY of the 2,577+ EU laws!
app.get('/api/laws/:id/detail', async (req, res) => {
  const id = String(req.params.id || '').trim();
  const localLandmark = FALLBACK_PROCEDURES.find((p) => p.id === id);
  if (localLandmark) {
    res.json(localLandmark);
    return;
  }
  const detail = await fetchHowTheyVoteLawDetail(id);
  if (!detail) {
    res.status(404).json({ error: 'Law detail not found' });
    return;
  }
  res.json(detail);
});

app.post('/api/refresh', async (_req, res) => {
  const snap = await store.refreshAll();
  const liveCount = snap.sourceHealth.filter((s) => s.status === 'live').length;
  res.json({
    status: 'refreshed',
    timestamp: snap.timestamp,
    newsCount: snap.news.length,
    procedureCount: snap.procedures.length,
    liveSources: liveCount,
    totalSources: snap.sourceHealth.length,
  });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(message: unknown): void {
  const data = JSON.stringify(message);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'snapshot', payload: store.getSnapshot() }));
  ws.send(JSON.stringify({ type: 'pulse', payload: store.nextLivePulse() }));

  ws.on('message', async (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
      } else if (msg.type === 'request_snapshot') {
        ws.send(JSON.stringify({ type: 'snapshot', payload: store.getSnapshot() }));
      } else if (msg.type === 'refresh') {
        await store.refreshAll();
      }
    } catch {
      // ignore malformed frames
    }
  });
});

store.on('snapshot', (snapshot) => {
  broadcast({ type: 'snapshot', payload: snapshot });
});

async function bootstrap(): Promise<void> {
  await store.init();
  const dbInit = store.getDbStats();
  console.log(`[eu-feed-service] SQLite DB ready at ${dbInit.dbPath} (${dbInit.documentsCount} docs, ${dbInit.proceduresCount} laws persisted)`);

  server.listen(PORT, () => {
    console.log(`[eu-feed-service] REST + WebSocket server running on http://0.0.0.0:${PORT}`);
    console.log(`[eu-feed-service] WebSocket endpoint: ws://0.0.0.0:${PORT}/ws`);
  });

  await store.refreshAll();
  const snap = store.getSnapshot();
  const dbAfter = store.getDbStats();
  console.log(`[eu-feed-service] Loaded ${snap.news.length} news (${dbAfter.fullTextDocumentsCount} full-text), ${snap.meps.length} MEPs, ${snap.procedures.length} laws/votes.`);
  for (const h of snap.sourceHealth) {
    console.log(`  - ${h.source}: ${h.status.toUpperCase()} (${h.itemCount} items)${h.error ? ` [${h.error}]` : ''}`);
  }

  setInterval(() => {
    store.refreshAll().catch((err) => console.error('[eu-feed-service] Refresh failed:', err));
  }, REFRESH_MS);

  setInterval(() => {
    if (wss.clients.size > 0) {
      broadcast({ type: 'pulse', payload: store.nextLivePulse() });
    }
  }, PULSE_MS);
}

bootstrap().catch((err) => {
  console.error('[eu-feed-service] Fatal error:', err);
  process.exit(1);
});
