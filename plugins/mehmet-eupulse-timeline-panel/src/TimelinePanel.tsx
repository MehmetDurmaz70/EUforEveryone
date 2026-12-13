import React, { useMemo, useState } from 'react';
import { PanelProps } from '@grafana/data';
import {
  formatClockBadge,
  groupChronologicallyByDay,
  quickClientSummary,
  WireItem,
} from './timelineUtils';

export interface TimelinePanelOptions {
  developerName: string;
  showAiSummaries: boolean;
}

const INST_COLOR: Record<string, string> = {
  commission: '#2563EB',
  parliament: '#7C3AED',
  council: '#D97706',
  ecb: '#059669',
};

const INST_LABEL: Record<string, string> = {
  commission: 'Commission',
  parliament: 'Parliament',
  council: 'Council',
  ecb: 'ECB',
};

const CATEGORIES = [
  'All',
  'Economy & Trade',
  'Foreign Policy & Security',
  'Global Aid & Development',
  'Climate & Energy',
  'Digital & AI',
  'Enlargement & Neighborhood',
  'Rule of Law & Democracy',
  'Monetary Policy',
];

const REGIONS = [
  'All Regions',
  'EU-27',
  'Europe & Neighborhood',
  'Africa',
  'MENA',
  'Asia-Pacific',
  'Americas',
  'EU-Wide',
];

const YEAR_OPTIONS = ['Grafana Range', 'All (2021–2026)', '2026', '2025', '2024', '2023', '2022', '2021'];

function normalizeSearch(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/turkey/g, 'turkiye');
}

function parseWireItems(frame: any): WireItem[] {
  if (!frame || !Array.isArray(frame.fields)) return [];
  const col = (name: string) => {
    const f = frame.fields.find((x: any) => x.name === name);
    return f?.values ? Array.from(f.values) : [];
  };
  const times = col('time');
  const ids = col('id');
  const insts = col('institution');
  const instNames = col('institutionName');
  const titles = col('title');
  const descs = col('description');
  const urls = col('url');
  const countries = col('countries');
  const countryNames = col('countryNames');
  const regions = col('region');
  const policies = col('policyArea');
  const procRefs = col('procedureRef');

  const items: WireItem[] = [];
  for (let i = 0; i < titles.length; i++) {
    items.push({
      id: String(ids[i] || `w-${i}`),
      institution: String(insts[i] || 'commission'),
      institutionName: String(instNames[i] || ''),
      title: String(titles[i] || ''),
      description: String(descs[i] || ''),
      url: String(urls[i] || ''),
      publishedAt: Number(times[i] || Date.now()),
      countries: String(countries[i] || '').split(',').filter(Boolean),
      countryNames: String(countryNames[i] || '').split(',').map((s) => s.trim()).filter(Boolean),
      region: String(regions[i] || 'EU-Wide'),
      policyArea: String(policies[i] || 'Economy & Trade'),
      procedureRef: procRefs[i] ? String(procRefs[i]) : undefined,
    });
  }
  return items;
}

function parseArchiveBaseline(raw: any[]): WireItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => ({
    id: String(item.id || `b-${idx}`),
    institution: String(item.institution || 'commission'),
    institutionName: String(item.institutionName || ''),
    title: String(item.title || ''),
    description: String(item.description || ''),
    url: String(item.url || ''),
    publishedAt: new Date(item.publishedAt || Date.now()).getTime(),
    countries: Array.isArray(item.countries) ? item.countries : [],
    countryNames: Array.isArray(item.countryNames) ? item.countryNames : [],
    region: String(item.region || 'EU-Wide'),
    policyArea: String(item.policyArea || 'Economy & Trade'),
    procedureRef: item.procedureRef ? String(item.procedureRef) : undefined,
  }));
}

