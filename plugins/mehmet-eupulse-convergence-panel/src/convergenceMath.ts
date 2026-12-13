export type InstitutionId = 'commission' | 'parliament' | 'council' | 'ecb';

export interface SimpleNewsRow {
  institution: InstitutionId;
  title: string;
  description: string;
  policyArea: string;
  countries: string[];
  countryNames: string[];
}

const STOP = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'will', 'been', 'were',
  'they', 'their', 'about', 'into', 'over', 'more', 'also', 'which', 'under', 'after',
  'european', 'union', 'press', 'release', 'commission', 'parliament', 'council', 'member', 'states',
  'across', 'support', 'policy', 'policies', 'belgium', 'brussels', 'strasbourg', 'frankfurt',
  'official', 'bulletin', 'published', 'regarding', 'today', 'statement', 'report', 'reports',
  'meeting', 'read', 'complete', 'source', 'link', 'open', 'text', 'context', 'president', 'ministers',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !/^\d+$/.test(w) && !STOP.has(w));
}

function dedupeKeywords(words: string[], limit = 10): string[] {
  const out: string[] = [];
  for (const w of words) {
    const stem = w.slice(0, 5);
    if (!out.some((e) => e.startsWith(stem) || w.startsWith(e.slice(0, 5)))) {
      out.push(w);
    }
    if (out.length >= limit) break;
  }
  return out;
}

export interface ConvergenceMetrics {
  institutions: InstitutionId[];
  matrix: number[][];
  overallIndex: number;
  regime: 'High Convergence' | 'Moderate Alignment' | 'Institutional Silos';
  strongestPair: { a: InstitutionId; b: InstitutionId; score: number };
  mostIndependent: { inst: InstitutionId; avgScore: number };
  topSharedTerms: string[];
  hotspotCountries: Array<{ iso3: string; institutions: InstitutionId[] }>;
  benchmark: {
    sampleCount: number;
    textRankAvgMs: number;
    tfIdfAvgMs: number;
    textRankCompression: number;
    tfIdfCompression: number;
  };
}

function quickTextRankLatencyAndRatio(text: string): { ms: number; ratio: number } {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const sents = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text];
  const sets = sents.map((s) => new Set(tokenize(s)));
  const n = sets.length;
  const scores = Array(n).fill(1 / Math.max(1, n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let ov = 0;
      sets[i].forEach((t) => {
        if (sets[j].has(t)) ov++;
      });
      if (ov > 0) {
        scores[i] += ov * 0.1;
        scores[j] += ov * 0.1;
      }
    }
  }
  const bestIdx = scores.indexOf(Math.max(...scores));
  const summary = sents[bestIdx] || text;
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    ms: Math.max(0.02, t1 - t0),
    ratio: summary.length / Math.max(1, text.length),
  };
}

function quickTfIdfLatencyAndRatio(text: string, df: Map<string, number>, nDocs: number): { ms: number; ratio: number } {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const sents = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text];
  let best = sents[0] || text;
  let bestScore = -1;
  for (const s of sents) {
    const toks = tokenize(s);
    const sc =
      toks.reduce((acc, tok) => acc + Math.log((nDocs + 1) / ((df.get(tok) ?? 0) + 1)) + 1, 0) /
      Math.max(1, toks.length);
    if (sc > bestScore) {
      bestScore = sc;
      best = s;
    }
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    ms: Math.max(0.02, t1 - t0),
    ratio: best.length / Math.max(1, text.length),
  };
}

