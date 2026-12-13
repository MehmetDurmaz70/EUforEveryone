import React, { useMemo, useState } from 'react';
import { BY_ISO3, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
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
  const [selectedId, setSelectedId] = useState<string>(procedures[0]?.id || '');

  const selected = useMemo(
    () => procedures.find((p) => p.id === selectedId) || procedures[0] || null,
    [procedures, selectedId]
  );

  const getPct = (p: LegislativeProcedure) => p.progressPercent ?? STAGE_PROGRESS[p.currentStage] ?? 33;

  return (
    <>
      {/* Sleek Left Edge Toggle Handle (Always accessible on Global Map) */}
      <button
        type="button"
        onClick={onToggle}
        title={open ? 'Hide Active Laws Roadmap' : 'Slide open Active EU Laws & Roadmap'}
        style={{
          position: 'absolute',
          top: 96,
          left: open ? 392 : 14,
          zIndex: 19,
          padding: '7px 11px',
          borderRadius: 6,
          background: open ? '#1E293B' : '#141A24',
          border: '1px solid #3B82F6',
          color: '#F8FAFC',
          fontSize: 11.5,
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
          transition: 'left 0.22s ease',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <span>{open ? '◀ Hide Roadmap' : `▶ Laws Roadmap (${procedures.length})`}</span>
      </button>

      {/* Left Sliding Law Roadmap Drawer */}
      <div
        style={{
          position: 'absolute',
          top: 52,
          left: open ? 12 : -400,
          bottom: 56,
          width: 374,
          maxWidth: 'calc(100% - 24px)',
          background: '#11161F',
          border: '1px solid #2A3444',
          borderRadius: 8,
          zIndex: 18,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 14px 36px rgba(0,0,0,0.55)',
          transition: 'left 0.22s ease',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '10px 13px',
            background: '#141A24',
            borderBottom: '1px solid #263042',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#F8FAFC' }}>
              Active EU Laws &amp; Roadmap
            </div>
            <div style={{ fontSize: 10, color: '#94A3B8' }}>
              Click any bill to see drafters, % progress &amp; votes
            </div>
          </div>
          <button
            type="button"
            onClick={onToggle}
            style={{
              width: 24,
              height: 24,
              borderRadius: 4,
              border: '1px solid #334155',
              background: '#1E293B',
              color: '#CBD5E1',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Compact Law List with % Progress Bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 175, overflowY: 'auto' }}>
            {procedures.map((proc) => {
              const pct = getPct(proc);
              const isSelected = selected?.id === proc.id;
              return (
                <button
                  key={proc.id}
                  type="button"
                  onClick={() => setSelectedId(proc.id)}
                  style={{
                    textAlign: 'left',
                    padding: '7px 9px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: isSelected ? '#1A2436' : '#141A24',
                    border: isSelected ? '1px solid #3B82F6' : '1px solid #263042',
                    color: '#F8FAFC',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {proc.shortTitle}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontFamily: 'monospace',
                        fontWeight: 800,
                        color: pct === 100 ? '#34D399' : '#FBBF24',
                        flexShrink: 0,
                      }}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: '#0E131B', overflow: 'hidden', marginTop: 5 }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: pct === 100 ? '#10B981' : '#3B82F6',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Law Visual Roadmap + Drafters + Votes */}
          {selected && (() => {
            const pct = getPct(selected);
            const vr = selected.voteResult;
            const totalVotes = vr ? Math.max(1, vr.totalFor + vr.totalAgainst + vr.totalAbstain) : 1;

            return (
              <div
                style={{
                  background: '#141A24',
                  border: '1px solid #263042',
                  borderRadius: 6,
                  padding: 11,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {/* Title & % Progress Badge */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#F8FAFC' }}>
                      {selected.shortTitle}
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        fontFamily: 'monospace',
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: pct === 100 ? 'rgba(16,185,129,0.2)' : 'rgba(59,130,246,0.2)',
                        color: pct === 100 ? '#34D399' : '#93C5FD',
                        flexShrink: 0,
                      }}
                    >
                      {pct}% Complete
                    </span>
                  </div>
                  <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#94A3B8', marginTop: 2 }}>
                    {selected.reference} · {selected.policyArea}
                  </div>
                </div>

                {/* Horizontal 6-Step Visual Roadmap */}
                <div style={{ background: '#0E131B', border: '1px solid #263042', borderRadius: 5, padding: '8px 8px 6px' }}>
                  <div style={{ position: 'relative', height: 5, background: '#1E293B', borderRadius: 3, marginBottom: 8 }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 3,
                        background: pct === 100 ? '#10B981' : '#3B82F6',
                      }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 2, textAlign: 'center' }}>
                    {STAGE_SHORT_LABELS.map((item, idx) => {
                      const stage = selected.stages[idx];
                      const status = stage?.status || 'upcoming';
                      const dotColor =
                        status === 'completed' ? '#10B981' : status === 'current' ? '#F59E0B' : '#334155';
                      return (
                        <div key={item.key} title={stage?.note || item.short}>
                          <div
                            style={{
                              width: 14,
                              height: 14,
                              margin: '0 auto 3px',
                              borderRadius: '50%',
                              background: dotColor,
                              color: '#FFF',
                              fontSize: 8.5,
                              fontWeight: 800,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {status === 'completed' ? '✓' : idx + 1}
                          </div>
                          <div
                            style={{
                              fontSize: 8.5,
                              fontWeight: status === 'current' ? 800 : 500,
                              color: status === 'current' ? '#FBBF24' : status === 'completed' ? '#CBD5E1' : '#64748B',
                            }}
                          >
                            {item.short}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Who Drafted It? */}
                <div style={{ background: '#0E131B', border: '1px solid #263042', borderRadius: 5, padding: '8px 9px', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Who Prepared This Law?
                  </div>
                  <div>
                    <strong style={{ color: '#93C5FD' }}>Proposed by:</strong>{' '}
                    <span style={{ color: '#E2E8F0' }}>{selected.proposedBy || 'European Commission'}</span>
                  </div>
                  {selected.leadCommittee && (
                    <div>
                      <strong style={{ color: '#C084FC' }}>Lead Committee:</strong>{' '}
                      <span style={{ color: '#E2E8F0' }}>{selected.leadCommittee}</span>
                    </div>
                  )}
                  {selected.rapporteurs && (
                    <div>
                      <strong style={{ color: '#FCD34D' }}>Rapporteurs:</strong>{' '}
                      <span style={{ color: '#E2E8F0' }}>{selected.rapporteurs}</span>
                    </div>
                  )}
                </div>

                {/* Plain-English Summary */}
                <div style={{ fontSize: 11.5, color: '#CBD5E1', lineHeight: 1.45 }}>
                  {selected.citizenImpact || selected.summary}
                </div>

                {/* Vote Verdict: Who Voted Yes vs No */}
                {vr ? (
                  <div style={{ background: '#0E131B', border: '1px solid #263042', borderRadius: 5, padding: '8px 9px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#F8FAFC' }}>
                        Vote Breakdown ({vr.date})
                      </span>
                      <span style={{ fontSize: 10, fontFamily: 'monospace', color: vr.passed ? '#34D399' : '#F87171', fontWeight: 700 }}>
                        {vr.totalFor} YES · {vr.totalAgainst} NO
                      </span>
                    </div>
                    <div style={{ display: 'flex', height: 7, borderRadius: 3, overflow: 'hidden', marginBottom: 6 }}>
                      <div style={{ width: `${(vr.totalFor / totalVotes) * 100}%`, background: '#059669' }} />
                      <div style={{ width: `${(vr.totalAgainst / totalVotes) * 100}%`, background: '#DC2626' }} />
                      <div style={{ width: `${(vr.totalAbstain / totalVotes) * 100}%`, background: '#64748B' }} />
                    </div>
                    {selected.voteHeadline && (
                      <div style={{ fontSize: 10.5, color: '#CBD5E1', lineHeight: 1.4, marginBottom: 6 }}>
                        {selected.voteHeadline}
                      </div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {vr.byGroup.slice(0, 5).map((g) => {
                        const gt = Math.max(1, g.forVotes + g.againstVotes + g.abstentions);
                        return (
                          <div key={g.group} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10 }}>
                            <span style={{ width: 62, fontWeight: 700, color: g.color }}>{g.group}</span>
                            <div style={{ flex: 1, display: 'flex', height: 6, borderRadius: 2, overflow: 'hidden', background: '#1E293B' }}>
                              <div style={{ width: `${(g.forVotes / gt) * 100}%`, background: '#059669' }} />
                              <div style={{ width: `${(g.againstVotes / gt) * 100}%`, background: '#DC2626' }} />
                            </div>
                            <span style={{ width: 52, textAlign: 'right', fontFamily: 'monospace', fontSize: 9.5, color: '#94A3B8' }}>
                              {g.forVotes}/{g.againstVotes}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: 10.5, color: '#FBBF24', background: '#0E131B', border: '1px solid #263042', borderRadius: 5, padding: '7px 9px' }}>
                    {selected.voteHeadline || 'Awaiting Plenary roll-call vote in Strasbourg.'}
                  </div>
                )}

                {/* Affected countries + Full View link */}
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
                            fontSize: 10,
                            padding: '2px 6px',
                            borderRadius: 3,
                            background: '#1E293B',
                            border: '1px solid #334155',
                            color: '#93C5FD',
                            cursor: 'pointer',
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
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      background: 'none',
                      border: 'none',
                      color: '#60A5FA',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Open Full Law Page →
                  </button>
                </div>

                {/* Next Step Hint */}
                {(() => {
                  const curr = selected.stages.find((s) => s.status === 'current');
                  if (!curr) return null;
                  const c = INSTITUTION_COLORS[curr.institution] || '#F59E0B';
                  return (
                    <div style={{ fontSize: 10.5, color: '#CBD5E1', borderTop: '1px solid #263042', paddingTop: 6 }}>
                      <strong style={{ color: c }}>Current Stage ({INSTITUTION_LABELS[curr.institution]}):</strong>{' '}
                      {curr.note}
                    </div>
                  );
                })()}
              </div>
            );
          })()}
        </div>
      </div>
    </>
  );
};