export const TimelinePanel: React.FC<PanelProps<TimelinePanelOptions>> = ({
  options,
  data,
  width,
  height,
}) => {
  const [category, setCategory] = useState<string>('All');
  const [region, setRegion] = useState<string>('All Regions');
  const [yearScope, setYearScope] = useState<string>('All (2021–2026)');
  const [search, setSearch] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const frame = data.series?.[0];
  const customMeta: any = frame?.meta?.custom || {};
  const rangeItems = useMemo(() => parseWireItems(frame), [frame]);
  const fullArchiveItems = useMemo(
    () => parseArchiveBaseline(customMeta.allNewsBaseline || []),
    [customMeta.allNewsBaseline]
  );

  // Pick dataset based on Year Scope (so users can travel effortlessly back to 2025, 2024, 2023, 2022, 2021!)
  const scopedItems = useMemo(() => {
    if (yearScope === 'Grafana Range') return rangeItems;
    const pool = fullArchiveItems.length >= rangeItems.length ? fullArchiveItems : rangeItems;
    if (yearScope === 'All (2021–2026)') return pool;
    const targetYear = Number(yearScope);
    return pool.filter((item) => new Date(item.publishedAt).getFullYear() === targetYear);
  }, [yearScope, rangeItems, fullArchiveItems]);

  // Compute live counts per category so every button clearly shows its active count!
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    counts.set('All', scopedItems.length);
    for (const item of scopedItems) {
      counts.set(item.policyArea, (counts.get(item.policyArea) ?? 0) + 1);
    }
    return counts;
  }, [scopedItems]);

  const filtered = useMemo(() => {
    const qNorm = normalizeSearch(search.trim());
    return scopedItems.filter((item) => {
      if (category !== 'All' && item.policyArea !== category) return false;
      if (region !== 'All Regions' && item.region !== region) return false;
      if (qNorm) {
        const hay = normalizeSearch(
          `${item.title} ${item.description} ${item.countryNames.join(' ')} ${item.countries.join(' ')} ${item.region} ${item.policyArea}`
        );
        return hay.includes(qNorm);
      }
      return true;
    });
  }, [scopedItems, category, region, search]);

  const buckets = useMemo(() => groupChronologicallyByDay(filtered), [filtered]);

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        background: '#0E131B',
        color: '#F1F5F9',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Top Bar: Year Travel + Region + Accent-Insensitive Search */}
      <div
        style={{
          background: '#11161F',
          borderBottom: '1px solid #263042',
          padding: '8px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {/* Row 1: EU Flag + Live Badge + Multi-Year Archive Switcher + Region & Search */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {/* Mini 12-star EU Flag */}
            <svg width="21" height="14" viewBox="0 0 90 60" style={{ borderRadius: 2, flexShrink: 0 }}>
              <rect width="90" height="60" fill="#003399" />
              {Array.from({ length: 12 }, (_, i) => {
                const a = (-Math.PI / 2) + (i * 2 * Math.PI) / 12;
                return <circle key={i} cx={45 + 18 * Math.cos(a)} cy={30 + 18 * Math.sin(a)} r={2.6} fill="#FFCC00" />;
              })}
            </svg>
            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                padding: '3px 7px',
                borderRadius: 4,
                background: '#DC2626',
                color: '#FFFFFF',
                letterSpacing: '0.05em',
              }}
            >
              LIVE CHRONOLOGY
            </span>

            {/* Multi-Year Quick Travel Buttons (2026 down to 2021!) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap', marginLeft: 4 }}>
              {YEAR_OPTIONS.map((yr) => {
                const active = yearScope === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setYearScope(yr)}
                    style={{
                      padding: '3px 8px',
                      fontSize: 10.5,
                      fontWeight: 700,
                      borderRadius: 4,
                      cursor: 'pointer',
                      border: active ? '1px solid #3B82F6' : '1px solid #2A3444',
                      background: active ? '#1D4ED8' : '#141A24',
                      color: active ? '#FFFFFF' : '#CBD5E1',
                    }}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="Filter by region"
              style={{
                minWidth: 155,
                fontSize: 11.5,
                padding: '5px 8px',
                borderRadius: 5,
                background: '#141A24',
                border: '1px solid #334155',
                color: '#F8FAFC',
                cursor: 'pointer',
              }}
            >
              {REGIONS.map((r) => (
                <option key={r} value={r} style={{ background: '#141A24', color: '#F8FAFC' }}>
                  Region: {r}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Türkiye, Africa, AI, ECB..."
              style={{
                width: 210,
                fontSize: 11.5,
                padding: '5px 9px',
                borderRadius: 5,
                background: '#141A24',
                border: '1px solid #334155',
                color: '#F8FAFC',
              }}
            />
          </div>
        </div>

        {/* Row 2: Clearly Visible Interactive Category Filter Pills with Counts */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          {CATEGORIES.map((cat) => {
            const count = categoryCounts.get(cat) ?? 0;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={{
                  padding: '4px 9px',
                  fontSize: 11,
                  fontWeight: active ? 700 : 600,
                  borderRadius: 5,
                  border: active ? '1px solid #3B82F6' : '1px solid #2A3444',
                  background: active ? '#2563EB' : '#141A24',
                  color: active ? '#FFFFFF' : count > 0 ? '#E2E8F0' : '#64748B',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span>{cat}</span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontFamily: 'monospace',
                    padding: '0 4px',
                    borderRadius: 3,
                    background: active ? 'rgba(255,255,255,0.2)' : '#0E131B',
                    color: active ? '#FFFFFF' : '#94A3B8',
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Hour-by-Hour / Day-by-Day Chronological Grid */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {buckets.length === 0 ? (
          <div style={{ fontSize: 12.5, color: '#94A3B8', padding: 24, textAlign: 'center' }}>
            No EU bulletins match <strong>{category}</strong> / <strong>{region}</strong>
            {search ? ` / "${search}"` : ''} in <strong>{yearScope}</strong>. Try switching to{' '}
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setRegion('All Regions');
                setYearScope('All (2021–2026)');
                setSearch('');
              }}
              style={{
                background: '#2563EB',
                border: 'none',
                borderRadius: 4,
                color: '#FFF',
                padding: '3px 8px',
                cursor: 'pointer',
                fontWeight: 700,
                marginLeft: 4,
              }}
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          buckets.map((bucket) => (
            <div key={bucket.key} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #263042',
                  paddingBottom: 5,
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#F8FAFC' }}>
                  {bucket.label}
                </span>
                <span style={{ fontSize: 10.5, fontFamily: 'monospace', color: '#94A3B8' }}>
                  {bucket.items.length} report{bucket.items.length > 1 ? 's' : ''}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
                  gap: 11,
                }}
              >
                {bucket.items.map((item) => {
                  const color = INST_COLOR[item.institution] || '#2563EB';
                  const isOpen = expandedId === item.id;
                  return (
                    <div
                      key={item.id}
                      style={{
                        background: '#141A24',
                        border: '1px solid #263042',
                        borderTop: `3px solid ${color}`,
                        borderRadius: 6,
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: '#0E131B',
                              border: '1px solid #334155',
                              color: '#F8FAFC',
                            }}
                          >
                            ⏱ {formatClockBadge(item.publishedAt)}
                          </span>
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: 3,
                              background: `${color}24`,
                              color,
                            }}
                          >
                            {INST_LABEL[item.institution] || item.institution}
                          </span>
                        </div>

                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: '#F8FAFC',
                            textDecoration: 'none',
                            lineHeight: 1.38,
                          }}
                        >
                          {item.title}
                        </a>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          <span
                            style={{
                              fontSize: 9.5,
                              padding: '1px 6px',
                              borderRadius: 3,
                              background: '#1E293B',
                              color: '#93C5FD',
                              fontWeight: 600,
                            }}
                          >
                            {item.region}
                          </span>
                          {item.countryNames.slice(0, 3).map((cn) => (
                            <span
                              key={cn}
                              style={{
                                fontSize: 9.5,
                                padding: '1px 6px',
                                borderRadius: 3,
                                background: '#0E131B',
                                border: '1px solid #263042',
                                color: '#FCD34D',
                              }}
                            >
                              {cn}
                            </span>
                          ))}
                          <span style={{ fontSize: 9.5, color: '#94A3B8', alignSelf: 'center' }}>
                            · {item.policyArea}
                          </span>
                        </div>

                        {options.showAiSummaries !== false && isOpen && (
                          <div
                            style={{
                              background: '#0E131B',
                              borderLeft: '2px solid #2563EB',
                              padding: '6px 8px',
                              borderRadius: 4,
                              fontSize: 11,
                              color: '#CBD5E1',
                              lineHeight: 1.45,
                            }}
                          >
                            <strong style={{ color: '#60A5FA', fontSize: 9.5, display: 'block', marginBottom: 2 }}>
                              AI BRIEF
                            </strong>
                            {quickClientSummary(item.title, item.description)}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4, borderTop: '1px solid #1E2736' }}>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : item.id)}
                          style={{
                            fontSize: 10.5,
                            fontWeight: 600,
                            background: 'none',
                            border: 'none',
                            color: '#60A5FA',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          {isOpen ? 'Hide AI Brief ▴' : 'AI Brief ▾'}
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 10.5, color: '#94A3B8', textDecoration: 'none' }}
                        >
                          Official Source ↗
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          background: '#11161F',
          borderTop: '1px solid #263042',
          padding: '5px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 10.5,
          color: '#94A3B8',
        }}
      >
        <span>
          Showing <strong>{filtered.length}</strong> reports ({yearScope}) — click any year above to travel back to 2021
        </span>
        <strong style={{ color: '#93C5FD' }}>★ {options.developerName || 'Developed by Mehmet Durmaz'}</strong>
      </div>
    </div>
  );
};
