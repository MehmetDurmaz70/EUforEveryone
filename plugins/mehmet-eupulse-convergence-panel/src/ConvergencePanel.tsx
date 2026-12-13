import React, { useMemo, useState } from 'react';
import { PanelProps } from '@grafana/data';
import { analyzeConvergence, InstitutionId, SimpleNewsRow, tokenize } from './convergenceMath';

export interface ConvergencePanelOptions {
  developerName: string;
  similarityThreshold: number;
  showMethodComparison: boolean;
}

const LABELS: Record<InstitutionId, string> = {
  commission: 'Commission',
  parliament: 'Parliament',
  council: 'Council',
  ecb: 'ECB',
};

const COLORS: Record<InstitutionId, string> = {
  commission: '#2563EB',
  parliament: '#7C3AED',
  council: '#D97706',
  ecb: '#059669',
};

function extractRows(frame: any): SimpleNewsRow[] {
  if (!frame || !Array.isArray(frame.fields)) return [];
  const col = (name: string) => {
    const f = frame.fields.find((x: any) => x.name === name);
    return f?.values ? Array.from(f.values) : [];
  };
  const insts = col('institution');
  const titles = col('title');
  const descs = col('description');
  const policies = col('policyArea');
  const countries = col('countries');
  const countryNames = col('countryNames');

  const rows: SimpleNewsRow[] = [];
  for (let i = 0; i < titles.length; i++) {
    rows.push({
      institution: (insts[i] || 'commission') as InstitutionId,
      title: String(titles[i] || ''),
      description: String(descs[i] || ''),
      policyArea: String(policies[i] || ''),
      countries: String(countries[i] || '').split(',').filter(Boolean),
      countryNames: String(countryNames[i] || '').split(',').map((s) => s.trim()).filter(Boolean),
    });
  }
  return rows;
}

function normalizeBaseline(raw: any[]): SimpleNewsRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => ({
    institution: (item.institution || 'commission') as InstitutionId,
    title: String(item.title || ''),
    description: String(item.description || ''),
    policyArea: String(item.policyArea || ''),
    countries: Array.isArray(item.countries) ? item.countries : [],
    countryNames: Array.isArray(item.countryNames) ? item.countryNames : [],
  }));
}

function demoSummaries(row: SimpleNewsRow | undefined, allRows: SimpleNewsRow[]) {
  if (!row) {
    return { title: 'Waiting for live EU bulletins...', textRank: '—', tfIdf: '—' };
  }
  const sents = (row.description.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [row.description])
    .map((s) => s.trim())
    .filter((s) => s.length > 20 && s.toLowerCase() !== row.title.toLowerCase());

  if (sents.length === 0) {
    return { title: row.title, textRank: row.description.slice(0, 170), tfIdf: row.description.slice(0, 170) };
  }
  if (sents.length === 1) {
    return { title: row.title, textRank: sents[0].slice(0, 185), tfIdf: sents[0].slice(0, 185) };
  }

  // TextRank: picks sentence with highest lexical centrality
  const sets = sents.map((s) => new Set(tokenize(s)));
  const trScores = sents.map((_, i) =>
    sets.reduce((acc, other, j) => {
      if (i === j) return acc;
      let ov = 0;
      sets[i].forEach((t) => {
        if (other.has(t)) ov++;
      });
      return acc + ov;
    }, 0)
  );
  const trBest = sents[trScores.indexOf(Math.max(...trScores))] || sents[0];

  // TF-IDF: picks sentence carrying the rarest corpus terms
  const df = new Map<string, number>();
  for (const r of allRows) {
    new Set(tokenize(`${r.title} ${r.description}`)).forEach((t) => df.set(t, (df.get(t) ?? 0) + 1));
  }
  const tfScores = sents.map((s) => {
    const toks = tokenize(s);
    return (
      toks.reduce((acc, t) => acc + Math.log((allRows.length + 1) / ((df.get(t) ?? 0) + 1)) + 1, 0) /
      Math.max(1, toks.length)
    );
  });
  const tfBest = sents[tfScores.indexOf(Math.max(...tfScores))] || sents[sents.length - 1];

  return {
    title: row.title,
    textRank: trBest.slice(0, 185),
    tfIdf: tfBest.slice(0, 185),
  };
}

