import React, { useEffect, useMemo, useState } from 'react';
import { BY_ISO3, INSTITUTION_LABELS } from '../data/countryLookup';
import { DW_COLORS, DW_FONT, PROCEDURE_TYPE_LABELS } from '../theme/dwTokens';
import { LegislativeProcedure, ProcedureEvent } from '../types';

interface Props {
  procedures: LegislativeProcedure[];
  initialProcedureId?: string;
  fullWidth?: boolean;
  onSelectCountry: (iso3: string, name: string) => void;
}

const INST_ACCENT: Record<string, string> = {
  commission: '#003399',
  parliament: '#6D28D9',
  council: '#B45309',
  ecb: '#047857',
  joint: '#0F172A',
};

function getEventsForProcedure(proc: LegislativeProcedure): ProcedureEvent[] {
  if (proc.events && proc.events.length > 0) return proc.events;
  return (proc.stages || []).map((st) => ({
    date: st.date,
    institution: st.institution,
    stage: st.key,
    label: st.label,
    detail: st.note,
    status: st.status,
  }));
}

export const OlpProcedureTracker: React.FC<Props> = ({
  procedures,
  initialProcedureId,
  fullWidth = false,
  onSelectCountry,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [sortOrder, setSortOrder] = useState<'introduced_asc' | 'latest_desc'>('introduced_asc');
  const [selectedId, setSelectedId] = useState<string>(initialProcedureId || '');

  useEffect(() => {
    if (initialProcedureId) setSelectedId(initialProcedureId);
  }, [initialProcedureId]);

  const isCompleted = (p: LegislativeProcedure) => p.currentStage === 'adopted' || p.progressPercent === 100;

  const getIntroYear = (p: LegislativeProcedure) => {
    const raw = p.introducedDate || p.voteResult?.date || p.lastUpdated || '';
    const yr = raw.slice(0, 4);
    return /^\d{4}$/.test(yr) ? yr : '2026';
  };

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    for (const p of procedures) set.add(getIntroYear(p));
    return ['All', ...Array.from(set).sort((a, b) => Number(b) - Number(a))];
  }, [procedures]);

  const filteredProcs = useMemo(() => {
    const list = procedures.filter((p) => {
      if (statusFilter === 'completed' && !isCompleted(p)) return false;
      if (statusFilter === 'active' && isCompleted(p)) return false;
      if (yearFilter !== 'All' && getIntroYear(p) !== yearFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'introduced_asc') {
        const ta = new Date(a.introducedDate || a.lastUpdated || 0).getTime();
        const tb = new Date(b.introducedDate || b.lastUpdated || 0).getTime();
        return ta - tb;
      }
      const ta = new Date(a.voteResult?.date || a.lastUpdated || a.introducedDate || 0).getTime();
      const tb = new Date(b.voteResult?.date || b.lastUpdated || b.introducedDate || 0).getTime();
      return tb - ta;
    });
  }, [procedures, statusFilter, yearFilter, sortOrder]);

  const selected = filteredProcs.find((p) => p.id === selectedId) || filteredProcs[0];
  const selectedEvents = selected ? getEventsForProcedure(selected) : [];

  const listColumn = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontFamily: DW_FONT }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: DW_COLORS.ink, letterSpacing: '-0.01em' }}>
          EU Legislation &amp; Votes ({filteredProcs.length})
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
                borderRadius: 3,
                cursor: 'pointer',
                background: statusFilter === s ? DW_COLORS.euBlue : '#FFFFFF',
                border: statusFilter === s ? `1px solid ${DW_COLORS.euBlue}` : `1px solid ${DW_COLORS.borderStrong}`,
                color: statusFilter === s ? '#FFFFFF' : '#334155',
              }}
            >
              {s === 'all' ? 'All' : s === 'completed' ? 'Adopted' : 'In Progress'}
            </button>
          ))}
        </div>
      </div>

      {/* Year + Chronological Sort Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {availableYears.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setYearFilter(yr)}
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: 3,
                cursor: 'pointer',
                background: yearFilter === yr ? '#EFF4FB' : '#FFFFFF',
                border: yearFilter === yr ? `1px solid ${DW_COLORS.euBlue}` : `1px solid ${DW_COLORS.border}`,
                color: yearFilter === yr ? DW_COLORS.euBlue : DW_COLORS.inkMuted,
              }}
            >
              {yr === 'All' ? 'All Years' : yr}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'introduced_asc' ? 'latest_desc' : 'introduced_asc'))}
          title="Switch between chronological introduction order and latest activity"
          style={{
            fontSize: 10,
            fontWeight: 700,
            padding: '3px 7px',
            borderRadius: 3,
            cursor: 'pointer',
            background: '#F8FAFC',
            border: `1px solid ${DW_COLORS.borderStrong}`,
            color: '#334155',
          }}
        >
          {sortOrder === 'introduced_asc' ? '↑ First Introduced' : '↓ Latest Activity'}
        </button>
      </div>

      {/* Clean DW Hairline List */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          maxHeight: fullWidth ? 560 : 210,
          overflowY: 'auto',
          borderTop: `1px solid ${DW_COLORS.border}`,
        }}
      >
        {filteredProcs.map((proc) => {
          const active = proc.id === selected?.id;
          const done = isCompleted(proc);
          const stepsCount = getEventsForProcedure(proc).length;
          const introDateStr = (proc.introducedDate || proc.lastUpdated || '').slice(0, 10);
          const procType = proc.procedureType || 'COD';

          return (
            <button
              key={proc.id}
              type="button"
              onClick={() => setSelectedId(proc.id)}
              style={{
                textAlign: 'left',
                padding: '10px 10px',
                cursor: 'pointer',
                background: active ? '#EFF4FB' : '#FFFFFF',
                border: 'none',
                borderBottom: `1px solid ${DW_COLORS.border}`,
                borderLeft: active ? `3px solid ${DW_COLORS.euBlue}` : '3px solid transparent',
                color: DW_COLORS.ink,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: DW_COLORS.inkSoft }}>
                  {procType} · {introDateStr || getIntroYear(proc)}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: done ? DW_COLORS.success : DW_COLORS.euBlue,
                  }}
                >
                  {done ? 'Adopted' : `${stepsCount} steps`}
                </span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.32, color: DW_COLORS.ink, letterSpacing: '-0.01em' }}>
                {proc.shortTitle}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10.5, color: DW_COLORS.inkSoft }}>
                <span>{proc.policyArea}</span>
                <span>{proc.reference}</span>
              </div>
            </button>
          );
        })}
        {filteredProcs.length === 0 && (
          <div style={{ fontSize: 12, color: DW_COLORS.inkSoft, padding: 14, textAlign: 'center' }}>
            No laws match this filter.
          </div>
        )}
      </div>
    </div>
  );

  const detailColumn = selected && (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, fontFamily: DW_FONT }}>
      {/* Clean Editorial Header — Zero duplicate progress bars */}
      <div style={{ borderBottom: `1px solid ${DW_COLORS.border}`, paddingBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: DW_COLORS.euBlue,
            }}
          >
            {selected.procedureType || 'COD'} · {PROCEDURE_TYPE_LABELS[selected.procedureType || 'COD'] || 'EU Legislation'}
          </span>
          <span style={{ color: '#CBD5E1' }}>|</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: isCompleted(selected) ? DW_COLORS.success : DW_COLORS.amber }}>
            {isCompleted(selected) ? 'Adopted / Concluded' : 'Active in EU Institutions'}
          </span>
          <span style={{ color: '#CBD5E1' }}>|</span>
          <span style={{ fontSize: 11, color: DW_COLORS.inkSoft }}>
            Introduced {(selected.introducedDate || selected.lastUpdated || '').slice(0, 10)} · {selected.reference}
          </span>
        </div>

        <h2
          style={{
            margin: '0 0 8px 0',
            fontSize: fullWidth ? 22 : 17,
            fontWeight: 800,
            color: DW_COLORS.ink,
            lineHeight: 1.24,
            letterSpacing: '-0.02em',
          }}
        >
          {selected.title}
        </h2>

        <p style={{ margin: 0, fontSize: 13, color: DW_COLORS.inkMuted, lineHeight: 1.58 }}>
          {selected.summary}
        </p>

        {/* Compact Key Metadata Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: fullWidth ? 'repeat(3, minmax(0, 1fr))' : '1fr',
            gap: 10,
            marginTop: 12,
            paddingTop: 10,
            borderTop: `1px solid ${DW_COLORS.border}`,
            fontSize: 11.5,
          }}
        >
          {selected.proposedBy && (
            <div>
              <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: DW_COLORS.inkSoft }}>
                Initiated By
              </div>
              <div style={{ fontWeight: 600, color: DW_COLORS.ink, marginTop: 2 }}>{selected.proposedBy}</div>
            </div>
          )}
          {selected.leadCommittee && (
            <div>
              <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: DW_COLORS.inkSoft }}>
                Lead Committee
              </div>
              <div style={{ fontWeight: 600, color: DW_COLORS.ink, marginTop: 2 }}>{selected.leadCommittee}</div>
            </div>
          )}
          {selected.rapporteurs && (
            <div>
              <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: DW_COLORS.inkSoft }}>
                Rapporteurs
              </div>
              <div style={{ fontWeight: 600, color: DW_COLORS.ink, marginTop: 2 }}>{selected.rapporteurs}</div>
            </div>
          )}
        </div>

        {selected.citizenImpact && (
          <div
            style={{
              marginTop: 12,
              padding: '8px 12px',
              borderLeft: `3px solid ${DW_COLORS.dwCyan}`,
              background: '#F8FAFC',
              fontSize: 12,
              color: '#334155',
              lineHeight: 1.5,
            }}
          >
            <strong style={{ color: DW_COLORS.ink }}>Citizen Impact: </strong>
            {selected.citizenImpact}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
            {selected.affectedCountries.length > 0 && (
              <>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: DW_COLORS.inkSoft, textTransform: 'uppercase' }}>Countries:</span>
                {selected.affectedCountries.slice(0, 8).map((code) => {
                  const meta = BY_ISO3.get(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onSelectCountry(code, meta?.name || code)}
                      style={{
                        fontSize: 10.5,
                        padding: '2px 7px',
                        borderRadius: 3,
                        background: '#F1F5F9',
                        border: `1px solid ${DW_COLORS.borderStrong}`,
                        color: DW_COLORS.ink,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {meta?.name || code}
                    </button>
                  );
                })}
              </>
            )}
          </div>
          <a
            href={selected.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: 11.5, color: DW_COLORS.euBlue, fontWeight: 700, textDecoration: 'none' }}
          >
            Official EP Observatory Record ↗
          </a>
        </div>
      </div>

      {/* ONE Unified Variable-Length Institutional Timeline (Real Steps, Bounces & Returns) */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: DW_COLORS.inkSoft }}>
            Institutional Journey ({selectedEvents.length} Recorded Steps)
          </div>
          <span style={{ fontSize: 11, color: DW_COLORS.inkSoft }}>
            Actual procedure steps — varies by EU treaty path &amp; committee referrals
          </span>
        </div>

        <div style={{ position: 'relative', paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Vertical Spine */}
          <div
            style={{
              position: 'absolute',
              left: 7,
              top: 6,
              bottom: 6,
              width: 2,
              background: DW_COLORS.border,
            }}
          />

          {selectedEvents.map((ev, idx) => {
            const dotColor =
              ev.isLoopBack
                ? DW_COLORS.amber
                : ev.status === 'completed'
                ? DW_COLORS.success
                : ev.status === 'current'
                ? DW_COLORS.euBlue
                : '#CBD5E1';
            const instColor = INST_ACCENT[ev.institution] || DW_COLORS.inkSoft;
            const instName =
              ev.institution === 'joint'
                ? 'Parliament & Council'
                : INSTITUTION_LABELS[ev.institution] || ev.institution;

            return (
              <div
                key={`${ev.stage}-${idx}`}
                style={{
                  position: 'relative',
                  paddingBottom: 10,
                  borderBottom: idx < selectedEvents.length - 1 ? `1px solid #F1F5F9` : 'none',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    left: -20,
                    top: 4,
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: ev.status === 'upcoming' ? '#FFFFFF' : dotColor,
                    border: `2px solid ${dotColor}`,
                    boxSizing: 'border-box',
                  }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
                  <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: instColor, letterSpacing: '0.04em' }}>
                    {instName}
                  </span>
                  {ev.date && (
                    <span style={{ fontSize: 10.5, color: DW_COLORS.inkSoft, fontWeight: 600 }}>
                      {ev.date}
                    </span>
                  )}
                  {ev.isLoopBack && (
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 800,
                        padding: '1px 6px',
                        borderRadius: 3,
                        background: '#FEF3C7',
                        color: '#92400E',
                      }}
                    >
                      ↩ Returned / Re-opened
                    </span>
                  )}
                  {ev.status === 'current' && (
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 800,
                        padding: '1px 6px',
                        borderRadius: 3,
                        background: '#DBEAFE',
                        color: DW_COLORS.euBlue,
                      }}
                    >
                      Current Stage
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: ev.status === 'upcoming' ? DW_COLORS.inkSoft : DW_COLORS.ink,
                    lineHeight: 1.3,
                  }}
                >
                  {ev.label}
                </div>
                <div style={{ fontSize: 12, color: DW_COLORS.inkMuted, lineHeight: 1.48, marginTop: 2 }}>
                  {ev.detail}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real Roll-Call Plenary Vote Breakdown */}
      {selected.voteResult && (
        <div style={{ paddingTop: 14, borderTop: `1px solid ${DW_COLORS.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: DW_COLORS.inkSoft }}>
              Plenary Roll-Call Vote ({selected.voteResult.date})
            </div>
            <div style={{ fontSize: 12, fontWeight: 800, color: selected.voteResult.passed ? DW_COLORS.success : DW_COLORS.danger }}>
              {selected.voteResult.passed ? 'ADOPTED' : 'REJECTED'} · {selected.voteResult.totalFor} For · {selected.voteResult.totalAgainst} Against · {selected.voteResult.totalAbstain} Abstain
            </div>
          </div>

          {(() => {
            const total =
              selected.voteResult!.totalFor +
              selected.voteResult!.totalAgainst +
              selected.voteResult!.totalAbstain;
            const pFor = total ? (selected.voteResult!.totalFor / total) * 100 : 0;
            const pAgainst = total ? (selected.voteResult!.totalAgainst / total) * 100 : 0;
            const pAbstain = total ? (selected.voteResult!.totalAbstain / total) * 100 : 0;
            return (
              <div style={{ display: 'flex', height: 8, borderRadius: 2, overflow: 'hidden', marginBottom: 12, background: '#E2E8F0' }}>
                <div style={{ width: `${pFor}%`, background: '#16A34A' }} />
                <div style={{ width: `${pAgainst}%`, background: '#DC2626' }} />
                <div style={{ width: `${pAbstain}%`, background: '#94A3B8' }} />
              </div>
            );
          })()}

          {selected.voteResult.byGroup.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: fullWidth ? 'repeat(2, minmax(0, 1fr))' : '1fr',
                gap: '6px 18px',
              }}
            >
              {selected.voteResult.byGroup.map((g) => {
                const gTotal = g.forVotes + g.againstVotes + g.abstentions;
                const fPct = gTotal ? (g.forVotes / gTotal) * 100 : 0;
                const aPct = gTotal ? (g.againstVotes / gTotal) * 100 : 0;
                return (
                  <div
                    key={g.group}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '76px 1fr 112px',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 11.5,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: DW_COLORS.ink, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: g.color }} />
                      {g.group}
                    </span>
                    <div style={{ display: 'flex', height: 6, borderRadius: 2, overflow: 'hidden', background: '#E2E8F0' }}>
                      <div style={{ width: `${fPct}%`, background: '#16A34A' }} />
                      <div style={{ width: `${aPct}%`, background: '#DC2626' }} />
                    </div>
                    <span style={{ fontSize: 10.5, color: DW_COLORS.inkMuted, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      <strong style={{ color: '#15803D' }}>{g.forVotes}</strong> /{' '}
                      <strong style={{ color: '#DC2626' }}>{g.againstVotes}</strong> / {g.abstentions}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (fullWidth) {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(290px, 350px) 1fr',
          gap: 24,
          padding: '18px 22px',
          height: '100%',
          overflowY: 'auto',
          background: '#FFFFFF',
          fontFamily: DW_FONT,
        }}
      >
        <div style={{ borderRight: `1px solid ${DW_COLORS.border}`, paddingRight: 18 }}>
          {listColumn}
        </div>
        <div style={{ overflowY: 'auto', paddingRight: 4 }}>{detailColumn}</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: DW_FONT }}>
      {listColumn}
      {detailColumn}
    </div>
  );
};
