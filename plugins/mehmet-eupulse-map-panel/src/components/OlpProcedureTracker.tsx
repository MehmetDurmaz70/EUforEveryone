import React, { useEffect, useState } from 'react';
import { BY_ISO3, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import { LegislativeProcedure } from '../types';

interface Props {
  procedures: LegislativeProcedure[];
  initialProcedureId?: string;
  fullWidth?: boolean;
  onSelectCountry: (iso3: string, name: string) => void;
}

export const OlpProcedureTracker: React.FC<Props> = ({
  procedures,
  initialProcedureId,
  fullWidth = false,
  onSelectCountry,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialProcedureId || procedures[0]?.id || ''
  );

  useEffect(() => {
    if (initialProcedureId) {
      setSelectedId(initialProcedureId);
    }
  }, [initialProcedureId]);

  const selected = procedures.find((p) => p.id === selectedId) || procedures[0];

  if (!selected) {
    return <div style={{ fontSize: 12, color: '#94A3B8' }}>No legislative procedures loaded.</div>;
  }

  const vr = selected.voteResult;
  const totalVotes = vr ? Math.max(1, vr.totalFor + vr.totalAgainst + vr.totalAbstain) : 1;

  const listColumn = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        Tracked EU Laws &amp; Votes ({procedures.length})
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          maxHeight: fullWidth ? 560 : 160,
          overflowY: 'auto',
          paddingRight: 2,
        }}
      >
        {procedures.map((proc) => {
          const active = proc.id === selected.id;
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
                background: active ? '#1A2436' : '#141A24',
                border: active ? '1px solid #2563EB' : '1px solid #263042',
                borderLeft: active ? '4px solid #2563EB' : '4px solid transparent',
                color: '#F1F5F9',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700 }}>{proc.shortTitle}</span>
                <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#94A3B8', flexShrink: 0 }}>
                  {proc.reference}
                </span>
              </div>
              <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 3, display: 'flex', justifyContent: 'space-between' }}>
                <span>{proc.policyArea}</span>
                <span style={{ color: proc.currentStage === 'adopted' ? '#34D399' : '#FBBF24', fontWeight: 600 }}>
                  {proc.currentStage.replace(/_/g, ' ')}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const detailColumn = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Law Summary & Citizen Impact */}
      <div
        style={{
          background: '#141A24',
          border: '1px solid #263042',
          borderRadius: 6,
          padding: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div style={{ fontSize: fullWidth ? 18 : 14, fontWeight: 700, color: '#F8FAFC', fontFamily: 'Georgia, serif' }}>
            {selected.shortTitle}
          </div>
          <span
            style={{
              fontSize: 10.5,
              fontFamily: 'monospace',
              padding: '2px 7px',
              borderRadius: 4,
              background: '#1E293B',
              border: '1px solid #334155',
              color: '#93C5FD',
              flexShrink: 0,
            }}
          >
            {selected.reference}
          </span>
        </div>

        <p style={{ fontSize: 12, color: '#CBD5E1', lineHeight: 1.5, margin: '8px 0' }}>
          {selected.summary}
        </p>

        {/* Visual Progress Percentage + Drafters Metadata */}
        <div
          style={{
            background: '#0E131B',
            border: '1px solid #263042',
            borderRadius: 5,
            padding: '9px 11px',
            marginBottom: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              Roadmap Progress
            </span>
            <span style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 800, color: (selected.progressPercent ?? 50) === 100 ? '#34D399' : '#60A5FA' }}>
              {selected.progressPercent ?? (selected.currentStage === 'adopted' ? 100 : 50)}% Complete
            </span>
          </div>
          <div style={{ height: 7, borderRadius: 4, background: '#1E293B', overflow: 'hidden' }}>
            <div
              style={{
                width: `${selected.progressPercent ?? (selected.currentStage === 'adopted' ? 100 : 50)}%`,
                height: '100%',
                background: (selected.progressPercent ?? 50) === 100 ? '#10B981' : '#2563EB',
              }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 6, fontSize: 11, marginTop: 2 }}>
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
          {selected.voteHeadline && (
            <div style={{ fontSize: 11, color: '#CBD5E1', borderTop: '1px solid #1E293B', paddingTop: 5 }}>
              <strong style={{ color: '#34D399' }}>Vote Summary:</strong> {selected.voteHeadline}
            </div>
          )}
        </div>

        {selected.citizenImpact && (
          <div
            style={{
              background: '#0E131B',
              borderLeft: '3px solid #2563EB',
              padding: '7px 10px',
              borderRadius: 4,
              fontSize: 11.5,
              color: '#E2E8F0',
              marginBottom: 8,
            }}
          >
            <strong style={{ color: '#60A5FA' }}>What this means for citizens: </strong>
            {selected.citizenImpact}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          {selected.affectedCountries.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
              <span style={{ fontSize: 10.5, color: '#94A3B8' }}>Key countries:</span>
              {selected.affectedCountries.map((iso3) => {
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
          )}

          <a
            href={selected.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: 11, color: '#60A5FA', textDecoration: 'none', fontWeight: 600 }}
          >
            Official EP Observatory / Vote Record ↗
          </a>
        </div>
      </div>

      {/* Visual 6-Stage OLP Journey Timeline */}
      <div
        style={{
          background: '#141A24',
          border: '1px solid #263042',
          borderRadius: 6,
          padding: 12,
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
          Legislative Journey (Where It Started → Where It Moved)
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: fullWidth ? 'repeat(auto-fit, minmax(220px, 1fr))' : '1fr',
            gap: 8,
          }}
        >
          {selected.stages.map((st, idx) => {
            const instColor = INSTITUTION_COLORS[st.institution] || '#0891B2';
            const dotColor =
              st.status === 'completed' ? '#059669' : st.status === 'current' ? '#D97706' : '#475569';
            return (
              <div
                key={st.key}
                style={{
                  display: 'flex',
                  gap: 8,
                  padding: '8px 9px',
                  borderRadius: 5,
                  background: st.status === 'current' ? 'rgba(217,119,6,0.12)' : '#0E131B',
                  border: st.status === 'current' ? '1px solid #D97706' : '1px solid #263042',
                }}
              >
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: dotColor,
                    color: '#FFFFFF',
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
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#F1F5F9' }}>{st.label}</span>
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 700,
                        padding: '1px 5px',
                        borderRadius: 3,
                        background: `${instColor}26`,
                        color: instColor,
                      }}
                    >
                      {INSTITUTION_LABELS[st.institution] || st.institution}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 3, lineHeight: 1.4 }}>{st.note}</div>
                  {st.date && (
                    <div style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#64748B', marginTop: 3 }}>
                      {st.date}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Roll-Call Vote Breakdown */}
      {vr && (
        <div
          style={{
            background: '#141A24',
            border: '1px solid #263042',
            borderRadius: 6,
            padding: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#F8FAFC' }}>
              Parliament Plenary Roll-Call Vote ({vr.date})
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 4,
                background: vr.passed ? 'rgba(5,150,105,0.22)' : 'rgba(220,38,38,0.22)',
                color: vr.passed ? '#34D399' : '#F87171',
              }}
            >
              {vr.passed ? 'PASSED' : 'REJECTED'}
            </span>
          </div>

          <div style={{ display: 'flex', height: 10, borderRadius: 4, overflow: 'hidden', marginBottom: 6 }}>
            <div style={{ width: `${(vr.totalFor / totalVotes) * 100}%`, background: '#059669' }} />
            <div style={{ width: `${(vr.totalAgainst / totalVotes) * 100}%`, background: '#DC2626' }} />
            <div style={{ width: `${(vr.totalAbstain / totalVotes) * 100}%`, background: '#64748B' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'monospace', marginBottom: 10 }}>
            <span style={{ color: '#34D399' }}>For: {vr.totalFor} ({Math.round((vr.totalFor / totalVotes) * 100)}%)</span>
            <span style={{ color: '#F87171' }}>Against: {vr.totalAgainst}</span>
            <span style={{ color: '#94A3B8' }}>Abstain: {vr.totalAbstain}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {vr.byGroup.map((g) => {
              const gTot = Math.max(1, g.forVotes + g.againstVotes + g.abstentions);
              return (
                <div key={g.group} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
                  <span style={{ width: 74, fontWeight: 700, color: g.color }}>{g.group}</span>
                  <div style={{ flex: 1, display: 'flex', height: 8, borderRadius: 3, overflow: 'hidden', background: '#1E293B' }}>
                    <div style={{ width: `${(g.forVotes / gTot) * 100}%`, background: '#059669' }} />
                    <div style={{ width: `${(g.againstVotes / gTot) * 100}%`, background: '#DC2626' }} />
                    <div style={{ width: `${(g.abstentions / gTot) * 100}%`, background: '#64748B' }} />
                  </div>
                  <span style={{ width: 72, textAlign: 'right', fontFamily: 'monospace', fontSize: 10.5, color: '#CBD5E1' }}>
                    {g.forVotes}/{g.againstVotes}/{g.abstentions}
                  </span>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 10, color: '#64748B', marginTop: 6 }}>Source: {vr.source}</div>
        </div>
      )}
    </div>
  );

  if (fullWidth) {
    return (
      <div
        style={{
          height: '100%',
          overflowY: 'auto',
          padding: '62px 20px 24px',
          background: '#0E131B',
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 0.9fr) minmax(380px, 1.5fr)',
          gap: 16,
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
