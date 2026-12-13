import React, { useEffect, useState } from 'react';
import { BY_ISO3, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import { EuNewsItem } from '../types';

interface Props {
  news: EuNewsItem[];
  wsStatus: string;
  lastPulseItem?: EuNewsItem | null;
  rightInset: number;
  developerName: string;
  onSelectItem: (item: EuNewsItem) => void;
}

function formatAgo(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const LiveBreakingWire: React.FC<Props> = ({
  news,
  wsStatus,
  lastPulseItem,
  rightInset,
  developerName,
  onSelectItem,
}) => {
  const [cursor, setCursor] = useState(0);
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Auto-advance breaking wire every 5.5s when playing
  useEffect(() => {
    if (paused || news.length <= 1) return;
    const t = setInterval(() => {
      setCursor((c) => (c + 1) % news.length);
    }, 5500);
    return () => clearInterval(t);
  }, [paused, news.length]);

  const activeItem = news[cursor % Math.max(1, news.length)] || lastPulseItem || null;

  return (
    <div
      style={{
        position: 'absolute',
        left: 12,
        right: rightInset,
        bottom: 10,
        zIndex: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {/* Expanded Sondakika-style Continuous News Feed Drawer */}
      {expanded && (
        <div
          style={{
            background: 'rgba(14, 19, 27, 0.96)',
            border: '1px solid #2A3444',
            borderRadius: 7,
            maxHeight: 230,
            overflowY: 'auto',
            boxShadow: '0 12px 30px rgba(0,0,0,0.55)',
          }}
        >
          <div
            style={{
              position: 'sticky',
              top: 0,
              background: '#141A24',
              borderBottom: '1px solid #2A3444',
              padding: '6px 10px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            <span>LIVE EU BREAKING WIRE ({news.length} bulletins in active time range)</span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              style={{
                background: 'none',
                border: 'none',
                color: '#94A3B8',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              Collapse ▾
            </button>
          </div>
          {news.slice(0, 35).map((item) => {
            const color = INSTITUTION_COLORS[item.institution] || '#2563EB';
            const firstIso = item.countries[0];
            const firstCountry = firstIso ? BY_ISO3.get(firstIso)?.name || firstIso : item.region || 'EU-Wide';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectItem(item);
                  setExpanded(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 10px',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid #1E2736',
                  color: '#E2E8F0',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontSize: 11.5,
                }}
              >
                <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#94A3B8', width: 46, flexShrink: 0 }}>
                  {formatAgo(item.publishedAt)}
                </span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 3,
                    background: `${color}28`,
                    color,
                    width: 72,
                    textAlign: 'center',
                    flexShrink: 0,
                  }}
                >
                  {INSTITUTION_LABELS[item.institution]}
                </span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontFamily: 'monospace',
                    color: '#FBBF24',
                    width: 96,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {firstCountry}
                </span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Always-visible Sondakika Breaking Wire Strip + Developer Attribution */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'rgba(14, 19, 27, 0.94)',
          border: '1px solid #2A3444',
          borderRadius: 6,
          padding: '6px 10px',
        }}
      >
        {/* LIVE BREAKING Badge */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '2px 7px',
            borderRadius: 4,
            background: '#DC2626',
            color: '#FFFFFF',
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: '0.05em',
            flexShrink: 0,
          }}
        >
          ● {wsStatus === 'connected' ? 'LIVE WIRE' : 'EU WIRE'}
        </span>

        {/* Active Breaking Item */}
        {activeItem ? (
          <button
            type="button"
            onClick={() => onSelectItem(activeItem)}
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              background: 'none',
              border: 'none',
              color: '#F1F5F9',
              cursor: 'pointer',
              textAlign: 'left',
              padding: 0,
              fontSize: 11.5,
            }}
          >
            <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#94A3B8', flexShrink: 0 }}>
              {formatAgo(activeItem.publishedAt)}
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: INSTITUTION_COLORS[activeItem.institution] || '#60A5FA',
                flexShrink: 0,
              }}
            >
              [{INSTITUTION_LABELS[activeItem.institution]}]
            </span>
            {activeItem.countryNames[0] && (
              <span style={{ fontSize: 10, color: '#FBBF24', fontWeight: 700, flexShrink: 0 }}>
                {activeItem.region !== 'EU-Wide' ? `${activeItem.region} · ` : ''}
                {activeItem.countryNames[0]}
              </span>
            )}
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
              {activeItem.title}
            </span>
          </button>
        ) : (
          <span style={{ flex: 1, fontSize: 11.5, color: '#94A3B8' }}>
            No bulletins in this Grafana time window — widen the top-right time range (e.g., Last 30 days or Last 1 year).
          </span>
        )}

        {/* Ticker Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setCursor((c) => (c - 1 + Math.max(1, news.length)) % Math.max(1, news.length))}
            title="Previous bulletin"
            style={{
              padding: '2px 6px',
              fontSize: 11,
              background: '#1E293B',
              border: '1px solid #334155',
              borderRadius: 4,
              color: '#E2E8F0',
              cursor: 'pointer',
            }}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            title={paused ? 'Resume wire' : 'Pause wire'}
            style={{
              padding: '2px 6px',
              fontSize: 10.5,
              background: '#1E293B',
              border: '1px solid #334155',
              borderRadius: 4,
              color: '#E2E8F0',
              cursor: 'pointer',
            }}
          >
            {paused ? '▶' : '❚❚'}
          </button>
          <button
            type="button"
            onClick={() => setCursor((c) => (c + 1) % Math.max(1, news.length))}
            title="Next bulletin"
            style={{
              padding: '2px 6px',
              fontSize: 11,
              background: '#1E293B',
              border: '1px solid #334155',
              borderRadius: 4,
              color: '#E2E8F0',
              cursor: 'pointer',
            }}
          >
            ›
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            style={{
              padding: '2px 8px',
              fontSize: 10.5,
              fontWeight: 700,
              background: expanded ? '#2563EB' : '#1E293B',
              border: '1px solid #334155',
              borderRadius: 4,
              color: '#F8FAFC',
              cursor: 'pointer',
            }}
          >
            All ({news.length}) {expanded ? '▾' : '▴'}
          </button>
        </div>

        {/* Mandatory Student Name Attribution */}
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            color: '#93C5FD',
            borderLeft: '1px solid #2A3444',
            paddingLeft: 8,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          ★ {developerName}
        </span>
      </div>
    </div>
  );
};
