import React, { useMemo, useState } from 'react';
import { BY_ISO3 } from '../data/countryLookup';
import { LegislativeProcedure, OlpStageKey } from '../types';

interface Props {
  procedures: LegislativeProcedure[];
  open: boolean;
  onToggle: () => void;
  onSelectCountry: (iso3: string, name: string) => void;
  onOpenFullLawsTab: (procedureId: string) => void;
}

const STAGE_PROGRESS: Record<OlpStageKey, number> = {
  commission_proposal: 17,
  ep_committee: 33,
  ep_plenary_1st: 50,
  council_position: 67,
  trilogue_2nd: 83,
  adopted: 100,
};

const STAGE_SHORT_LABELS: Array<{ key: OlpStageKey; short: string }> = [
  { key: 'commission_proposal', short: 'Draft' },
  { key: 'ep_committee', short: 'Committee' },
  { key: 'ep_plenary_1st', short: 'Plenary' },
  { key: 'council_position', short: 'Council' },
  { key: 'trilogue_2nd', short: 'Trilogue' },
  { key: 'adopted', short: 'Law' },
];

export const LeftLawRoadmapDrawer: React.FC<Props> = ({
  procedures,
  open,
  onToggle,
  onSelectCountry,
  onOpenFullLawsTab,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [selectedId, setSelectedId] = useState<string>(procedures[0]?.id || '');

  const getPct = (p: LegislativeProcedure) => p.progressPercent ?? STAGE_PROGRESS[p.currentStage] ?? 50;

  const visibleProcedures = useMemo(() => {
    if (statusFilter === 'completed') return procedures.filter((p) => getPct(p) === 100);
    if (statusFilter === 'active') return procedures.filter((p) => getPct(p) < 100);
    return procedures;
  }, [procedures, statusFilter]);

  const selected = useMemo(
    () => visibleProcedures.find((p) => p.id === selectedId) || visibleProcedures[0] || null,
    [visibleProcedures, selectedId]
  );

  return (
    <>
      {/* Clean White Left-Edge Toggle Handle */}
      <button
        type="button"
        onClick={onToggle}
        style={{
          position: 'absolute',
          top: 64,
          left: open ? 404 : 16,
          zIndex: 19,
          padding: '7px 12px',
          borderRadius: 6,
          background: '#FFFFFF',
          border: '1px solid #003399',
          color: '#003399',
          fontSize: 12,
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: '0 4px 14px rgba(15,23,42,0.12)',
          transition: 'left 0.22s ease',
        }}
      >
        {open ? '◀ Hide Laws' : `▶ Laws Roadmap (${procedures.length})`}
      </button>

      {/* Clean White Left-Sliding Drawer */}
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: open ? 14 : -410,
          bottom: 58,
          width: 382,
          maxWidth: 'calc(100% - 28px)',
          background: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: 10,
          zIndex: 18,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 12px 32px rgba(15,23,42,0.14)',
          transition: 'left 0.22s ease',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '12px 14px',
            background: '#F7F9FC',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#0F172A' }}>
              EU Laws &amp; Progress Roadmap
            </div>
            <div style={{ fontSize: 11, color: '#64748B' }}>
              Synced with selected Grafana time range
            </div>
          </div>
          <button
            type="button"
            onClick={onToggle}
            style={{
              width: 26,
              height: 26,
              borderRadius: 5,
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#334155',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>

        {/* Status Filter Pills */}
        <div style={{ display: 'flex', gap: 5, padding: '8px 12px', borderBottom: '1px solid #E2E8F0', background: '#FFFFFF' }}>
          {(
            [
              { id: 'all', label: `All (${procedures.length})` },
              { id: 'completed', label: `Completed (${procedures.filter((p) => getPct(p) === 100).length})` },
              { id: 'active', label: `In Progress (${procedures.filter((p) => getPct(p) < 100).length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              style={{
                flex: 1,
                fontSize: 10.5,
                fontWeight: 700,
                padding: '4px 6px',
                borderRadius: 5,
                cursor: 'pointer',
                background: statusFilter === f.id ? '#003399' : '#F8FAFC',
                border: statusFilter === f.id ? '1px solid #003399' : '1px solid #E2E8F0',
                color: statusFilter === f.id ? '#FFFFFF' : '#334155',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 175, overflowY: 'auto' }}>
            {visibleProcedures.map((proc) => {
              const pct = getPct(proc);
              const isSelected = selected?.id === proc.id;
              return (
                <button
                  key={proc.id}
                  type="button"
                  onClick={() => setSelectedId(proc.id)}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: isSelected ? '#EFF4FB' : '#FFFFFF',
                    border: isSelected ? '1px solid #003399' : '1px solid #E2E8F0',
                    color: '#0F172A',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {proc.shortTitle}
                    </span>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontFamily: 'monospace',
                        fontWeight: 800,
                        color: pct === 100 ? '#059669' : '#003399',
                        flexShrink: 0,
                      }}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: '#E2E8F0', overflow: 'hidden', marginTop: 5 }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: pct === 100 ? '#059669' : '#003399',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (() => {
            const pct = getPct(selected);
            const vr = selected.voteResult;
            const totalVotes = vr ? Math.max(1, vr.totalFor + vr.totalAgainst + vr.totalAbstain) : 1;

            return (
              <div
                style={{
                  background: '#F7F9FC',
                  border: '1px solid #E2E8F0',
                  borderRadius: 8,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#0F172A' }}>
                      {selected.shortTitle}
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        fontFamily: 'monospace',
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 4,
                        background: pct === 100 ? '#ECFDF5' : '#EFF4FB',
                        color: pct === 100 ? '#065F46' : '#003399',
                        border: pct === 100 ? '1px solid #A7F3D0' : '1px solid #BFDBFE',
                        flexShrink: 0,
                      }}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div style={{ fontSize: 10.5, fontFamily: 'monospace', color: '#64748B', marginTop: 2 }}>
                    {selected.reference} · {selected.policyArea}
                  </div>
                </div>

                {/* 6-Step Horizontal Roadmap */}
                <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 6, padding: '9px 8px 7px' }}>
                  <div style={{ height: 5, background: '#E2E8F0', borderRadius: 3, marginBottom: 8 }}>
                    <div style={{ width: `${pct}%`, height: '100%', borderRadius: 3, background: pct === 100 ? '#059669' : '#003399' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 2, textAlign: 'center' }}>
                    {STAGE_SHORT_LABELS.map((item, idx) => {
                      const stage = selected.stages[idx];
                      const status = stage?.status || 'upcoming';
                      const dotColor =
                        status === 'completed' ? '#059669' : status === 'current' ? '#D97706' : '#CBD5E1';
                      return (
                        <div key={item.key} title={stage?.note || item.short}>
                          <div
                            style={{
                              width: 15,
                              height: 15,
                              margin: '0 auto 3px',
                              borderRadius: '50%',
                              background: dotColor,
                              color: status === 'upcoming' ? '#475569' : '#FFFFFF',
                              fontSize: 9,
                              fontWeight: 800,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {status === 'completed' ? '✓' : idx + 1}
                          </div>
                          <div style={{ fontSize: 8.5, fontWeight: status === 'current' ? 700 : 500, color: status === 'current' ? '#B45309' : '#475569' }}>
                            {item.short}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Who Drafted It */}
                <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 6, padding: '8px 10px', fontSize: 11.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div><strong style={{ color: '#003399' }}>Proposed by:</strong> {selected.proposedBy || 'European Commission'}</div>
                  {selected.leadCommittee && <div><strong style={{ color: '#0F172A' }}>Committee:</strong> {selected.leadCommittee}</div>}
                  {selected.rapporteurs && <div><strong style={{ color: '#0F172A' }}>Rapporteurs:</strong> {selected.rapporteurs}</div>}
                </div>

                {/* Vote Breakdown */}
                {vr && (
                  <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 6, padding: '8px 10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, marginBottom: 5 }}>
                      <span>Plenary Vote ({vr.date})</span>
                      <span style={{ color: vr.passed ? '#059669' : '#DC2626', fontFamily: 'monospace' }}>
                        {vr.totalFor} YES · {vr.totalAgainst} NO
                      </span>
                    </div>
                    <div style={{ display: 'flex', height: 7, borderRadius: 3, overflow: 'hidden', marginBottom: 6 }}>
                      <div style={{ width: `${(vr.totalFor / totalVotes) * 100}%`, background: '#059669' }} />
                      <div style={{ width: `${(vr.totalAgainst / totalVotes) * 100}%`, background: '#DC2626' }} />
                      <div style={{ width: `${(vr.totalAbstain / totalVotes) * 100}%`, background: '#94A3B8' }} />
                    </div>
                    {selected.voteHeadline && (
                      <div style={{ fontSize: 11, color: '#334155', lineHeight: 1.45 }}>{selected.voteHeadline}</div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {selected.affectedCountries.slice(0, 4).map((iso3) => {
                      const meta = BY_ISO3.get(iso3);
                      return (
                        <button
                          key={iso3}
                          type="button"
                          onClick={() => onSelectCountry(iso3, meta?.name || iso3)}
                          style={{
                            fontSize: 10.5,
                            padding: '2px 7px',
                            borderRadius: 4,
                            background: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            color: '#003399',
                            cursor: 'pointer',
                            fontWeight: 600,
                          }}
                        >
                          {meta?.name || iso3}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenFullLawsTab(selected.id)}
                    style={{ fontSize: 11, fontWeight: 700, background: 'none', border: 'none', color: '#003399', cursor: 'pointer', padding: 0 }}
                  >
                    Full Law View →
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </>
  );
};
