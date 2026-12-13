import cors from 'cors';
import express from 'express';
import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { COUNTRY_BY_ISO3 } from './data/geoKeywords';
import { getEcArchiveFacets, getEcArchiveTotalRecords, searchEcLiveArchive } from './fetchers/ecHistoricalFetcher';
import { fetchMepDetailedProfile } from './fetchers/epApiFetcher';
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

// Dynamic Live Category & Scope Facet Counts across 131,706+ EC Press Corner records
app.get('/api/archive/facets', async (req, res) => {
  const scope = typeof req.query.scope === 'string' ? req.query.scope.trim() : 'All Scopes';
  const facets = await getEcArchiveFacets(scope);
  res.json(facets);
});

// Federated 131,706+ Live EU Archive Pagination + Keyword/Scope/Category Search (caches fetched pages into SQLite!)
app.get('/api/archive', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const scope = typeof req.query.scope === 'string' ? req.query.scope.trim() : 'All Scopes';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : 'All';
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(40, Math.max(10, Number(req.query.pageSize || 24)));
  const year = typeof req.query.year === 'string' ? req.query.year.trim() : '';

  const localHits = q ? store.searchDocuments(q, 200) : [];
  const ecRes = await searchEcLiveArchive({ query: q, scope, category, page, pageSize });
  if (ecRes.items.length > 0) {
    // Tag returned EC items cleanly with the selected category/scope if fetched via live category query
    const tagged = ecRes.items.map((item) => ({
      ...item,
      policyArea: category && category !== 'All' ? (category as any) : item.policyArea,
      regions:
        scope && scope !== 'All Scopes'
          ? Array.from(new Set([scope, ...(item.regions || [])]))
          : item.regions,
    }));
    store.persistDocuments(tagged);
    ecRes.items = tagged;
  }

  // Merge local SQLite matches (Council/EP/ECB/ECHO) on page 1 with live paginated EC archive
  const combined = page === 1 ? [...localHits, ...ecRes.items] : ecRes.items;
  const seen = new Set<string>();
  let items = combined.filter((item) => {
    const key = item.title.toLowerCase().trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (year && /^\d{4}$/.test(year)) {
    const targetYear = Number(year);
    items = items.filter((item) => new Date(item.publishedAt).getFullYear() === targetYear);
  }

  items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  res.json({
    query: q,
    page,
    pageSize,
    archiveTotalRecords: getEcArchiveTotalRecords(),
    matchingTotal: Math.max(ecRes.totalMatching, items.length),
    hasMore: ecRes.items.length >= Math.min(8, pageSize - 2),
    items: items.slice(0, pageSize + (page === 1 ? 12 : 0)),
  });
});

// On-Demand Deep Country Archive (e.g. clicking Türkiye fetches across all 131,706+ official EU records!)
app.get('/api/country/:iso3/archive', async (req, res) => {
  const iso3 = String(req.params.iso3 || '').toUpperCase().trim();
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(30, Math.max(10, Number(req.query.pageSize || 20)));
  const meta = COUNTRY_BY_ISO3.get(iso3);
  const queryName = meta?.name || iso3;

  const localHits = store.searchDocuments(queryName, 80);
  const ecRes = await searchEcLiveArchive({
    query: queryName,
    page,
    pageSize,
    forcedCountryIso3: meta ? iso3 : undefined,
  });

  if (ecRes.items.length > 0) {
    store.persistDocuments(ecRes.items);
  }

  const combined = page === 1 ? [...localHits, ...ecRes.items] : ecRes.items;
  const seen = new Set<string>();
  const items = combined
    .filter((item) => {
      const key = item.title.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  res.json({
    iso3,
    countryName: queryName,
    page,
    archiveTotalRecords: getEcArchiveTotalRecords(),
    matchingTotal: Math.max(ecRes.totalMatching, items.length),
    hasMore: ecRes.items.length >= 8,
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
  res.json({ timestamp: snap.timestamp, total: snap.procedures.length, procedures: snap.procedures });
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
