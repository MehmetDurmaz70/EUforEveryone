import React, { useState } from 'react';
import { BY_ISO3, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import { LegislativeProcedure } from '../types';

interface Props {
  procedures: LegislativeProcedure[];
  initialProcedureId?: string;
  onSelectCountry: (iso3: string, name: string) => void;
}

export const OlpProcedureTracker: React.FC<Props> = ({
  procedures,
  initialProcedureId,
  onSelectCountry,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialProcedureId || procedures[0]?.id || ''
  );

  const selected = procedures.find((p) => p.id === selectedId) || procedures[0];

  if (!selected) {
    return <div style={{ fontSize: 12, color: '#94A3B8' }}>No legislative procedures loaded.</div>;
  }

  const vr = selected.voteResult;
  const totalVotes = vr ? Math.max(1, vr.totalFor + vr.totalAgainst + vr.totalAbstain) : 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Law Selector Pills */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          EU Legislative Files (Ordinary Legislative Procedure)
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 145, overflowY: 'auto' }}>
          {procedures.map((proc) => {
            const active = proc.id === selected.id;
            return (
              <button
                key={proc.id}
                type="button"
                onClick={() => setSelectedId(proc.id)}
                style={{
                  textAlign: 'left',
                  padding: '6px 9px',
                  borderRadius: 7,
                  cursor: 'pointer',
                  background: active ? 'rgba(59,130,246,0.22)' : 'rgba(15,23,42,0.6)',
                  border: active ? '1px solid #3B82F6' : '1px solid rgba(148,163,184,0.16)',
                  color: '#F1F5F9',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700 }}>{proc.shortTitle}</span>
                  <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#94A3B8', flexShrink: 0 }}>
                    {proc.reference}
                  </span>
                </div>
                <div style={{ fontSize: 10, color: '#94A3B8', marginTop: 2 }}>
                  {proc.policyArea} • Stage: <strong style={{ color: '#38BDF8' }}>{proc.currentStage.replace(/_/g, ' ')}</strong>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Law Details */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: 9,
          padding: '10px 11px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#F8FAFC', fontFamily: 'Georgia, serif' }}>
            {selected.shortTitle}
          </div>
          <span
            style={{
              fontSize: 10,
              fontFamily: 'monospace',
              padding: '2px 6px',
              borderRadius: 4,
              background: 'rgba(59,130,246,0.2)',
              color: '#93C5FD',
              flexShrink: 0,
            }}
          >
            {selected.reference}
          </span>
        </div>
        <p style={{ fontSize: 11.5, color: '#CBD5E1', lineHeight: 1.45, margin: '6px 0 8px' }}>
          {selected.summary}
        </p>

        {/* Clickable affected countries */}
        {selected.affectedCountries.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
            <span style={{ fontSize: 10, color: '#94A3B8', alignSelf: 'center' }}>Key countries:</span>
            {selected.affectedCountries.map((iso3) => {
              const meta = BY_ISO3.get(iso3);
              return (
                <button
                  key={iso3}
                  type="button"
                  onClick={() => onSelectCountry(iso3, meta?.name || iso3)}
                  style={{
                    fontSize: 10,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(30,41,59,0.9)',
                    border: '1px solid rgba(148,163,184,0.25)',
                    color: '#93C5FD',
                    cursor: 'pointer',
                  }}
                >
                  {meta?.name || iso3}
                </button>
              );
            })}
          </div>
        )}

        <a
          href={selected.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 10.5, color: '#60A5FA', textDecoration: 'none' }}
        >
          Open Official EP Legislative Observatory (OEIL) ↗
        </a>
      </div>

      {/* Visual 6-Stage OLP Journey Timeline */}
      <div>
        <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
          Institutional Journey (Where It Came From → Where It Went)
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {selected.stages.map((st, idx) => {
            const instColor = INSTITUTION_COLORS[st.institution] || '#38BDF8';
            const dotColor =
              st.status === 'completed' ? '#10B981' : st.status === 'current' ? '#F59E0B' : '#475569';
            return (
              <div
                key={st.key}
                style={{
                  display: 'flex',
                  gap: 8,
                  padding: '6px 8px',
                  borderRadius: 7,
                  background:
                    st.status === 'current' ? 'rgba(245,158,11,0.12)' : 'rgba(15,23,42,0.55)',
                  border:
                    st.status === 'current'
                      ? '1px solid rgba(245,158,11,0.45)'
                      : '1px solid rgba(148,163,184,0.12)',
                }}
              >
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: dotColor,
                    color: '#060911',
                    fontSize: 10,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  {st.status === 'completed' ? '✓' : idx + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#F1F5F9' }}>{st.label}</span>
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 700,
                        padding: '1px 5px',
                        borderRadius: 4,
                        background: `${instColor}26`,
                        color: instColor,
                      }}
                    >
                      {INSTITUTION_LABELS[st.institution] || st.institution}
                    </span>
                  </div>
                  <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>{st.note}</div>
                  {st.date && (
                    <div style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#64748B', marginTop: 2 }}>
                      {st.date}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Roll-Call Vote Breakdown (HowTheyVote.eu style) */}
      {vr && (
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            borderRadius: 9,
            padding: '10px 11px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#E2E8F0' }}>
              Plenary Roll-Call Vote ({vr.date})
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: 4,
                background: vr.passed ? 'rgba(16,185,129,0.22)' : 'rgba(239,68,68,0.22)',
                color: vr.passed ? '#34D399' : '#F87171',
              }}
            >
              {vr.passed ? 'ADOPTED' : 'REJECTED'}
            </span>
          </div>

          {/* Stacked total bar */}
          <div style={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', marginBottom: 6 }}>
            <div style={{ width: `${(vr.totalFor / totalVotes) * 100}%`, background: '#10B981' }} />
            <div style={{ width: `${(vr.totalAgainst / totalVotes) * 100}%`, background: '#EF4444' }} />
            <div style={{ width: `${(vr.totalAbstain / totalVotes) * 100}%`, background: '#94A3B8' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontFamily: 'monospace', marginBottom: 10 }}>
            <span style={{ color: '#34D399' }}>For: {vr.totalFor}</span>
            <span style={{ color: '#F87171' }}>Against: {vr.totalAgainst}</span>
            <span style={{ color: '#94A3B8' }}>Abstain: {vr.totalAbstain}</span>
          </div>

          {/* Per-Political-Group breakdown */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {vr.byGroup.map((g) => {
              const gTot = Math.max(1, g.forVotes + g.againstVotes + g.abstentions);
              return (
                <div key={g.group} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10 }}>
                  <span
                    style={{
                      width: 68,
                      fontWeight: 700,
                      color: g.color,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {g.group}
                  </span>
                  <div style={{ flex: 1, display: 'flex', height: 7, borderRadius: 4, overflow: 'hidden', background: '#1E293B' }}>
                    <div style={{ width: `${(g.forVotes / gTot) * 100}%`, background: '#10B981' }} />
                    <div style={{ width: `${(g.againstVotes / gTot) * 100}%`, background: '#EF4444' }} />
                    <div style={{ width: `${(g.abstentions / gTot) * 100}%`, background: '#94A3B8' }} />
                  </div>
                  <span style={{ width: 64, textAlign: 'right', fontFamily: 'monospace', color: '#CBD5E1' }}>
                    {g.forVotes}/{g.againstVotes}/{g.abstentions}
                  </span>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 9.5, color: '#64748B', marginTop: 6 }}>Source: {vr.source}</div>
        </div>
      )}
    </div>
  );
};
