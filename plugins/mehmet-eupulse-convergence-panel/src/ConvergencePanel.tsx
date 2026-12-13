import React, { useMemo } from 'react';
import { PanelProps } from '@grafana/data';
import { analyzeConvergence, InstitutionId, SimpleNewsRow } from './convergenceMath';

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
  commission: '#3B82F6',
  parliament: '#A855F7',
  council: '#F59E0B',
  ecb: '#10B981',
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

export const ConvergencePanel: React.FC<PanelProps<ConvergencePanelOptions>> = ({
  options,
  data,
  width,
  height,
}) => {
  const frame = data.series?.[0];
  const customMeta: any = frame?.meta?.custom || {};
  const sourceHealth: any[] = customMeta.sourceHealth || [];
  const procedures: any[] = customMeta.procedures || [];
  const rows = useMemo(() => extractRows(frame), [frame]);
  const metrics = useMemo(() => analyzeConvergence(rows), [rows]);

  const threshold = options.similarityThreshold ?? 0.15;

  const cellBg = (val: number, same: boolean) => {
    if (same) return 'rgba(59, 130, 246, 0.28)';
    if (val >= threshold * 2) return 'rgba(16, 185, 129, 0.45)';
    if (val >= threshold) return 'rgba(6, 182, 212, 0.3)';
    return 'rgba(30, 41, 59, 0.55)';
  };

  const liveCount = sourceHealth.filter((s) => s.status === 'live').length;

  return (
    <div
      style={{
        width,
        height,
        overflow: 'auto',
        background: 'linear-gradient(135deg, #090E19 0%, #0F172A 100%)',
        color: '#F8FAFC',
        padding: 14,
        boxSizing: 'border-box',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        display: 'grid',
        gridTemplateColumns: width > 820 ? '1.15fr 1fr 1fr' : '1fr',
        gap: 14,
      }}
    >
      {/* Column 1: 4x4 Semantic Convergence Heatmap */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: 10,
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'Georgia, serif' }}>
                4×4 EU Institutional Convergence Matrix
              </div>
              <div style={{ fontSize: 10, color: '#94A3B8' }}>
                Client-side TF-IDF + Cosine Similarity across live bulletins
              </div>
            </div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                padding: '3px 8px',
                borderRadius: 6,
                background: 'rgba(6, 182, 212, 0.2)',
                border: '1px solid rgba(6, 182, 212, 0.5)',
                color: '#22D3EE',
                fontFamily: 'monospace',
              }}
            >
              {metrics.overallIndex}% • {metrics.regime}
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 4, fontSize: 11 }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', color: '#64748B', fontSize: 10 }}>Body</th>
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
                        title={`${LABELS[rowInst]} ↔ ${LABELS[colInst]}: ${(val * 100).toFixed(1)}% cosine similarity`}
                        style={{
                          textAlign: 'center',
                          padding: '7px 4px',
                          borderRadius: 5,
                          background: cellBg(val, i === j),
                          fontFamily: 'monospace',
                          fontWeight: i === j ? 600 : 700,
                          color: i === j ? '#94A3B8' : '#F8FAFC',
                        }}
                      >
                        {i === j ? '1.00' : val.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
          <span>
            Strongest pair:{' '}
            <strong style={{ color: '#38BDF8' }}>
              {LABELS[metrics.strongestPair.a]} ↔ {LABELS[metrics.strongestPair.b]} ({metrics.strongestPair.score.toFixed(2)})
            </strong>
          </span>
          <span>
            Most distinct: <strong style={{ color: '#34D399' }}>{LABELS[metrics.mostIndependent.inst]}</strong>
          </span>
        </div>
      </div>

      {/* Column 2: AI Research Finding + Multi-Institution Hotspots */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: 10,
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'Georgia, serif' }}>
            Client-Side AI Research Benchmark
          </div>
          <div style={{ fontSize: 10, color: '#94A3B8' }}>
            Comparing TextRank (Graph PageRank) vs TF-IDF (Corpus Salience)
          </div>
        </div>

        {options.showMethodComparison !== false && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div
              style={{
                background: 'rgba(59, 130, 246, 0.12)',
                border: '1px solid rgba(59, 130, 246, 0.35)',
                borderRadius: 8,
                padding: '8px 10px',
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, color: '#60A5FA' }}>TEXTRANK (GRAPH)</div>
              <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'monospace', marginTop: 2 }}>
                {metrics.benchmark.textRankAvgMs} ms
              </div>
              <div style={{ fontSize: 10, color: '#94A3B8' }}>
                Avg compression: {metrics.benchmark.textRankCompression}%
              </div>
            </div>

            <div
              style={{
                background: 'rgba(168, 85, 247, 0.12)',
                border: '1px solid rgba(168, 85, 247, 0.35)',
                borderRadius: 8,
                padding: '8px 10px',
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, color: '#C084FC' }}>TF-IDF (CORPUS)</div>
              <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'monospace', marginTop: 2 }}>
                {metrics.benchmark.tfIdfAvgMs} ms
              </div>
              <div style={{ fontSize: 10, color: '#94A3B8' }}>
                Avg compression: {metrics.benchmark.tfIdfCompression}%
              </div>
            </div>
          </div>
        )}

        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', marginBottom: 4 }}>
            SHARED CROSS-INSTITUTION CONCEPTS
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {metrics.topSharedTerms.map((term) => (
              <span
                key={term}
                style={{
                  fontSize: 10,
                  fontFamily: 'monospace',
                  padding: '2px 7px',
                  borderRadius: 5,
                  background: 'rgba(30, 41, 59, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  color: '#CBD5E1',
                }}
              >
                #{term}
              </span>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', marginBottom: 4 }}>
            MULTI-INSTITUTION COUNTRY HOTSPOTS
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {metrics.hotspotCountries.map((hc) => (
              <span
                key={hc.iso3}
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: 5,
                  background: 'rgba(245, 158, 11, 0.16)',
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  color: '#FCD34D',
                  fontFamily: 'monospace',
                }}
              >
                {hc.iso3} ({hc.institutions.length})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Column 3: Official EU Source Health & OLP Pipeline Summary */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: 10,
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'Georgia, serif' }}>
              Official EU Open Data Telemetry
            </div>
            <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#34D399' }}>
              {liveCount}/{sourceHealth.length || 7} LIVE
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 145, overflowY: 'auto' }}>
            {sourceHealth.map((s: any, idx: number) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 10.5,
                  padding: '4px 7px',
                  borderRadius: 5,
                  background: 'rgba(30, 41, 59, 0.55)',
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>
                  {s.source}
                </span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    fontFamily: 'monospace',
                    color: s.status === 'live' ? '#34D399' : '#FBBF24',
                    flexShrink: 0,
                  }}
                >
                  {s.status === 'live' ? `LIVE (${s.itemCount})` : 'CACHE'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            marginTop: 8,
            paddingTop: 8,
            borderTop: '1px solid rgba(148, 163, 184, 0.16)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 10.5,
            color: '#94A3B8',
          }}
        >
          <span>Tracked OLP Laws: <strong style={{ color: '#F8FAFC' }}>{procedures.length}</strong></span>
          <span style={{ color: '#60A5FA', fontWeight: 700 }}>
            ★ {options.developerName || 'Developed by Mehmet Durmaz'}
          </span>
        </div>
      </div>
    </div>
  );
};
