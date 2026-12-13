import React, { useMemo, useState } from 'react';
import { PanelProps } from '@grafana/data';
import {
  formatDwTimeLabel,
  groupChronologicallyByDay,
  quickClientSummary,
  WireItem,
} from './timelineUtils';

export interface TimelinePanelOptions {
  developerName: string;
  showAiSummaries: boolean;
}

const DW_FONT =
  "'Noto Sans', 'Inter', 'Helvetica Neue', 'Segoe UI', Arial, -apple-system, BlinkMacSystemFont, sans-serif";

const INST_COLOR: Record<string, string> = {
  commission: '#003399',
  parliament: '#6D28D9',
  council: '#B45309',
  ecb: '#047857',
};

const INST_LABEL: Record<string, string> = {
  commission: 'COMMISSION',
  parliament: 'PARLIAMENT',
  council: 'COUNCIL',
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

const SCOPE_FILTERS = [
  'All Scopes',
  'EU-Wide',
  'Middle East',
  'Black Sea',
  'Africa',
  'Western Balkans',
  'Indo-Pacific',
  'Americas',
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
  const fullTexts = col('fullText');
  const urls = col('url');
  const countries = col('countries');
  const countryNames = col('countryNames');
  const geoScopes = col('geoScope');
  const regions = col('region');
  const regionsList = col('regions');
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
      fullText: fullTexts[i] ? String(fullTexts[i]) : undefined,
      url: String(urls[i] || ''),
      publishedAt: Number(times[i] || Date.now()),
      countries: String(countries[i] || '').split(',').filter(Boolean),
      countryNames: String(countryNames[i] || '').split(',').map((s) => s.trim()).filter(Boolean),
      geoScope: geoScopes[i] ? String(geoScopes[i]) : undefined,
      region: String(regions[i] || 'EU-Wide'),
      regions: regionsList[i]
        ? String(regionsList[i]).split(',').map((s) => s.trim()).filter(Boolean)
        : [String(regions[i] || 'EU-Wide')],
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
    fullText: item.fullText ? String(item.fullText) : undefined,
    url: String(item.url || ''),
    publishedAt: new Date(item.publishedAt || Date.now()).getTime(),
    countries: Array.isArray(item.countries) ? item.countries : [],
    countryNames: Array.isArray(item.countryNames) ? item.countryNames : [],
    geoScope: item.geoScope ? String(item.geoScope) : undefined,
    region: String(item.region || 'EU-Wide'),
    regions: Array.isArray(item.regions) ? item.regions : [String(item.region || 'EU-Wide')],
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
  const [scope, setScope] = useState<string>('All Scopes');
  const [yearScope, setYearScope] = useState<string>('Grafana Range');
  const [search, setSearch] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState<number>(36);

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
      if (scope !== 'All Scopes') {
        const sLow = scope.toLowerCase();
        const itemRegs = [item.region, ...(item.regions || [])].map((r) => r.toLowerCase());
        if (sLow === 'eu-wide') {
          if (item.geoScope !== 'eu-wide' && !itemRegs.includes('eu-wide')) return false;
        } else if (sLow === 'middle east') {
          if (!itemRegs.some((r) => r.includes('middle east') || r === 'mena')) return false;
        } else if (!itemRegs.some((r) => r.includes(sLow))) {
          return false;
        }
      }
      if (qNorm) {
        const hay = normalizeSearch(
          `${item.title} ${item.description} ${item.fullText || ''} ${item.countryNames.join(' ')} ${item.region} ${(item.regions || []).join(' ')} ${item.policyArea}`
        );
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
  }, [scopedItems, category, scope, search]);

  const visibleSlice = useMemo(() => filtered.slice(0, visibleLimit), [filtered, visibleLimit]);
  const dayBuckets = useMemo(() => groupChronologicallyByDay(visibleSlice), [visibleSlice]);
  const devLabel = options.developerName || 'Developed by Mehmet Durmaz — MIS 233';

  return (
    <div
      style={{
        width,
        height,
        background: '#FFFFFF',
        color: '#0F172A',
        fontFamily: DW_FONT,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 4,
        border: '1px solid #E2E8F0',
        overflow: 'hidden',
      }}
    >
      {/* DW-Inspired Top Bar (Crisp EU Blue Accent + In Focus Scopes) */}
      <div
        style={{
          padding: '10px 18px',
          background: '#003399',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <img
            src="/public/plugins/mehmet-eupulse-timeline-panel/img/logos/eu_flag.svg"
            alt="EU Flag"
            width={24}
            height={16}
            style={{ borderRadius: 2 }}
          />
          <span style={{ fontSize: 13.5, fontWeight: 800, letterSpacing: '-0.01em' }}>
            EU News &amp; Global Briefings
          </span>
          <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93C5FD', marginLeft: 4 }}>
            In Focus
          </span>
          {SCOPE_FILTERS.map((sc) => {
            const active = scope === sc;
            return (
              <button
                key={sc}
                type="button"
                onClick={() => {
                  setScope(sc);
                  setVisibleLimit(36);
                }}
                style={{
                  padding: '2px 8px',
                  fontSize: 11.5,
                  fontWeight: active ? 800 : 500,
                  borderRadius: 3,
                  border: 'none',
                  cursor: 'pointer',
                  background: active ? '#0098FF' : 'transparent',
                  color: active ? '#FFFFFF' : '#E2E8F0',
                }}
              >
                {sc}
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search headlines & full text (e.g. Türkiye, AI, Sudan)..."
          style={{
            width: 270,
            padding: '5px 10px',
            borderRadius: 3,
            border: '1px solid rgba(255,255,255,0.35)',
            background: 'rgba(255,255,255,0.12)',
            color: '#FFFFFF',
            fontSize: 11.5,
            outline: 'none',
          }}
        />
      </div>

      {/* Sub-header: Policy Categories + Year Switcher */}
      <div
        style={{
          padding: '8px 18px',
          borderBottom: '1px solid #E2E8F0',
          background: '#F8FAFC',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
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
                  padding: '3px 9px',
                  borderRadius: 3,
                  fontSize: 11,
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                  border: active ? '1px solid #003399' : '1px solid #E2E8F0',
                  background: active ? '#003399' : '#FFFFFF',
                  color: active ? '#FFFFFF' : count === 0 ? '#94A3B8' : '#334155',
                }}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: 2 }}>
              Archive
            </span>
            {YEAR_OPTIONS.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setYearScope(yr)}
                style={{
                  padding: '2px 7px',
                  borderRadius: 3,
                  fontSize: 10.5,
                  fontWeight: yearScope === yr ? 700 : 600,
                  cursor: 'pointer',
                  background: yearScope === yr ? '#EFF4FB' : '#FFFFFF',
                  border: yearScope === yr ? '1px solid #003399' : '1px solid #E2E8F0',
                  color: yearScope === yr ? '#003399' : '#475569',
                }}
              >
                {yr}
              </button>
            ))}
          </div>
          <span style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>
            Showing {visibleSlice.length} of {filtered.length} official EU bulletins
          </span>
        </div>
      </div>

      {/* DW-Style 3-Column Typographic Editorial Grid Grouped by Date */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        {dayBuckets.map((bucket) => (
          <div key={bucket.key} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Clean Section Date Heading */}
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                borderBottom: '2px solid #0F172A',
                paddingBottom: 5,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.01em' }}>
                {bucket.label}
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B' }}>
                {bucket.items.length} report{bucket.items.length === 1 ? '' : 's'}
              </span>
            </div>

            {/* 3-Column DW News Grid — Clean Typographic Hierarchy, Zero Boxy Clutter */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
                gap: '18px 24px',
              }}
            >
              {bucket.items.map((item) => {
                const instColor = INST_COLOR[item.institution] || '#003399';
                const expanded = expandedId === item.id;
                const summarySource = item.fullText && item.fullText.length > 100 ? item.fullText : item.description;
                const summary = quickClientSummary(item.title, summarySource);
                const scopeTag =
                  item.countryNames.length > 0
                    ? item.countryNames.slice(0, 2).join(', ')
                    : item.geoScope === 'eu-wide'
                    ? 'EU-Wide'
                    : item.region;

                return (
                  <article
                    key={item.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      paddingBottom: 14,
                      borderBottom: '1px solid #E2E8F0',
                    }}
                  >
                    {/* DW Micro-Header: INSTITUTION | relative time | Scope */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 10.5, fontWeight: 700 }}>
                      <span style={{ color: instColor, letterSpacing: '0.04em' }}>
                        {INST_LABEL[item.institution] || item.institution.toUpperCase()}
                      </span>
                      <span style={{ color: '#CBD5E1' }}>|</span>
                      <span style={{ color: '#64748B', fontWeight: 600 }}>
                        {formatDwTimeLabel(item.publishedAt)}
                      </span>
                      <span style={{ color: '#CBD5E1' }}>|</span>
                      <span style={{ color: '#334155', fontWeight: 600 }}>{scopeTag}</span>
                    </div>

                    {/* DW Bold Tight-Tracked Headline */}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: '#0F172A',
                        textDecoration: 'none',
                        lineHeight: 1.32,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {item.title}
                    </a>

                    {/* Concise Lead / Expandable Full-Text Brief */}
                    {options.showAiSummaries !== false && (
                      <p
                        style={{
                          margin: 0,
                          fontSize: 12.5,
                          color: '#475569',
                          lineHeight: 1.5,
                        }}
                      >
                        {expanded ? summarySource : summary}
                      </p>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
                      <span style={{ fontSize: 10.5, color: '#64748B', fontWeight: 600 }}>
                        {item.policyArea}
                      </span>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {summarySource.length > 220 && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : item.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              color: '#003399',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {expanded ? 'Less' : 'Read brief'}
                          </button>
                        )}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 11, fontWeight: 700, color: '#003399', textDecoration: 'none' }}
                        >
                          Source ↗
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ))}

        {filtered.length > visibleLimit && (
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 4 }}>
            <button
              type="button"
              onClick={() => setVisibleLimit((n) => n + 36)}
              style={{
                padding: '8px 20px',
                borderRadius: 4,
                background: '#FFFFFF',
                border: '1px solid #003399',
                color: '#003399',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Show more ({filtered.length - visibleLimit} remaining)
            </button>
          </div>
        )}

        {dayBuckets.length === 0 && (
          <div style={{ textAlign: 'center', padding: 36, color: '#64748B', fontSize: 13 }}>
            No bulletins match your filter. Switch Archive to <strong>All (2021–2026)</strong> or clear your search.
          </div>
        )}
      </div>

      {/* Subtle Footer Attribution */}
      <div
        style={{
          padding: '6px 18px',
          borderTop: '1px solid #E2E8F0',
          background: '#F8FAFC',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 10.5,
          color: '#64748B',
        }}
      >
        <span>Official EU Feeds · SQLite Persistent Archive · Full-Text Search</span>
        <span style={{ fontWeight: 700, color: '#003399' }}>{devLabel}</span>
      </div>
    </div>
  );
};
