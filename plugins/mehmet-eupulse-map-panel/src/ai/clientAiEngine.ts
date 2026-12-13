import { EuNewsItem, InstitutionId } from '../types';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'will', 'been', 'were',
  'they', 'their', 'about', 'into', 'over', 'more', 'also', 'which', 'under', 'after',
  'between', 'while', 'where', 'when', 'such', 'other', 'than', 'only', 'some', 'most',
  'each', 'both', 'through', 'during', 'before', 'should', 'could', 'would', 'against',
  'european', 'union', 'press', 'release', 'today', 'statement', 'commission', 'parliament',
  'council', 'member', 'states', 'state', 'adopted', 'new', 'across', 'including', 'support',
  'policy', 'policies', 'official', 'bulletin', 'published', 'regarding', 'brussels', 'strasbourg',
  'frankfurt', 'belgium', 'report', 'reports', 'meeting', 'read', 'complete', 'source', 'link',
  'open', 'text', 'context', 'president', 'ministers', 'agreed', 'held', 'first', 'second',
  'years', 'year', 'month', 'months', 'march', 'april', 'december', 'january', 'february',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !/^\d+$/.test(w) && !STOP_WORDS.has(w));
}

export function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const parts = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleaned];
  return parts.map((s) => s.trim()).filter((s) => s.length > 22);
}

export interface SummaryResult {
  method: 'textrank' | 'tfidf';
  summary: string;
  keywords: string[];
  latencyMs: number;
  compressionRatio: number;
}

function dedupeKeywords(words: string[], limit = 4): string[] {
  const out: string[] = [];
  for (const w of words) {
    const stem = w.slice(0, 5);
    if (!out.some((existing) => existing.startsWith(stem) || w.startsWith(existing.slice(0, 5)))) {
      out.push(w);
    }
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Graph-based TextRank Extractive Summarizer (100% Client-Side)
 */
export function summarizeTextRank(text: string, maxSentences = 2, excludeTitle?: string): SummaryResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const titleNorm = (excludeTitle || '').toLowerCase().trim();
  const rawSentences = splitSentences(text);
  // Avoid repeating the headline verbatim inside the summary
  const sentences = rawSentences.filter((s) => {
    const sn = s.toLowerCase().replace(/[.!?]+$/, '').trim();
    return !titleNorm || (sn !== titleNorm && !titleNorm.includes(sn));
  });
  const working = sentences.length > 0 ? sentences : rawSentences;

  const freq = new Map<string, number>();
  for (const w of tokenize(text)) freq.set(w, (freq.get(w) ?? 0) + 1);
  const topWords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w);
  const keywords = dedupeKeywords(topWords, 4);

  if (working.length <= maxSentences) {
    const summary = working.join(' ') || text.slice(0, 220);
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      method: 'textrank',
      summary,
      keywords,
      latencyMs: Math.max(0.05, Number((t1 - t0).toFixed(2))),
      compressionRatio: Number((summary.length / Math.max(1, text.length)).toFixed(2)),
    };
  }

  const tokenSets = working.map((s) => new Set(tokenize(s)));
  const n = working.length;
  const weights: number[][] = Array.from({ length: n }, () => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let overlap = 0;
      tokenSets[i].forEach((tok) => {
        if (tokenSets[j].has(tok)) overlap++;
      });
      const denom = Math.log(tokenSets[i].size + 1) + Math.log(tokenSets[j].size + 1);
      const sim = denom > 0 ? overlap / denom : 0;
      weights[i][j] = sim;
      weights[j][i] = sim;
    }
  }

  const damping = 0.85;
  let scores = Array(n).fill(1 / n);
  for (let iter = 0; iter < 12; iter++) {
    const next = Array(n).fill((1 - damping) / n);
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        if (i === j || weights[j][i] === 0) continue;
        const outSum = weights[j].reduce((a, b) => a + b, 0);
        if (outSum > 0) sum += (weights[j][i] / outSum) * scores[j];
      }
      next[i] += damping * sum;
    }
    scores = next;
  }

  const rankedIndices = scores
    .map((score, idx) => ({ idx, score: score + (idx === 0 ? 0.08 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .map((x) => x.idx)
    .sort((a, b) => a - b);

  const summary = rankedIndices.map((i) => working[i]).join(' ');
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    method: 'textrank',
    summary,
    keywords,
    latencyMs: Math.max(0.05, Number((t1 - t0).toFixed(2))),
    compressionRatio: Number((summary.length / Math.max(1, text.length)).toFixed(2)),
  };
}

/**
 * Corpus-Aware TF-IDF Extractive Summarizer (100% Client-Side)
 */
export function summarizeTfIdf(
  text: string,
  corpusTexts: string[],
  maxSentences = 2,
  excludeTitle?: string
): SummaryResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const titleNorm = (excludeTitle || '').toLowerCase().trim();
  const rawSentences = splitSentences(text);
  const sentences = rawSentences.filter((s) => {
    const sn = s.toLowerCase().replace(/[.!?]+$/, '').trim();
    return !titleNorm || (sn !== titleNorm && !titleNorm.includes(sn));
  });
  const working = sentences.length > 0 ? sentences : rawSentences;

  const docCount = Math.max(1, corpusTexts.length);
  const df = new Map<string, number>();
  for (const doc of corpusTexts) {
    new Set(tokenize(doc)).forEach((tok) => df.set(tok, (df.get(tok) ?? 0) + 1));
  }

  const docTokens = tokenize(text);
  const tf = new Map<string, number>();
  for (const tok of docTokens) tf.set(tok, (tf.get(tok) ?? 0) + 1);

  const tfidfMap = new Map<string, number>();
  tf.forEach((count, tok) => {
    const idf = Math.log((docCount + 1) / ((df.get(tok) ?? 0) + 1)) + 1;
    tfidfMap.set(tok, (count / Math.max(1, docTokens.length)) * idf);
  });

  const rankedTerms = Array.from(tfidfMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w);
  const keywords = dedupeKeywords(rankedTerms, 4);

  if (working.length <= maxSentences) {
    const summary = working.join(' ') || text.slice(0, 220);
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      method: 'tfidf',
      summary,
      keywords,
      latencyMs: Math.max(0.05, Number((t1 - t0).toFixed(2))),
      compressionRatio: Number((summary.length / Math.max(1, text.length)).toFixed(2)),
    };
  }

  const scored = working.map((s, idx) => {
    const sTokens = tokenize(s);
    const sum = sTokens.reduce((acc, tok) => acc + (tfidfMap.get(tok) ?? 0), 0);
    const mean = sum / Math.max(1, sTokens.length);
    return { idx, score: mean + (idx === 0 ? 0.02 : 0) };
  });

  const chosen = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .map((x) => x.idx)
    .sort((a, b) => a - b);

  const summary = chosen.map((i) => working[i]).join(' ');
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    method: 'tfidf',
    summary,
    keywords,
    latencyMs: Math.max(0.05, Number((t1 - t0).toFixed(2))),
    compressionRatio: Number((summary.length / Math.max(1, text.length)).toFixed(2)),
  };
}

