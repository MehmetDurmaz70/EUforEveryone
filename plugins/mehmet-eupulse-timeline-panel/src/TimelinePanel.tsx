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
  commission: '#003399',
  parliament: '#6D28D9',
  council: '#B45309',
  ecb: '#047857',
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
  const [yearScope, setYearScope] = useState<string>('Grafana Range');
  const [search, setSearch] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const frame = data.series?.[0];
  const customMeta: any = frame?.meta?.custom || {};
  const rangeItems = useMemo(() => parseWireItems(frame), [frame]);
  const fullArchiveItems = useMemo(
    () => parseArchiveBaseline(customMeta.allNewsBaseline || []),
    [customMeta.allNewsBaseline]
  );

  const scopedItems = useMemo(() => {
    if (yearScope === 'Grafana Range') return rangeItems;
    const pool = fullArchiveItems.length >= rangeItems.length ? fullArchiveItems : rangeItems;
    if (yearScope === 'All (2021–2026)') return pool;
    const targetYear = Number(yearScope);
    return pool.filter((item) => new Date(item.publishedAt).getFullYear() === targetYear);
  }, [yearScope, rangeItems, fullArchiveItems]);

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
        background: '#F7F9FC',
        color: '#0F172A',
        border: '1px solid #E2E8F0',
        borderRadius: 6,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Crisp White Editorial Toolbar */}
      <div
        style={{
          background: '#FFFFFF',
          borderBottom: '1px solid #E2E8F0',
          padding: '12px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {/* Row 1: EU Flag + Year Switcher + Region & Search */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <img
              src="/public/plugins/mehmet-eupulse-timeline-panel/img/logos/eu_flag.svg"
              alt="EU Flag"
              width={24}
              height={16}
              style={{ borderRadius: 2 }}
            />
            <span style={{ fontSize: 13, fontWeight: 800, color: '#003399' }}>
              EU Reports Archive
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginLeft: 4 }}>
              {YEAR_OPTIONS.map((yr) => {
                const active = yearScope === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setYearScope(yr)}
                    style={{
                      padding: '4px 9px',
                      fontSize: 11,
                      fontWeight: active ? 700 : 500,
                      borderRadius: 5,
                      cursor: 'pointer',
                      border: active ? '1px solid #003399' : '1px solid #CBD5E1',
                      background: active ? '#003399' : '#FFFFFF',
                      color: active ? '#FFFFFF' : '#334155',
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
              style={{
                minWidth: 165,
                fontSize: 12,
                padding: '6px 9px',
                borderRadius: 6,
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                color: '#0F172A',
                cursor: 'pointer',
              }}
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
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
                width: 220,
                fontSize: 12,
                padding: '6px 10px',
                borderRadius: 6,
                background: '#F7F9FC',
                border: '1px solid #CBD5E1',
                color: '#0F172A',
              }}
            />
          </div>
        </div>

        {/* Row 2: Clean Category Pills with Live Counts */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {CATEGORIES.map((cat) => {
            const count = categoryCounts.get(cat) ?? 0;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={{
                  padding: '4px 10px',
                  fontSize: 11.5,
                  fontWeight: active ? 700 : 500,
                  borderRadius: 5,
                  border: active ? '1px solid #003399' : '1px solid #E2E8F0',
                  background: active ? '#EFF4FB' : '#FFFFFF',
                  color: active ? '#003399' : count > 0 ? '#334155' : '#94A3B8',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>{cat}</span>
                <span
                  style={{
                    fontSize: 10,
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    color: active ? '#003399' : '#64748B',
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Breathable Scrollable Hour-by-Hour / Day-by-Day Editorial Grid */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        {buckets.length === 0 ? (
          <div style={{ fontSize: 13, color: '#64748B', padding: 28, textAlign: 'center' }}>
            No EU bulletins match this filter.{' '}
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setRegion('All Regions');
                setYearScope('All (2021–2026)');
                setSearch('');
              }}
              style={{
                background: '#003399',
                border: 'none',
                borderRadius: 5,
                color: '#FFFFFF',
                padding: '5px 10px',
                cursor: 'pointer',
                fontWeight: 700,
                marginLeft: 6,
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          buckets.map((bucket) => (
            <div key={bucket.key} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #CBD5E1',
                  paddingBottom: 6,
                }}
              >
                <span style={{ fontSize: 15, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#0F172A' }}>
                  {bucket.label}
                </span>
                <span style={{ fontSize: 11, fontFamily: 'monospace', color: '#64748B' }}>
                  {bucket.items.length} report{bucket.items.length > 1 ? 's' : ''}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
                {bucket.items.map((item) => {
                  const color = INST_COLOR[item.institution] || '#003399';
                  const isOpen = expandedId === item.id;
                  return (
                    <div
                      key={item.id}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderTop: `3px solid ${color}`,
                        borderRadius: 8,
                        padding: '13px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: 4,
                              background: '#F1F5F9',
                              color: '#334155',
                            }}
                          >
                            {formatClockBadge(item.publishedAt)}
                          </span>
                          <span style={{ fontSize: 10.5, fontWeight: 700, color }}>
                            {INST_LABEL[item.institution] || item.institution}
                          </span>
                        </div>

                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: '#0F172A',
                            textDecoration: 'none',
                            lineHeight: 1.42,
                          }}
                        >
                          {item.title}
                        </a>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: '#EFF4FB', color: '#003399', fontWeight: 600 }}>
                            {item.region}
                          </span>
                          {item.countryNames.slice(0, 3).map((cn) => (
                            <span
                              key={cn}
                              style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: '#F8FAFC', border: '1px solid #E2E8F0', color: '#334155' }}
                            >
                              {cn}
                            </span>
                          ))}
                        </div>

                        {options.showAiSummaries !== false && isOpen && (
                          <div
                            style={{
                              background: '#F7F9FC',
                              borderLeft: '3px solid #003399',
                              padding: '8px 10px',
                              borderRadius: 4,
                              fontSize: 12,
                              color: '#334155',
                              lineHeight: 1.5,
                            }}
                          >
                            <strong style={{ color: '#003399', fontSize: 10, display: 'block', marginBottom: 2 }}>
                              AI BRIEF
                            </strong>
                            {quickClientSummary(item.title, item.description)}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px solid #F1F5F9' }}>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : item.id)}
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            background: 'none',
                            border: 'none',
                            color: '#003399',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          {isOpen ? 'Hide AI Brief ▴' : 'Read AI Brief ▾'}
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 11, color: '#64748B', textDecoration: 'none', fontWeight: 500 }}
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
          background: '#FFFFFF',
          borderTop: '1px solid #E2E8F0',
          padding: '7px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 11,
          color: '#64748B',
        }}
      >
        <span>
          Showing <strong>{filtered.length}</strong> official EU reports ({yearScope})
        </span>
        <strong style={{ color: '#003399' }}>{options.developerName || 'Developed by Mehmet Durmaz'}</strong>
      </div>
    </div>
  );
};
