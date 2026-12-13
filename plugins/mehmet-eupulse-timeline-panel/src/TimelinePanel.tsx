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

const REGIONS = ['All Regions', 'EU-27', 'Europe & Neighborhood', 'Africa', 'MENA', 'Asia-Pacific', 'Americas', 'EU-Wide'];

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

export const TimelinePanel: React.FC<PanelProps<TimelinePanelOptions>> = ({
  options,
  data,
  width,
  height,
}) => {
  const [category, setCategory] = useState<string>('All');
  const [region, setRegion] = useState<string>('All Regions');
  const [search, setSearch] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const frame = data.series?.[0];
  const rawItems = useMemo(() => parseWireItems(frame), [frame]);

  const filtered = useMemo(() => {
    return rawItems.filter((item) => {
      if (category !== 'All' && item.policyArea !== category) return false;
      if (region !== 'All Regions' && item.region !== region) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.countryNames.some((c) => c.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [rawItems, category, region, search]);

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
      {/* Sondakika-style Category Strip */}
      <div
        style={{
          background: '#11161F',
          borderBottom: '1px solid #263042',
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              padding: '3px 7px',
              borderRadius: 4,
              background: '#DC2626',
              color: '#FFFFFF',
              letterSpacing: '0.05em',
              marginRight: 4,
            }}
          >
            LIVE CHRONOLOGY
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              style={{
                padding: '4px 8px',
                fontSize: 11,
                fontWeight: category === cat ? 700 : 500,
                borderRadius: 4,
                border: category === cat ? '1px solid #3B82F6' : '1px solid transparent',
                background: category === cat ? '#1D4ED8' : 'transparent',
                color: category === cat ? '#FFFFFF' : '#CBD5E1',
                cursor: 'pointer',
              }}
            >
              {cat === 'All' ? `All (${rawItems.length})` : cat}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            style={{
              fontSize: 11,
              padding: '4px 8px',
              borderRadius: 4,
              background: '#0E131B',
              border: '1px solid #334155',
              color: '#E2E8F0',
            }}
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter reports..."
            style={{
              width: 155,
              fontSize: 11,
              padding: '4px 8px',
              borderRadius: 4,
              background: '#0E131B',
              border: '1px solid #334155',
              color: '#F8FAFC',
            }}
          />
        </div>
      </div>

      {/* Scrollable Hour-by-Hour / Day-by-Day Chronological Grid */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {buckets.length === 0 ? (
          <div style={{ fontSize: 12.5, color: '#94A3B8', padding: 20, textAlign: 'center' }}>
            No EU bulletins match this filter &amp; time window. Widen Grafana&apos;s top-right time picker (e.g., Last 30 days or Last 1 year) to scroll further into the past.
          </div>
        ) : (
          buckets.map((bucket) => (
            <div key={bucket.key} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Day Header */}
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

              {/* Sondakika-style Responsive Card Grid */}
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
                        {/* Top Meta Row: Exact Clock Badge (like Sondakika 11:28) + Institution + Region */}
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

                        {/* Headline */}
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

                        {/* Region & Country Chips */}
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

                        {/* Expandable Client-Side AI Brief */}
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

                      {/* Card Footer */}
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

      {/* Footer Signature */}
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
        <span>Scroll down to travel hour-by-hour &amp; day-by-day through EU reports (widen Grafana Time Picker up to Last 1 year)</span>
        <strong style={{ color: '#93C5FD' }}>★ {options.developerName || 'Developed by Mehmet Durmaz'}</strong>
      </div>
    </div>
  );
};
