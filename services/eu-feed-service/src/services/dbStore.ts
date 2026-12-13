import fs from 'fs';
import path from 'path';
import initSqlJs, { Database } from 'sql.js';
import { EuNewsItem, LegislativeProcedure, MepDetailedProfile } from '../types';

const DEFAULT_DB_PATH = process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'euforcitizens.db');

const SEARCH_SYNONYMS: Array<[string, string[]]> = [
  ['turkiye', ['turkiye', 'turkey', 'turkish', 'ankara']],
  ['turkey', ['turkiye', 'turkey', 'turkish', 'ankara']],
  ['netherlands', ['netherlands', 'dutch', 'holland', 'amsterdam', 'utrecht']],
  ['germany', ['germany', 'german', 'berlin']],
  ['france', ['france', 'french', 'paris']],
  ['ukraine', ['ukraine', 'ukrainian', 'kyiv']],
  ['middle east', ['middle east', 'gaza', 'israel', 'palestine', 'lebanon', 'iran', 'syria', 'mena']],
  ['black sea', ['black sea', 'turkiye', 'turkey', 'ukraine', 'romania', 'bulgaria', 'georgia']],
];

function stripAccents(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .toLowerCase();
}

export class EuSqliteStore {
  private db: Database | null = null;
  private dbPath: string;
  private readyPromise: Promise<void> | null = null;

  constructor(dbPath = DEFAULT_DB_PATH) {
    this.dbPath = dbPath;
  }

  async init(): Promise<void> {
    if (this.db) return;
    if (!this.readyPromise) {
      this.readyPromise = this.openDatabase();
    }
    return this.readyPromise;
  }

  private async openDatabase(): Promise<void> {
    const SQL = await initSqlJs();
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(this.dbPath)) {
      try {
        const buffer = fs.readFileSync(this.dbPath);
        this.db = new SQL.Database(buffer);
      } catch {
        this.db = new SQL.Database();
      }
    } else {
      this.db = new SQL.Database();
    }

    this.db.run(`
      CREATE TABLE IF NOT EXISTS documents (
        title_key TEXT PRIMARY KEY,
        id TEXT NOT NULL,
        institution TEXT NOT NULL,
        published_at TEXT NOT NULL,
        geo_scope TEXT NOT NULL,
        region TEXT NOT NULL,
        policy_area TEXT NOT NULL,
        has_full_text INTEGER DEFAULT 0,
        search_blob TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_docs_published ON documents(published_at DESC);
      CREATE INDEX IF NOT EXISTS idx_docs_scope ON documents(geo_scope);
      CREATE INDEX IF NOT EXISTS idx_docs_inst ON documents(institution);

      CREATE TABLE IF NOT EXISTS procedures (
        id TEXT PRIMARY KEY,
        reference TEXT NOT NULL,
        introduced_date TEXT NOT NULL,
        last_updated TEXT NOT NULL,
        current_stage TEXT NOT NULL,
        payload_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_procs_intro ON procedures(introduced_date ASC);

      CREATE TABLE IF NOT EXISTS mep_profiles (
        id TEXT PRIMARY KEY,
        cached_at INTEGER NOT NULL,
        payload_json TEXT NOT NULL
      );
    `);

