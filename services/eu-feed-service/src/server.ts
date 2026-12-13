import cors from 'cors';
import express from 'express';
import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { EuFeedStore } from './services/feedStore';
import { InstitutionId } from './types';

const PORT = Number(process.env.PORT || 4000);
const REFRESH_MS = Number(process.env.REFRESH_INTERVAL_MS || 180_000);
const PULSE_MS = Number(process.env.WS_PULSE_INTERVAL_MS || 10_000);

const app = express();
app.use(cors());
app.use(express.json());

const store = new EuFeedStore();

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
    sources: snap.sourceHealth,
  });
});

app.get('/api/snapshot', (req, res) => {
  const instParam = typeof req.query.institutions === 'string' ? req.query.institutions : '';
  const institutions = instParam
    ? (instParam.split(',').filter(Boolean) as InstitutionId[])
    : undefined;
  const policyArea = typeof req.query.policyArea === 'string' ? req.query.policyArea : undefined;
  const country = typeof req.query.country === 'string' ? req.query.country : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : undefined;

  res.json(store.getSnapshot({ institutions, policyArea, country, limit }));
});

app.get('/api/news', (req, res) => {
  const instParam = typeof req.query.institutions === 'string' ? req.query.institutions : '';
  const institutions = instParam
    ? (instParam.split(',').filter(Boolean) as InstitutionId[])
    : undefined;
  const policyArea = typeof req.query.policyArea === 'string' ? req.query.policyArea : undefined;
  const country = typeof req.query.country === 'string' ? req.query.country : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : undefined;

  const snap = store.getSnapshot({ institutions, policyArea, country, limit });
  res.json({ timestamp: snap.timestamp, items: snap.news, sourceHealth: snap.sourceHealth });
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
  if (group && group !== 'ALL') {
    meps = meps.filter((m) => m.politicalGroup === group);
  }
  if (country && country !== 'ALL') {
    meps = meps.filter((m) => m.countryCode === country);
  }
  res.json({
    timestamp: snap.timestamp,
    total: meps.length,
    politicalGroups: snap.politicalGroups,
    meps,
  });
});

app.get('/api/procedures', (_req, res) => {
  const snap = store.getSnapshot();
  res.json({
    timestamp: snap.timestamp,
    total: snap.procedures.length,
    procedures: snap.procedures,
  });
});

app.post('/api/refresh', async (_req, res) => {
  const snap = await store.refreshAll();
  res.json({ status: 'refreshed', timestamp: snap.timestamp, newsCount: snap.news.length });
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

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
      } else if (msg.type === 'request_snapshot') {
        ws.send(JSON.stringify({ type: 'snapshot', payload: store.getSnapshot() }));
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
  server.listen(PORT, () => {
    console.log(`[eu-feed-service] REST + WebSocket server running on http://0.0.0.0:${PORT}`);
    console.log(`[eu-feed-service] WebSocket endpoint: ws://0.0.0.0:${PORT}/ws`);
  });

  // Initial live fetch from official EU RSS & Open Data endpoints
  await store.refreshAll();
  const health = store.getSnapshot().sourceHealth;
  console.log('[eu-feed-service] Initial source health:');
  for (const h of health) {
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