export function analyzeConvergence(news: SimpleNewsRow[]): ConvergenceMetrics {
  const institutions: InstitutionId[] = ['commission', 'parliament', 'council', 'ecb'];
  const docs = institutions.map((inst) =>
    news
      .filter((n) => n.institution === inst)
      .map((n) => `${n.title} ${n.description} ${n.policyArea} ${n.countryNames.join(' ')}`)
      .join(' ')
  );

  const tokenLists = docs.map(tokenize);
  const df = new Map<string, number>();
  for (const list of tokenLists) {
    new Set(list).forEach((t) => df.set(t, (df.get(t) ?? 0) + 1));
  }

  const vecs = tokenLists.map((list) => {
    const tf = new Map<string, number>();
    for (const t of list) tf.set(t, (tf.get(t) ?? 0) + 1);
    const vec = new Map<string, number>();
    tf.forEach((c, t) => {
      const idf = Math.log((institutions.length + 1) / ((df.get(t) ?? 0) + 1)) + 1;
      vec.set(t, (c / Math.max(1, list.length)) * idf);
    });
    return vec;
  });

  const cosine = (a: Map<string, number>, b: Map<string, number>) => {
    let dot = 0;
    let ma = 0;
    let mb = 0;
    a.forEach((v, k) => {
      ma += v * v;
      const bv = b.get(k);
      if (bv) dot += v * bv;
    });
    b.forEach((v) => {
      mb += v * v;
    });
    const d = Math.sqrt(ma) * Math.sqrt(mb);
    return d > 0 ? Number((dot / d).toFixed(3)) : 0;
  };

  const matrix = institutions.map((_, i) =>
    institutions.map((__, j) => (i === j ? 1 : cosine(vecs[i], vecs[j])))
  );

  let strongestPair = { a: 'commission' as InstitutionId, b: 'parliament' as InstitutionId, score: -1 };
  let sum = 0;
  let cnt = 0;
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      sum += matrix[i][j];
      cnt++;
      if (matrix[i][j] > strongestPair.score) {
        strongestPair = { a: institutions[i], b: institutions[j], score: matrix[i][j] };
      }
    }
  }

  let mostIndependent = { inst: 'ecb' as InstitutionId, avgScore: 2 };
  for (let i = 0; i < 4; i++) {
    const avg = (matrix[i].reduce((a, b) => a + b, 0) - 1) / 3;
    if (avg < mostIndependent.avgScore) {
      mostIndependent = { inst: institutions[i], avgScore: Number(avg.toFixed(3)) };
    }
  }

  const overallIndex = Math.min(100, Math.round((sum / Math.max(1, cnt)) * 100));
  const regime =
    overallIndex >= 32
      ? 'High Convergence'
      : overallIndex >= 16
      ? 'Moderate Alignment'
      : 'Institutional Silos';

  const sharedCandidates = Array.from(df.entries())
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t);
  const topSharedTerms = dedupeKeywords(sharedCandidates, 8);

  const countryMap = new Map<string, Set<InstitutionId>>();
  for (const row of news) {
    for (const c of row.countries) {
      if (!countryMap.has(c)) countryMap.set(c, new Set());
      countryMap.get(c)!.add(row.institution);
    }
  }
  const hotspotCountries = Array.from(countryMap.entries())
    .map(([iso3, s]) => ({ iso3, institutions: Array.from(s) }))
    .filter((x) => x.institutions.length >= 2)
    .sort((a, b) => b.institutions.length - a.institutions.length)
    .slice(0, 8);

  const samples = news.slice(0, 12);
  const sampleDf = new Map<string, number>();
  for (const s of samples) {
    new Set(tokenize(`${s.title}. ${s.description}`)).forEach((t) =>
      sampleDf.set(t, (sampleDf.get(t) ?? 0) + 1)
    );
  }
  let trMs = 0;
  let tfMs = 0;
  let trRatio = 0;
  let tfRatio = 0;
  for (const s of samples) {
    const txt = `${s.title}. ${s.description}`;
    const r1 = quickTextRankLatencyAndRatio(txt);
    const r2 = quickTfIdfLatencyAndRatio(txt, sampleDf, samples.length);
    trMs += r1.ms;
    tfMs += r2.ms;
    trRatio += r1.ratio;
    tfRatio += r2.ratio;
  }
  const denom = Math.max(1, samples.length);

  return {
    institutions,
    matrix,
    overallIndex,
    regime,
    strongestPair,
    mostIndependent,
    topSharedTerms,
    hotspotCountries,
    benchmark: {
      sampleCount: samples.length,
      textRankAvgMs: Number((trMs / denom).toFixed(2)),
      tfIdfAvgMs: Number((tfMs / denom).toFixed(2)),
      textRankCompression: Math.round((trRatio / denom) * 100),
      tfIdfCompression: Math.round((tfRatio / denom) * 100),
    },
  };
}