    // Remove legacy synthetic seed records (arch-* / generic presscorner/home/en links)
    // so only authentic live EU publications with real article URLs remain in SQLite.
    this.purgeSyntheticSeedDocuments();
    this.persist();
  }

  purgeSyntheticSeedDocuments(): number {
    if (!this.db) return 0;
    try {
      this.db.run(`
        DELETE FROM documents
        WHERE id LIKE 'arch-%'
           OR payload_json LIKE '%presscorner/home/en%'
           OR (payload_json LIKE '%"isLiveFetched":false%' AND id NOT LIKE 'imp-%')
      `);
      return this.db.getRowsModified();
    } catch {
      return 0;
    }
  }

  private persist(): void {
    if (!this.db) return;
    try {
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const data = this.db.export();
      const tmp = `${this.dbPath}.tmp`;
      fs.writeFileSync(tmp, Buffer.from(data));
      fs.renameSync(tmp, this.dbPath);
    } catch {
      // Non-fatal in read-only test environments
    }
  }

  upsertDocuments(items: EuNewsItem[]): number {
    if (!this.db || items.length === 0) return 0;
    const now = new Date().toISOString();
    let upserted = 0;

    // Load existing fullText so an RSS snippet never overwrites already-scraped fullText
    const existingFullText = new Map<string, string>();
    const existingStmt = this.db.prepare('SELECT title_key, payload_json FROM documents WHERE has_full_text = 1');
    while (existingStmt.step()) {
      const row = existingStmt.getAsObject() as { title_key: string; payload_json: string };
      try {
        const parsed = JSON.parse(row.payload_json) as EuNewsItem;
        if (parsed.fullText) existingFullText.set(row.title_key, parsed.fullText);
      } catch {}
    }
    existingStmt.free();

    const stmt = this.db.prepare(`
      INSERT INTO documents (title_key, id, institution, published_at, geo_scope, region, policy_area, has_full_text, search_blob, payload_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(title_key) DO UPDATE SET
        institution = excluded.institution,
        published_at = excluded.published_at,
        geo_scope = excluded.geo_scope,
        region = excluded.region,
        policy_area = excluded.policy_area,
        has_full_text = MAX(documents.has_full_text, excluded.has_full_text),
        search_blob = CASE WHEN length(excluded.search_blob) >= length(documents.search_blob) THEN excluded.search_blob ELSE documents.search_blob END,
        payload_json = CASE WHEN excluded.has_full_text >= documents.has_full_text THEN excluded.payload_json ELSE documents.payload_json END,
        updated_at = excluded.updated_at
    `);

    this.db.run('BEGIN TRANSACTION');
    try {
      for (const raw of items) {
        const titleKey = stripAccents(raw.title).trim();
        if (!titleKey) continue;
        const merged: EuNewsItem =
          !raw.fullText && existingFullText.has(titleKey)
            ? { ...raw, fullText: existingFullText.get(titleKey) }
            : raw;
        const hasFullText = merged.fullText && merged.fullText.length > 120 ? 1 : 0;
        const searchBlob = stripAccents(
          [
            merged.title,
            merged.description,
            merged.fullText || '',
            merged.institutionName,
            merged.policyArea,
            merged.region,
            ...(merged.regions || []),
            ...(merged.countryNames || []),
            ...(merged.countries || []),
          ].join(' ')
        );

        stmt.run([
          titleKey,
          merged.id,
          merged.institution,
          merged.publishedAt,
          merged.geoScope || 'eu-wide',
          merged.region || 'EU-Wide',
          merged.policyArea,
          hasFullText,
          searchBlob,
          JSON.stringify(merged),
          now,
        ]);
        upserted++;
      }
      this.db.run('COMMIT');
    } catch (err) {
      console.error('[dbStore] upsertDocuments rollback:', err);
      this.db.run('ROLLBACK');
    } finally {
      stmt.free();
    }

    this.persist();
    return upserted;
  }

  getAllDocuments(limit = 1500): EuNewsItem[] {
    if (!this.db) return [];
    const out: EuNewsItem[] = [];
    const stmt = this.db.prepare('SELECT payload_json FROM documents ORDER BY published_at DESC LIMIT ?');
    stmt.bind([limit]);
    while (stmt.step()) {
      const row = stmt.getAsObject() as { payload_json: string };
      try {
        out.push(JSON.parse(row.payload_json) as EuNewsItem);
      } catch {}
    }
    stmt.free();
    return out;
  }

  searchDocuments(query: string, limit = 150): EuNewsItem[] {
    if (!this.db) return [];
    const clean = stripAccents(query).trim();
    if (!clean) return this.getAllDocuments(limit);

    // Expand synonyms (e.g. "turkiye" -> matches both "turkiye" and "turkey")
    const synEntry = SEARCH_SYNONYMS.find(([k]) => clean.includes(k));
    const terms = synEntry ? synEntry[1] : [clean];

    const whereClauses = terms.map(() => 'search_blob LIKE ?').join(' OR ');
    const params = [...terms.map((t) => `%${t}%`), limit];

    const out: EuNewsItem[] = [];
    const stmt = this.db.prepare(
      `SELECT payload_json FROM documents WHERE ${whereClauses} ORDER BY published_at DESC LIMIT ?`
    );
    stmt.bind(params);
    while (stmt.step()) {
      const row = stmt.getAsObject() as { payload_json: string };
      try {
        out.push(JSON.parse(row.payload_json) as EuNewsItem);
      } catch {}
    }
    stmt.free();
    return out;
  }

  upsertProcedures(procs: LegislativeProcedure[]): void {
    if (!this.db || procs.length === 0) return;
    const stmt = this.db.prepare(`
      INSERT INTO procedures (id, reference, introduced_date, last_updated, current_stage, payload_json)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        reference = excluded.reference,
        introduced_date = excluded.introduced_date,
        last_updated = excluded.last_updated,
        current_stage = excluded.current_stage,
        payload_json = excluded.payload_json
    `);

    this.db.run('BEGIN TRANSACTION');
    try {
      for (const p of procs) {
        stmt.run([
          p.id,
          p.reference,
          p.introducedDate || p.lastUpdated,
          p.lastUpdated,
          p.currentStage,
          JSON.stringify(p),
        ]);
      }
      this.db.run('COMMIT');
    } catch {
      this.db.run('ROLLBACK');
    } finally {
      stmt.free();
    }
    this.persist();
  }

  getAllProcedures(): LegislativeProcedure[] {
    if (!this.db) return [];
    const out: LegislativeProcedure[] = [];
    const stmt = this.db.prepare('SELECT payload_json FROM procedures ORDER BY introduced_date ASC');
    while (stmt.step()) {
      const row = stmt.getAsObject() as { payload_json: string };
      try {
        out.push(JSON.parse(row.payload_json) as LegislativeProcedure);
      } catch {}
    }
    stmt.free();
    return out;
  }

  getCachedMepProfile(mepId: string, maxAgeMs = 24 * 3600_000): MepDetailedProfile | null {
    if (!this.db) return null;
    const stmt = this.db.prepare('SELECT cached_at, payload_json FROM mep_profiles WHERE id = ?');
    stmt.bind([mepId]);
    let result: MepDetailedProfile | null = null;
    if (stmt.step()) {
      const row = stmt.getAsObject() as { cached_at: number; payload_json: string };
      if (Date.now() - Number(row.cached_at) < maxAgeMs) {
        try {
          const parsed = JSON.parse(row.payload_json) as MepDetailedProfile;
          // Auto-refresh older cached profiles that lacked decoded committee names or 16-vote rebel checks
          if (
            (parsed.committeeRoles > 0 && (!parsed.committees || parsed.committees.length === 0)) ||
            (parsed.individualVotes && parsed.individualVotes.length > 0 && parsed.individualVotes.length <= 8)
          ) {
            result = null;
          } else {
            result = parsed;
          }
        } catch {}
      }
    }
    stmt.free();
    return result;
  }

  saveMepProfile(profile: MepDetailedProfile): void {
    if (!this.db) return;
    const stmt = this.db.prepare(`
      INSERT INTO mep_profiles (id, cached_at, payload_json)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET cached_at = excluded.cached_at, payload_json = excluded.payload_json
    `);
    stmt.run([profile.id, Date.now(), JSON.stringify(profile)]);
    stmt.free();
    this.persist();
  }

  getStats(): {
    dbPath: string;
    documentsCount: number;
    fullTextDocumentsCount: number;
    proceduresCount: number;
    cachedMepProfilesCount: number;
    fileSizeKb: number;
  } {
    if (!this.db) {
      return {
        dbPath: this.dbPath,
        documentsCount: 0,
        fullTextDocumentsCount: 0,
        proceduresCount: 0,
        cachedMepProfilesCount: 0,
        fileSizeKb: 0,
      };
    }
    const countOf = (sql: string) => {
      const r = this.db!.exec(sql);
      return Number(r?.[0]?.values?.[0]?.[0] ?? 0);
    };
    const fileSizeKb = fs.existsSync(this.dbPath)
      ? Math.round(fs.statSync(this.dbPath).size / 1024)
      : 0;
    return {
      dbPath: this.dbPath,
      documentsCount: countOf('SELECT COUNT(*) FROM documents'),
      fullTextDocumentsCount: countOf('SELECT COUNT(*) FROM documents WHERE has_full_text = 1'),
      proceduresCount: countOf('SELECT COUNT(*) FROM procedures'),
      cachedMepProfilesCount: countOf('SELECT COUNT(*) FROM mep_profiles'),
      fileSizeKb,
    };
  }
}
