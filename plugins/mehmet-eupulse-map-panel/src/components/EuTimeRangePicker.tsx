import React, { useEffect, useRef, useState } from 'react';
import { EU_PARLIAMENTARY_TERMS, EuTermId } from '../data/euTerms';
import { DW_COLORS, DW_FONT } from '../theme/dwTokens';

interface Props {
  termId: EuTermId;
  customFrom: string;
  customTo: string;
  onSelectTerm: (termId: EuTermId) => void;
  onApplyCustomRange: (fromDate: string, toDate: string) => void;
}

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

export const EuTimeRangePicker: React.FC<Props> = ({
  termId,
  customFrom,
  customTo,
  onSelectTerm,
  onApplyCustomRange,
}) => {
  const [open, setOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(customFrom);
  const [draftTo, setDraftTo] = useState(customTo);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraftFrom(customFrom);
    setDraftTo(customTo);
  }, [customFrom, customTo]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeMeta = EU_PARLIAMENTARY_TERMS.find((t) => t.id === termId);
  const buttonLabel =
    termId === 'custom'
      ? `${customFrom || '1985-01-01'} → ${customTo || 'Now'}`
      : activeMeta?.badgeLabel || 'All Archive (1985–2026)';

  const handleQuickDays = (days: number) => {
    const f = isoDaysAgo(days);
    const t = new Date().toISOString().slice(0, 10);
    setDraftFrom(f);
    setDraftTo(t);
    onApplyCustomRange(f, t);
    setOpen(false);
  };

  return (
    <div ref={rootRef} style={{ position: 'relative', fontFamily: DW_FONT }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Unified EU Parliamentary Term & Custom Date Range (applies across Map, News & Laws)"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 10px',
          borderRadius: 4,
          border: `1px solid ${open ? DW_COLORS.euBlue : '#BFDBFE'}`,
          background: open ? DW_COLORS.euBlue : '#EFF4FB',
          color: open ? '#FFFFFF' : '#003399',
          fontSize: 11.5,
          fontWeight: 700,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          lineHeight: '18px',
        }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        <span>{buttonLabel}</span>
        <span style={{ fontSize: 10, opacity: 0.85 }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 36,
            right: 0,
            width: 560,
            maxWidth: '92vw',
            background: '#FFFFFF',
            border: `1px solid ${DW_COLORS.borderStrong}`,
            borderRadius: 6,
            boxShadow: '0 14px 36px rgba(15, 23, 42, 0.18)',
            display: 'grid',
            gridTemplateColumns: '1.35fr 1fr',
            overflow: 'hidden',
            zIndex: 80,
          }}
        >
          {/* Left Column: Official EU Parliamentary & Commission Terms */}
          <div style={{ padding: 12, borderRight: `1px solid ${DW_COLORS.border}` }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                color: DW_COLORS.inkSoft,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 8,
              }}
            >
              EU Parliamentary &amp; Commission Terms
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {EU_PARLIAMENTARY_TERMS.filter((t) => t.id !== 'custom').map((t) => {
                const active = termId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSelectTerm(t.id);
                      setOpen(false);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '6px 9px',
                      borderRadius: 4,
                      border: active ? `1px solid ${DW_COLORS.euBlue}` : '1px solid transparent',
                      background: active ? '#EFF4FB' : 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1,
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: active ? 800 : 600, color: active ? DW_COLORS.euBlue : DW_COLORS.ink }}>
                      {t.shortLabel}
                    </span>
                    <span style={{ fontSize: 10.5, color: DW_COLORS.inkSoft, lineHeight: 1.3 }}>
                      {t.highlights}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Quick Recent Windows + Custom Date Range */}
          <div style={{ padding: 12, background: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: DW_COLORS.inkSoft,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom: 7,
                }}
              >
                Quick Recent Windows
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {[
                  { label: 'Last 7 Days', days: 7 },
                  { label: 'Last 30 Days', days: 30 },
                  { label: 'Last 12 Months', days: 365 },
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => handleQuickDays(q.days)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 4,
                      border: `1px solid ${DW_COLORS.borderStrong}`,
                      background: '#FFFFFF',
                      color: DW_COLORS.ink,
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ borderTop: `1px solid ${DW_COLORS.border}`, paddingTop: 10 }}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: DW_COLORS.inkSoft,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom: 8,
                }}
              >
                Custom Date Range
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 600, color: DW_COLORS.inkMuted }}>
                  From
                  <input
                    type="date"
                    value={draftFrom}
                    onChange={(e) => setDraftFrom(e.target.value)}
                    style={{
                      padding: '5px 7px',
                      borderRadius: 4,
                      border: `1px solid ${DW_COLORS.borderStrong}`,
                      background: '#FFFFFF',
                      color: DW_COLORS.ink,
                      fontSize: 12,
                    }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, fontWeight: 600, color: DW_COLORS.inkMuted }}>
                  To
                  <input
                    type="date"
                    value={draftTo}
                    onChange={(e) => setDraftTo(e.target.value)}
                    style={{
                      padding: '5px 7px',
                      borderRadius: 4,
                      border: `1px solid ${DW_COLORS.borderStrong}`,
                      background: '#FFFFFF',
                      color: DW_COLORS.ink,
                      fontSize: 12,
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    onApplyCustomRange(draftFrom || '2024-01-01', draftTo || new Date().toISOString().slice(0, 10));
                    setOpen(false);
                  }}
                  style={{
                    marginTop: 2,
                    padding: '7px 12px',
                    borderRadius: 4,
                    border: 'none',
                    background: DW_COLORS.euBlue,
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Apply Date Range
                </button>
              </div>
            </div>

            <div style={{ marginTop: 'auto', fontSize: 10.5, color: DW_COLORS.inkSoft, lineHeight: 1.4 }}>
              Applies simultaneously to <strong>Map</strong>, <strong>News (131k+)</strong>, and <strong>Laws (2.5k+)</strong>.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
