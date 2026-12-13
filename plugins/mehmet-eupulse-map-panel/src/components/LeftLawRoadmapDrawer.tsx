import React, { useMemo, useState } from 'react';
import { BY_ISO3, INSTITUTION_LABELS } from '../data/countryLookup';
import { DW_COLORS, DW_FONT } from '../theme/dwTokens';
import { LegislativeProcedure, ProcedureEvent } from '../types';

interface Props {
  procedures: LegislativeProcedure[];
  open: boolean;
  onToggle: () => void;
  onSelectCountry: (iso3: string, name: string) => void;
  onOpenFullLawsTab: (procedureId: string) => void;
}

function getEvents(proc: LegislativeProcedure): ProcedureEvent[] {
  if (proc.events && proc.events.length > 0) return proc.events;
  return (proc.stages || []).map((s) => ({
    date: s.date,
    institution: s.institution,
    stage: s.key,
    label: s.label,
    detail: s.note,
    status: s.status,
  }));
}

export const LeftLawRoadmapDrawer: React.FC<Props> = ({
  procedures,
  open,
  onToggle,
  onSelectCountry,
  onOpenFullLawsTab,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [selectedId, setSelectedId] = useState<string>(procedures[0]?.id || '');

  const isCompleted = (p: LegislativeProcedure) => p.currentStage === 'adopted' || p.progressPercent === 100;

  const visibleProcedures = useMemo(() => {
    const list = procedures.filter((p) => {
      if (statusFilter === 'completed') return isCompleted(p);
      if (statusFilter === 'active') return !isCompleted(p);
      return true;
    });
    return [...list].sort((a, b) => {
      const ta = new Date(a.introducedDate || a.lastUpdated || 0).getTime();
      const tb = new Date(b.introducedDate || b.lastUpdated || 0).getTime();
      return ta - tb;
    });
  }, [procedures, statusFilter]);

  const selected = useMemo(
    () => visibleProcedures.find((p) => p.id === selectedId) || visibleProcedures[0] || null,
    [visibleProcedures, selectedId]
  );

  const selectedEvents = selected ? getEvents(selected) : [];

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        style={{
          position: 'absolute',
          top: 56,
          left: open ? 404 : 16,
          zIndex: 19,
          padding: '7px 12px',
          borderRadius: 4,
          background: '#FFFFFF',
          border: `1px solid ${DW_COLORS.euBlue}`,
          color: DW_COLORS.euBlue,
          fontSize: 11.5,
          fontWeight: 700,
          fontFamily: DW_FONT,
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(15,23,42,0.1)',
          transition: 'left 0.22s ease',
        }}
      >
        {open ? '◀ Hide Laws' : `▶ EU Laws (${procedures.length})`}
      </button>

      <div
        style={{
          position: 'absolute',
          top: 48,
          left: open ? 14 : -410,
          bottom: 48,
          width: 384,
          maxWidth: 'calc(100% - 28px)',
          background: '#FFFFFF',
          border: `1px solid ${DW_COLORS.borderStrong}`,
          borderRadius: 6,
          zIndex: 18,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 10px 28px rgba(15,23,42,0.14)',
          transition: 'left 0.22s ease',
          overflow: 'hidden',
          fontFamily: DW_FONT,
        }}
      >
        <div
          style={{
            padding: '11px 14px',
            borderBottom: `1px solid ${DW_COLORS.border}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            background: '#F8FAFC',
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: DW_COLORS.ink }}>
              EU Legislative Journey
            </div>
            <div style={{ fontSize: 10.5, color: DW_COLORS.inkSoft }}>
              Ordered chronologically by introduction date
            </div>
          </div>
          <div style={{ display: 'flex', gap: 3 }}>
            {(['all', 'completed', 'active'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '3px 7px',
                  borderRadius: 3,
                  cursor: 'pointer',
                  background: statusFilter === s ? DW_COLORS.euBlue : '#FFFFFF',
                  border: statusFilter === s ? `1px solid ${DW_COLORS.euBlue}` : `1px solid ${DW_COLORS.borderStrong}`,
                  color: statusFilter === s ? '#FFFFFF' : '#475569',
                }}
              >
                {s === 'all' ? 'All' : s === 'completed' ? 'Adopted' : 'Active'}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Law Picker */}
        <div
          style={{
            maxHeight: 155,
            overflowY: 'auto',
            borderBottom: `1px solid ${DW_COLORS.border}`,
          }}
        >
          {visibleProcedures.map((proc) => {
            const active = selected?.id === proc.id;
            const done = isCompleted(proc);
            const steps = getEvents(proc).length;
            return (
              <button
                key={proc.id}
                type="button"
                onClick={() => setSelectedId(proc.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 12px',
                  border: 'none',
                  borderBottom: `1px solid ${DW_COLORS.border}`,
                  borderLeft: active ? `3px solid ${DW_COLORS.euBlue}` : '3px solid transparent',
                  background: active ? '#EFF4FB' : '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: DW_COLORS.ink, lineHeight: 1.25 }}>
                    {proc.shortTitle}
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: done ? DW_COLORS.success : DW_COLORS.euBlue, flexShrink: 0 }}>
                    {done ? 'Adopted' : `${steps} steps`}
                  </span>
                </div>
                <div style={{ fontSize: 10, color: DW_COLORS.inkSoft, marginTop: 2 }}>
                  {(proc.introducedDate || proc.lastUpdated || '').slice(0, 10)} · {proc.procedureType || 'COD'} · {proc.reference}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Law Variable-Length Vertical Timeline */}
        {selected && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: DW_COLORS.euBlue, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {selected.procedureType || 'COD'} · {selected.reference}
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: DW_COLORS.ink, lineHeight: 1.3, marginTop: 2, letterSpacing: '-0.01em' }}>
                {selected.shortTitle}
              </div>
              <p style={{ margin: '5px 0 0 0', fontSize: 11.5, color: DW_COLORS.inkMuted, lineHeight: 1.5 }}>
                {selected.citizenImpact || selected.summary}
              </p>
            </div>

            {/* Compact Variable-Length Event Steps */}
            <div style={{ position: 'relative', paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ position: 'absolute', left: 5, top: 4, bottom: 4, width: 2, background: DW_COLORS.border }} />
              {selectedEvents.map((ev, idx) => {
                const dot = ev.isLoopBack
                  ? DW_COLORS.amber
                  : ev.status === 'completed'
                  ? DW_COLORS.success
                  : ev.status === 'current'
                  ? DW_COLORS.euBlue
                  : '#CBD5E1';
                return (
                  <div key={`${ev.stage}-${idx}`} style={{ position: 'relative' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: -15,
                        top: 4,
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: ev.status === 'upcoming' ? '#FFFFFF' : dot,
                        border: `2px solid ${dot}`,
                        boxSizing: 'border-box',
                      }}
                    />
                    <div style={{ fontSize: 10, color: DW_COLORS.inkSoft, fontWeight: 700 }}>
                      {ev.institution === 'joint' ? 'Joint EU' : INSTITUTION_LABELS[ev.institution] || ev.institution}
                      {ev.date ? ` · ${ev.date}` : ''}
                      {ev.isLoopBack ? ' · ↩ Loop-back' : ''}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: ev.status === 'upcoming' ? DW_COLORS.inkSoft : DW_COLORS.ink }}>
                      {ev.label}
                    </div>
                  </div>
                );
              })}
            </div>

            {selected.affectedCountries.length > 0 && (
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', paddingTop: 6, borderTop: `1px solid ${DW_COLORS.border}` }}>
                {selected.affectedCountries.slice(0, 6).map((iso) => {
                  const meta = BY_ISO3.get(iso);
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => onSelectCountry(iso, meta?.name || iso)}
                      style={{
                        fontSize: 10,
                        padding: '2px 6px',
                        borderRadius: 3,
                        background: '#F1F5F9',
                        border: `1px solid ${DW_COLORS.borderStrong}`,
                        color: DW_COLORS.ink,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {meta?.name || iso}
                    </button>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 8 }}>
              <button
                type="button"
                onClick={() => onOpenFullLawsTab(selected.id)}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: 4,
                  background: DW_COLORS.euBlue,
                  border: 'none',
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Open Full Timeline &amp; Vote
              </button>
              <a
                href={selected.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '7px 10px',
                  borderRadius: 4,
                  background: '#FFFFFF',
                  border: `1px solid ${DW_COLORS.borderStrong}`,
                  color: DW_COLORS.ink,
                  fontSize: 11,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                OEIL ↗
              </a>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