export const ConvergencePanel: React.FC<PanelProps<ConvergencePanelOptions>> = ({
  options,
  data,
  width,
  height,
}) => {
  const [sampleIdx, setSampleIdx] = useState(0);

  const frame = data.series?.[0];
  const customMeta: any = frame?.meta?.custom || {};
  const sourceHealth: any[] = customMeta.sourceHealth || [];
  const procedures: any[] = customMeta.procedures || [];

  const activeRows = useMemo(() => extractRows(frame), [frame]);
  const baselineRows = useMemo(
    () => normalizeBaseline(customMeta.allNewsBaseline || []),
    [customMeta.allNewsBaseline]
  );

  // If narrow time window has fewer than 2 distinct EU institutions, automatically fall back to full recent multi-institution baseline so matrix never shows 0.00!
  const distinctActiveInsts = useMemo(
    () => new Set(activeRows.map((r) => r.institution)).size,
    [activeRows]
  );
  const usedBaselineFallback = distinctActiveInsts < 2 && baselineRows.length > 0;
  const effectiveRows = usedBaselineFallback ? baselineRows : activeRows;

  const metrics = useMemo(() => analyzeConvergence(effectiveRows), [effectiveRows]);

  // Pick rich multi-sentence articles for the live TextRank vs TF-IDF side-by-side comparison
  const richSamples = useMemo(
    () => effectiveRows.filter((r) => r.description.length > 110),
    [effectiveRows]
  );
  const sampleRow = richSamples[sampleIdx % Math.max(1, richSamples.length)] || effectiveRows[0];
  const sideBySide = useMemo(
    () => demoSummaries(sampleRow, effectiveRows),
    [sampleRow, effectiveRows]
  );

  const threshold = options.similarityThreshold ?? 0.15;
  const cellBg = (val: number, same: boolean) => {
    if (same) return '#1E293B';
    if (val >= threshold * 2) return '#065F46';
    if (val >= threshold) return '#155E75';
    return '#141A24';
  };

  const liveCount = sourceHealth.filter((s) => s.status === 'live').length;

  return (
    <div
      style={{
        width,
        height,
        overflow: 'auto',
        background: '#0E131B',
        color: '#F1F5F9',
        padding: 14,
        boxSizing: 'border-box',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        display: 'grid',
        gridTemplateColumns: width > 900 ? '1.05fr 1.15fr 0.95fr' : '1fr',
        gap: 14,
      }}
    >
      {/* Column 1: Plain-English 4x4 Institutional Alignment Matrix */}
      <div
        style={{
          background: '#141A24',
          border: '1px solid #263042',
          borderRadius: 6,
          padding: 13,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#F8FAFC' }}>
                Do the 4 EU Organs Focus on the Same Crises?
              </div>
              <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>
                Topic overlap via browser TF-IDF Cosine Similarity (0% = separate agendas · 100% = identical)
              </div>
            </div>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                fontFamily: 'monospace',
                padding: '3px 7px',
                borderRadius: 4,
                background: '#0E131B',
                border: '1px solid #334155',
                color: '#38BDF8',
                whiteSpace: 'nowrap',
              }}
            >
              Sync {metrics.overallIndex}%
            </span>
          </div>

          {usedBaselineFallback && (
            <div style={{ fontSize: 10, color: '#FBBF24', marginBottom: 6 }}>
              Narrow window has &lt;2 organs; showing recent multi-institution baseline.
            </div>
          )}

          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 4, fontSize: 11 }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', color: '#64748B', fontSize: 10 }}>Organ</th>
                {metrics.institutions.map((inst) => (
                  <th key={inst} style={{ color: COLORS[inst], fontSize: 10.5, fontWeight: 700 }}>
                    {LABELS[inst]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.institutions.map((rowInst, i) => (
                <tr key={rowInst}>
                  <td style={{ fontWeight: 700, color: COLORS[rowInst], fontSize: 10.5, paddingRight: 4 }}>
                    {LABELS[rowInst]}
                  </td>
                  {metrics.institutions.map((colInst, j) => {
                    const val = metrics.matrix[i][j];
                    return (
                      <td
                        key={colInst}
                        title={`${LABELS[rowInst]} ↔ ${LABELS[colInst]}: ${Math.round(val * 100)}% topic overlap`}
                        style={{
                          textAlign: 'center',
                          padding: '6px 4px',
                          borderRadius: 4,
                          background: cellBg(val, i === j),
                          border: '1px solid #263042',
                          fontFamily: 'monospace',
                          fontWeight: i === j ? 500 : 700,
                          color: i === j ? '#64748B' : '#F8FAFC',
                        }}
                      >
                        {i === j ? '—' : `${Math.round(val * 100)}%`}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Plain-English Live AI Verdict */}
        <div
          style={{
            background: '#0E131B',
            borderLeft: '3px solid #0891B2',
            borderRadius: 4,
            padding: '7px 9px',
            fontSize: 11,
            color: '#CBD5E1',
            lineHeight: 1.45,
          }}
        >
          <strong style={{ color: '#38BDF8' }}>AI Finding:</strong>{' '}
          <strong>
            {LABELS[metrics.strongestPair.a]} &amp; {LABELS[metrics.strongestPair.b]}
          </strong>{' '}
          overlap most ({Math.round(metrics.strongestPair.score * 100)}%), while{' '}
          <strong>{LABELS[metrics.mostIndependent.inst]}</strong> stays most independent (
          {Math.round(metrics.mostIndependent.avgScore * 100)}% avg overlap).
          {metrics.topSharedTerms.length > 0 && (
            <div style={{ marginTop: 4, fontSize: 10, color: '#94A3B8' }}>
              Shared topics: {metrics.topSharedTerms.slice(0, 5).map((t) => `#${t}`).join(' ')}
            </div>
          )}
        </div>
      </div>

      {/* Column 2: Self-Explanatory Live AI Summary Demo (TextRank vs TF-IDF) */}
      <div
        style={{
          background: '#141A24',
          border: '1px solid #263042',
          borderRadius: 6,
          padding: 13,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#F8FAFC' }}>
              How Our Browser AI Summarizes EU Reports
            </div>
            <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>
              Side-by-side comparison of 2 client-side NLP algorithms (no paid API)
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSampleIdx((i) => i + 1)}
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: 4,
              background: '#1E293B',
              border: '1px solid #334155',
              color: '#93C5FD',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            Next Report ↻
          </button>
        </div>

        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#F8FAFC', borderBottom: '1px solid #263042', paddingBottom: 5 }}>
          Sample: {sideBySide.title}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, flex: 1 }}>
          <div style={{ background: '#0E131B', border: '1px solid #263042', borderTop: '2px solid #2563EB', borderRadius: 5, padding: '7px 9px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, fontWeight: 700, color: '#60A5FA', marginBottom: 4 }}>
              <span>TEXTRANK (CENTRAL IDEA)</span>
              <span style={{ fontFamily: 'monospace' }}>{metrics.benchmark.textRankAvgMs}ms</span>
            </div>
            <div style={{ fontSize: 10.5, color: '#CBD5E1', lineHeight: 1.42 }}>{sideBySide.textRank}</div>
          </div>

          <div style={{ background: '#0E131B', border: '1px solid #263042', borderTop: '2px solid #7C3AED', borderRadius: 5, padding: '7px 9px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, fontWeight: 700, color: '#C084FC', marginBottom: 4 }}>
              <span>TF-IDF (KEY FACTS)</span>
              <span style={{ fontFamily: 'monospace' }}>{metrics.benchmark.tfIdfAvgMs}ms</span>
            </div>
            <div style={{ fontSize: 10.5, color: '#CBD5E1', lineHeight: 1.42 }}>{sideBySide.tfIdf}</div>
          </div>
        </div>

        <div style={{ fontSize: 10, color: '#94A3B8', display: 'flex', justifyContent: 'space-between' }}>
          <span>Benchmarked on {metrics.benchmark.sampleCount} live bulletins in your browser</span>
          <span>
            Compression: TR {metrics.benchmark.textRankCompression}% · TF-IDF {metrics.benchmark.tfIdfCompression}%
          </span>
        </div>
      </div>

      {/* Column 3: Active EU Laws Roadmap Progress Snapshot + Official Data Health */}
      <div
        style={{
          background: '#141A24',
          border: '1px solid #263042',
          borderRadius: 6,
          padding: 13,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#F8FAFC' }}>
              Active EU Laws Roadmap
            </div>
            <span
              style={{
                fontSize: 10,
                fontFamily: 'monospace',
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: 4,
                background: 'rgba(5,150,105,0.2)',
                color: '#34D399',
              }}
            >
              {liveCount}/{sourceHealth.length || 9} FEEDS LIVE
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {procedures.slice(0, 5).map((p: any) => {
              const pct = p.progressPercent ?? (p.currentStage === 'adopted' ? 100 : 50);
              return (
                <div key={p.id} style={{ background: '#0E131B', border: '1px solid #263042', borderRadius: 5, padding: '6px 8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#F1F5F9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.shortTitle}
                    </span>
                    <span style={{ fontSize: 10, fontFamily: 'monospace', fontWeight: 800, color: pct === 100 ? '#34D399' : '#FBBF24' }}>
                      {pct}%
                    </span>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: '#1E293B', overflow: 'hidden', marginTop: 4 }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? '#10B981' : '#2563EB' }} />
                  </div>
                  <div style={{ fontSize: 9.5, color: '#94A3B8', marginTop: 3, display: 'flex', justifyContent: 'space-between' }}>
                    <span>{p.reference}</span>
                    <span>{String(p.currentStage || '').replace(/_/g, ' ')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            paddingTop: 6,
            borderTop: '1px solid #263042',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 10.5,
            color: '#94A3B8',
          }}
        >
          <span>Open left Laws Roadmap on map for full votes</span>
          <strong style={{ color: '#93C5FD' }}>★ {options.developerName || 'Developed by Mehmet Durmaz'}</strong>
        </div>
      </div>
    </div>
  );
};
