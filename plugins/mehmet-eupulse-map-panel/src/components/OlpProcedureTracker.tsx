import React, { useEffect, useMemo, useState } from 'react';
import { BY_ISO3, INSTITUTION_LABELS } from '../data/countryLookup';
import { LegislativeProcedure, OlpStageKey } from '../types';

interface Props {
  procedures: LegislativeProcedure[];
  initialProcedureId?: string;
  fullWidth?: boolean;
  onSelectCountry: (iso3: string, name: string) => void;
}

const STAGE_PROGRESS: Record<OlpStageKey, number> = {
  commission_proposal: 17,
  ep_committee: 33,
  ep_plenary_1st: 50,
  council_position: 67,
  trilogue_2nd: 83,
  adopted: 100,
};

export const OlpProcedureTracker: React.FC<Props> = ({
  procedures,
  initialProcedureId,
  fullWidth = false,
  onSelectCountry,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string>(initialProcedureId || procedures[0]?.id || '');

  useEffect(() => {
    if (initialProcedureId) setSelectedId(initialProcedureId);
  }, [initialProcedureId]);

  const getPct = (p: LegislativeProcedure) => p.progressPercent ?? STAGE_PROGRESS[p.currentStage] ?? 50;
  const getYear = (p: LegislativeProcedure) => {
    const raw = p.voteResult?.date || p.lastUpdated || '';
    const yr = raw.slice(0, 4);
    return /^\d{4}$/.test(yr) ? yr : '2026';
  };

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    for (const p of procedures) set.add(getYear(p));
    return ['All', ...Array.from(set).sort((a, b) => Number(b) - Number(a))];
  }, [procedures]);

  const filteredProcs = useMemo(() => {
    return procedures.filter((p) => {
      const pct = getPct(p);
      if (statusFilter === 'completed' && pct !== 100) return false;
      if (statusFilter === 'active' && pct === 100) return false;
      if (yearFilter !== 'All' && getYear(p) !== yearFilter) return false;
      return true;
    });
  }, [procedures, statusFilter, yearFilter]);

  const selected = filteredProcs.find((p) => p.id === selectedId) || filteredProcs[0];

  const listColumn = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>
          EU Laws &amp; Plenary Votes ({filteredProcs.length})
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {(['all', 'completed', 'active'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: 4,
                cursor: 'pointer',
                background: statusFilter === s ? '#003399' : '#FFFFFF',
                border: statusFilter === s ? '1px solid #003399' : '1px solid #CBD5E1',
                color: statusFilter === s ? '#FFFFFF' : '#334155',
              }}
            >
              {s === 'all' ? 'All' : s === 'completed' ? 'Completed' : 'In Progress'}
            </button>
          ))}
        </div>
      </div>

      {/* Year Filter Row */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {availableYears.map((yr) => (
          <button
            key={yr}
            type="button"
            onClick={() => setYearFilter(yr)}
            style={{
              fontSize: 10.5,
              fontWeight: 600,
              padding: '3px 8px',
              borderRadius: 4,
              cursor: 'pointer',
              background: yearFilter === yr ? '#EFF4FB' : '#FFFFFF',
              border: yearFilter === yr ? '1px solid #003399' : '1px solid #E2E8F0',
              color: yearFilter === yr ? '#003399' : '#475569',
            }}
          >
            {yr === 'All' ? 'All Years' : yr}
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          maxHeight: fullWidth ? 540 : 170,
          overflowY: 'auto',
          paddingRight: 2,
        }}
      >
        {filteredProcs.map((proc) => {
          const active = proc.id === selected?.id;
          const pct = getPct(proc);
          return (
            <button
              key={proc.id}
              type="button"
              onClick={() => setSelectedId(proc.id)}
              style={{
                textAlign: 'left',
                padding: '9px 11px',
                borderRadius: 7,
                cursor: 'pointer',
                background: active ? '#EFF4FB' : '#FFFFFF',
                border: active ? '1px solid #003399' : '1px solid #E2E8F0',
                color: '#0F172A',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700 }}>{proc.shortTitle}</span>
                <span style={{ fontSize: 10.5, fontFamily: 'monospace', fontWeight: 800, color: pct === 100 ? '#059669' : '#003399', flexShrink: 0 }}>
                  {pct}%
                </span>
              </div>
              <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 3, display: 'flex', justifyContent: 'space-between' }}>
                <span>{proc.policyArea} · {getYear(proc)}</span>
                <span style={{ fontFamily: 'monospace' }}>{proc.reference}</span>
              </div>
              <div style={{ height: 4, borderRadius: 2, background: '#E2E8F0', overflow: 'hidden', marginTop: 5 }}>
                <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? '#059669' : '#003399' }} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const detailColumn = selected ? (() => {
    const vr = selected.voteResult;
    const totalVotes = vr ? Math.max(1, vr.totalFor + vr.totalAgainst + vr.totalAbstain) : 1;
    const pct = getPct(selected);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 8, padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div style={{ fontSize: fullWidth ? 20 : 15, fontWeight: 700, color: '#0F172A', fontFamily: 'Georgia, serif' }}>
              {selected.shortTitle}
            </div>
            <span
              style={{
                fontSize: 11,
                fontFamily: 'monospace',
                padding: '3px 8px',
                borderRadius: 4,
                background: '#F1F5F9',
                border: '1px solid #CBD5E1',
                color: '#003399',
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {selected.reference}
            </span>
          </div>

          <p style={{ fontSize: 13, color: '#334155', lineHeight: 1.55, margin: '10px 0' }}>
            {selected.summary}
          </p>

          {/* Progress & Drafters */}
          <div
            style={{
              background: '#F7F9FC',
              border: '1px solid #E2E8F0',
              borderRadius: 7,
              padding: 12,
              marginBottom: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
                Legislative Roadmap Progress
              </span>
              <span style={{ fontSize: 12.5, fontFamily: 'monospace', fontWeight: 800, color: pct === 100 ? '#059669' : '#003399' }}>
                {pct}% {pct === 100 ? '· Completed EU Law' : '· In Progress'}
              </span>
            </div>
            <div style={{ height: 7, borderRadius: 4, background: '#E2E8F0', overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? '#059669' : '#003399' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8, fontSize: 12, color: '#1E293B' }}>
              <div><strong style={{ color: '#003399' }}>Proposed by:</strong> {selected.proposedBy || 'European Commission'}</div>
              {selected.leadCommittee && <div><strong>Lead Committee:</strong> {selected.leadCommittee}</div>}
              {selected.rapporteurs && <div><strong>Rapporteurs:</strong> {selected.rapporteurs}</div>}
            </div>
            {selected.citizenImpact && (
              <div style={{ fontSize: 12, color: '#1E293B', borderTop: '1px solid #E2E8F0', paddingTop: 7 }}>
                <strong style={{ color: '#003399' }}>Why this matters to citizens:</strong> {selected.citizenImpact}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#64748B' }}>Key countries:</span>
              {selected.affectedCountries.map((iso3) => {
                const meta = BY_ISO3.get(iso3);
                return (
                  <button
                    key={iso3}
                    type="button"
                    onClick={() => onSelectCountry(iso3, meta?.name || iso3)}
                    style={{
                      fontSize: 11,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      color: '#003399',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {meta?.name || iso3}
                  </button>
                );
              })}
            </div>
            <a
              href={selected.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: 11.5, color: '#003399', textDecoration: 'none', fontWeight: 700 }}
            >
              Official EP Observatory / Vote Record ↗
            </a>
          </div>
        </div>

        {/* 6-Stage Journey */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 8, padding: 14 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
            Step-by-Step Institutional Journey
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: fullWidth ? 'repeat(auto-fit, minmax(210px, 1fr))' : '1fr', gap: 8 }}>
            {selected.stages.map((st, idx) => {
              const dotColor = st.status === 'completed' ? '#059669' : st.status === 'current' ? '#D97706' : '#CBD5E1';
              return (
                <div
                  key={st.key}
                  style={{
                    display: 'flex',
                    gap: 8,
                    padding: '9px 10px',
                    borderRadius: 6,
                    background: st.status === 'current' ? '#FFFBEB' : '#F8FAFC',
                    border: st.status === 'current' ? '1px solid #F59E0B' : '1px solid #E2E8F0',
                  }}
                >
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: dotColor,
                      color: st.status === 'upcoming' ? '#475569' : '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {st.status === 'completed' ? '✓' : idx + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>{st.label}</span>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: '#475569' }}>
                        {INSTITUTION_LABELS[st.institution] || st.institution}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: '#475569', marginTop: 3, lineHeight: 1.4 }}>{st.note}</div>
                    {st.date && <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#64748B', marginTop: 3 }}>{st.date}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Roll-Call Votes */}
        {vr && (
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 8, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                Parliament Plenary Roll-Call Vote ({vr.date})
              </span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: vr.passed ? '#ECFDF5' : '#FEF2F2',
                  color: vr.passed ? '#065F46' : '#991B1B',
                  border: vr.passed ? '1px solid #A7F3D0' : '1px solid #FECACA',
                }}
              >
                {vr.passed ? 'ADOPTED' : 'REJECTED'}
              </span>
            </div>

            <div style={{ display: 'flex', height: 10, borderRadius: 4, overflow: 'hidden', marginBottom: 6 }}>
              <div style={{ width: `${(vr.totalFor / totalVotes) * 100}%`, background: '#059669' }} />
              <div style={{ width: `${(vr.totalAgainst / totalVotes) * 100}%`, background: '#DC2626' }} />
              <div style={{ width: `${(vr.totalAbstain / totalVotes) * 100}%`, background: '#94A3B8' }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontFamily: 'monospace', marginBottom: 10 }}>
              <span style={{ color: '#059669', fontWeight: 700 }}>For: {vr.totalFor} ({Math.round((vr.totalFor / totalVotes) * 100)}%)</span>
              <span style={{ color: '#DC2626', fontWeight: 700 }}>Against: {vr.totalAgainst}</span>
              <span style={{ color: '#64748B' }}>Abstain: {vr.totalAbstain}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {vr.byGroup.map((g) => {
                const gTot = Math.max(1, g.forVotes + g.againstVotes + g.abstentions);
                return (
                  <div key={g.group} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
                    <span style={{ width: 78, fontWeight: 700, color: '#0F172A' }}>{g.group}</span>
                    <div style={{ flex: 1, display: 'flex', height: 8, borderRadius: 3, overflow: 'hidden', background: '#E2E8F0' }}>
                      <div style={{ width: `${(g.forVotes / gTot) * 100}%`, background: '#059669' }} />
                      <div style={{ width: `${(g.againstVotes / gTot) * 100}%`, background: '#DC2626' }} />
                      <div style={{ width: `${(g.abstentions / gTot) * 100}%`, background: '#94A3B8' }} />
                    </div>
                    <span style={{ width: 74, textAlign: 'right', fontFamily: 'monospace', fontSize: 11, color: '#475569' }}>
                      {g.forVotes}/{g.againstVotes}/{g.abstentions}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  })() : (
    <div style={{ fontSize: 13, color: '#64748B', padding: 20 }}>No laws match the selected filter.</div>
  );

  if (fullWidth) {
    return (
      <div
        style={{
          height: '100%',
          overflowY: 'auto',
          padding: '66px 24px 28px',
          background: '#F7F9FC',
          display: 'grid',
          gridTemplateColumns: 'minmax(290px, 0.9fr) minmax(400px, 1.5fr)',
          gap: 20,
          alignItems: 'start',
        }}
      >
        {listColumn}
        {detailColumn}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {listColumn}
      {detailColumn}
    </div>
  );
};