export interface ConvergenceResult {
  institutions: InstitutionId[];
  matrix: number[][];
  overallIndex: number;
  regime: 'High Convergence' | 'Moderate Alignment' | 'Institutional Silos';
  topSharedTerms: string[];
  overlapCountries: Array<{ iso3: string; institutions: InstitutionId[]; count: number }>;
}

export function computeInstitutionalConvergence(news: EuNewsItem[]): ConvergenceResult {
  const institutions: InstitutionId[] = ['commission', 'parliament', 'council', 'ecb'];
  const docs = institutions.map((inst) => {
    const items = news.filter((n) => n.institution === inst);
    return items.map((n) => `${n.title} ${n.description} ${n.policyArea} ${n.countryNames.join(' ')}`).join(' ');
  });

  const tokenLists = docs.map(tokenize);
  const df = new Map<string, number>();

  for (const list of tokenLists) {
    new Set(list).forEach((tok) => {
      df.set(tok, (df.get(tok) ?? 0) + 1);
    });
  }

  const vectors: Array<Map<string, number>> = tokenLists.map((list) => {
    const vec = new Map<string, number>();
    const tf = new Map<string, number>();
    for (const tok of list) tf.set(tok, (tf.get(tok) ?? 0) + 1);
    tf.forEach((count, tok) => {
      const idf = Math.log((institutions.length + 1) / ((df.get(tok) ?? 0) + 1)) + 1;
      vec.set(tok, (count / Math.max(1, list.length)) * idf);
    });
    return vec;
  });

  const cosine = (a: Map<string, number>, b: Map<string, number>): number => {
    let dot = 0;
    let magA = 0;
    let magB = 0;
    a.forEach((v, k) => {
      magA += v * v;
      const bv = b.get(k);
      if (bv) dot += v * bv;
    });
    b.forEach((v) => {
      magB += v * v;
    });
    const denom = Math.sqrt(magA) * Math.sqrt(magB);
    return denom > 0 ? Number((dot / denom).toFixed(3)) : 0;
  };

  const matrix: number[][] = institutions.map((_, i) =>
    institutions.map((__, j) => (i === j ? 1 : cosine(vectors[i], vectors[j])))
  );

  let offSum = 0;
  let offCount = 0;
  for (let i = 0; i < institutions.length; i++) {
    for (let j = i + 1; j < institutions.length; j++) {
      offSum += matrix[i][j];
      offCount++;
    }
  }
  const meanSim = offCount > 0 ? offSum / offCount : 0;
  const overallIndex = Math.min(100, Math.round(meanSim * 100));
  const regime =
    overallIndex >= 32
      ? 'High Convergence'
      : overallIndex >= 16
      ? 'Moderate Alignment'
      : 'Institutional Silos';

  const sharedCandidates = Array.from(df.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([tok]) => tok);
  const topSharedTerms = dedupeKeywords(sharedCandidates, 8);

  const countryInstMap = new Map<string, Set<InstitutionId>>();
  for (const item of news) {
    for (const iso3 of item.countries) {
      if (!countryInstMap.has(iso3)) countryInstMap.set(iso3, new Set());
      countryInstMap.get(iso3)!.add(item.institution);
    }
  }

  const overlapCountries = Array.from(countryInstMap.entries())
    .map(([iso3, set]) => ({ iso3, institutions: Array.from(set), count: set.size }))
    .filter((x) => x.count >= 2)
    .sort((a, b) => b.count - a.count);

  return {
    institutions,
    matrix,
    overallIndex,
    regime,
    topSharedTerms,
    overlapCountries,
  };
}
