import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BY_ISO3, INSTITUTION_LABELS } from '../data/countryLookup';
import { EuTermId } from '../data/euTerms';
import { DW_COLORS, DW_FONT, PROCEDURE_TYPE_LABELS } from '../theme/dwTokens';
import { LegislativeProcedure, ProcedureEvent } from '../types';

interface Props {
  procedures: LegislativeProcedure[];
  apiUrl?: string;
  activeTermId?: EuTermId;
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
  apiUrl = 'http://localhost:4000',
  activeTermId = 'all',
  initialProcedureId,
  fullWidth = false,
  onSelectCountry,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [termFilter, setTermFilter] = useState<'all' | 'term10' | 'term9'>(
    activeTermId === 'term10' || activeTermId === 'term9' ? activeTermId : 'all'
  );
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [search, setSearch] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string>(initialProcedureId || '');

  // Federated 2,577+ Live EU Laws Archive pagination state
  const [liveLaws, setLiveLaws] = useState<LegislativeProcedure[]>([]);
  const [lawsPage, setLawsPage] = useState<number>(1);
  const [lawsTotalPages, setLawsTotalPages] = useState<number>(1);
  const [lawsMatchingTotal, setLawsMatchingTotal] = useState<number>(2577);
  const [lawsArchiveTotal, setLawsArchiveTotal] = useState<number>(2577);
  const [lawsHasMore, setLawsHasMore] = useState<boolean>(true);
  const [loadingLaws, setLoadingLaws] = useState<boolean>(false);
  const [remoteLoaded, setRemoteLoaded] = useState<boolean>(false);
  const [detailOverrides, setDetailOverrides] = useState<Record<string, LegislativeProcedure>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [jumpInput, setJumpInput] = useState<string>('');
  const reqIdRef = useRef<number>(0);

  useEffect(() => {
    if (initialProcedureId) setSelectedId(initialProcedureId);
  }, [initialProcedureId]);

  useEffect(() => {
    if (activeTermId === 'term10' || activeTermId === 'term9' || activeTermId === 'all') {
      setTermFilter(activeTermId);
    }
  }, [activeTermId]);

  const fetchLawsPage = useCallback(
    async (pageNum: number) => {
      const thisReq = ++reqIdRef.current;
      setLoadingLaws(true);
      try {
        const qs = new URLSearchParams({
          page: String(pageNum),
          pageSize: '30',
          status: statusFilter,
          term: termFilter,
          sort: sortOrder,
        });
        if (search.trim()) qs.set('q', search.trim());
        const res = await fetch(`${apiUrl}/api/laws/archive?${qs.toString()}`);
        if (!res.ok || thisReq !== reqIdRef.current) return;
        const json = await res.json();
        if (thisReq !== reqIdRef.current) return;
        const items: LegislativeProcedure[] = Array.isArray(json?.items) ? json.items : [];
        if (typeof json?.lawsArchiveTotal === 'number' && json.lawsArchiveTotal > 500) {
          setLawsArchiveTotal(json.lawsArchiveTotal);
        }
        setLawsMatchingTotal(Number(json?.matchingTotal || items.length));
        setLawsTotalPages(Math.max(1, Number(json?.totalPages || 1)));
        setLawsHasMore(Boolean(json?.hasMore));
        setLawsPage(pageNum);
        setLiveLaws(items);
        setRemoteLoaded(true);
      } catch {
        // Fallback to local procedures
      } finally {
        if (thisReq === reqIdRef.current) setLoadingLaws(false);
      }
    },
    [apiUrl, statusFilter, termFilter, sortOrder, search]
  );

  useEffect(() => {
    if (!fullWidth) return;
    const delay = search.trim().length >= 2 ? 320 : 40;
    const t = setTimeout(() => fetchLawsPage(1), delay);
    return () => clearTimeout(t);
  }, [fullWidth, search, statusFilter, termFilter, sortOrder, fetchLawsPage]);

  const isCompleted = (p: LegislativeProcedure) => p.currentStage === 'adopted' || p.progressPercent === 100;

  const filteredProcs = useMemo(() => {
    if (fullWidth && remoteLoaded) return liveLaws;
    const list = procedures.filter((p) => {
      if (statusFilter === 'completed' && !isCompleted(p)) return false;
      if (statusFilter === 'active' && isCompleted(p)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (!`${p.title} ${p.shortTitle} ${p.reference} ${p.policyArea}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortOrder === 'asc'
        ? new Date(a.introducedDate || a.lastUpdated || 0).getTime() - new Date(b.introducedDate || b.lastUpdated || 0).getTime()
        : new Date(b.lastUpdated || b.introducedDate || 0).getTime() - new Date(a.lastUpdated || a.introducedDate || 0).getTime()
    );
  }, [fullWidth, remoteLoaded, liveLaws, procedures, statusFilter, search, sortOrder]);

  const baseSelected = filteredProcs.find((p) => p.id === selectedId) || filteredProcs[0];
  const selected = baseSelected ? detailOverrides[baseSelected.id] || baseSelected : undefined;

  // On-demand exact party-by-party roll-call vote detail fetch for ANY of the 2,577+ laws!
  useEffect(() => {
    if (!baseSelected) return;
    if (baseSelected.voteResult || detailOverrides[baseSelected.id]) return;
    if (!baseSelected.id.startsWith('htv-')) return;
    let cancelled = false;
    setLoadingDetailId(baseSelected.id);
    fetch(`${apiUrl}/api/laws/${encodeURIComponent(baseSelected.id)}/detail`)
      .then((r) => (r.ok ? r.json() : null))
      .then((detail: LegislativeProcedure | null) => {
        if (!cancelled && detail && detail.id) {
          setDetailOverrides((prev) => ({ ...prev, [baseSelected.id]: detail }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDetailId(null);
      });
    return () => {
      cancelled = true;
    };
  }, [baseSelected, apiUrl, detailOverrides]);

  const selectedEvents = selected ? getEventsForProcedure(selected) : [];

  const listColumn = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontFamily: DW_FONT, height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <div style={{ fontSize: 13.5, fontWeight: 800, color: DW_COLORS.ink, letterSpacing: '-0.01em' }}>
          EU Laws &amp; Votes ({fullWidth ? `${lawsMatchingTotal.toLocaleString()}` : filteredProcs.length})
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

      {/* Live Search across all 2,577+ Parliamentary Laws & Votes */}
      {fullWidth && (
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${lawsArchiveTotal.toLocaleString()}+ EU laws & votes (e.g. Ukraine, AI, Climate)...`}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '7px 10px',
            borderRadius: 4,
            border: `1px solid ${DW_COLORS.borderStrong}`,
            background: '#FFFFFF',
            color: DW_COLORS.ink,
            fontSize: 12,
            outline: 'none',
          }}
        />
      )}

      {/* EU Parliamentary Term + Chronological Sort Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {(
            [
              { id: 'all', label: 'All Terms' },
              { id: 'term10', label: '10th (2024–29)' },
              { id: 'term9', label: '9th (2019–24)' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTermFilter(t.id)}
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: 3,
                cursor: 'pointer',
                background: termFilter === t.id ? '#EFF4FB' : '#FFFFFF',
                border: termFilter === t.id ? `1px solid ${DW_COLORS.euBlue}` : `1px solid ${DW_COLORS.border}`,
                color: termFilter === t.id ? DW_COLORS.euBlue : DW_COLORS.inkMuted,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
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
          {sortOrder === 'desc' ? '↓ Newest First' : '↑ Oldest First'}
        </button>
      </div>

      {/* Scrollable Laws List */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          borderTop: `1px solid ${DW_COLORS.border}`,
        }}
      >
        {loadingLaws && (
          <div style={{ fontSize: 11.5, color: DW_COLORS.euBlue, padding: 12, fontWeight: 600 }}>
            Querying {lawsArchiveTotal.toLocaleString()}+ EU Parliamentary laws (Page {lawsPage})…
          </div>
        )}
        {filteredProcs.map((proc) => {
          const active = proc.id === selected?.id;
          const done = isCompleted(proc);
          const stepsCount = getEventsForProcedure(proc).length;
          const dateStr = (proc.voteResult?.date || proc.lastUpdated || proc.introducedDate || '').slice(0, 10);
          const procType = proc.procedureType || 'COD';

          return (
            <button
              key={proc.id}
              type="button"
              onClick={() => setSelectedId(proc.id)}
              style={{
                textAlign: 'left',
                padding: '9px 10px',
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
                  {procType} · {dateStr}
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, color: done ? DW_COLORS.success : DW_COLORS.euBlue }}>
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
        {!loadingLaws && filteredProcs.length === 0 && (
          <div style={{ fontSize: 12, color: DW_COLORS.inkSoft, padding: 14, textAlign: 'center' }}>
            No laws match this filter.
          </div>
        )}
      </div>

      {/* Pagination Bar for 2,577+ Laws */}
      {fullWidth && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
            paddingTop: 8,
            borderTop: `1px solid ${DW_COLORS.border}`,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              disabled={loadingLaws || lawsPage <= 1}
              onClick={() => fetchLawsPage(lawsPage - 1)}
              style={{
                padding: '4px 8px',
                borderRadius: 3,
                border: `1px solid ${DW_COLORS.borderStrong}`,
                background: '#FFFFFF',
                fontSize: 11,
                fontWeight: 700,
                cursor: lawsPage <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              ← Prev
            </button>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#334155' }}>
              {lawsPage} / {lawsTotalPages}
            </span>
            <button
              type="button"
              disabled={loadingLaws || !lawsHasMore}
              onClick={() => fetchLawsPage(lawsPage + 1)}
              style={{
                padding: '4px 8px',
                borderRadius: 3,
                border: `1px solid ${DW_COLORS.borderStrong}`,
                background: '#FFFFFF',
                fontSize: 11,
                fontWeight: 700,
                cursor: !lawsHasMore ? 'not-allowed' : 'pointer',
              }}
            >
              Next →
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(jumpInput);
              if (Number.isFinite(n) && n >= 1) {
                fetchLawsPage(Math.min(lawsTotalPages, Math.floor(n)));
                setJumpInput('');
              }
            }}
            style={{ display: 'inline-flex', gap: 4 }}
          >
            <input
              type="number"
              min={1}
              max={lawsTotalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder="Pg"
              style={{ width: 48, padding: '3px 5px', borderRadius: 3, border: `1px solid ${DW_COLORS.borderStrong}`, fontSize: 11 }}
            />
            <button
              type="submit"
              style={{ padding: '3px 7px', borderRadius: 3, border: `1px solid ${DW_COLORS.borderStrong}`, background: '#F8FAFC', fontSize: 10.5, fontWeight: 700, cursor: 'pointer' }}
            >
              Go
            </button>
          </form>
        </div>
      )}
    </div>
  );

  const detailColumn = selected && (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, fontFamily: DW_FONT }}>
      <div style={{ borderBottom: `1px solid ${DW_COLORS.border}`, paddingBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
          <span style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: DW_COLORS.euBlue }}>
            {selected.procedureType || 'COD'} · {PROCEDURE_TYPE_LABELS[selected.procedureType || 'COD'] || 'EU Legislation'}
          </span>
          <span style={{ color: '#CBD5E1' }}>|</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: isCompleted(selected) ? DW_COLORS.success : DW_COLORS.amber }}>
            {isCompleted(selected) ? 'Adopted / Concluded' : 'Active in EU Institutions'}
          </span>
          <span style={{ color: '#CBD5E1' }}>|</span>
          <span style={{ fontSize: 11, color: DW_COLORS.inkSoft }}>
            {(selected.voteResult?.date || selected.lastUpdated || '').slice(0, 10)} · {selected.reference}
          </span>
        </div>

        <h2 style={{ margin: '0 0 8px 0', fontSize: fullWidth ? 22 : 17, fontWeight: 800, color: DW_COLORS.ink, lineHeight: 1.24, letterSpacing: '-0.02em' }}>
          {selected.title}
        </h2>

        <p style={{ margin: 0, fontSize: 13, color: DW_COLORS.inkMuted, lineHeight: 1.58 }}>
          {selected.summary}
        </p>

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
          <div style={{ marginTop: 12, padding: '8px 12px', borderLeft: `3px solid ${DW_COLORS.dwCyan}`, background: '#F8FAFC', fontSize: 12, color: '#334155', lineHeight: 1.5 }}>
            <strong style={{ color: DW_COLORS.ink }}>Global &amp; Citizen Impact: </strong>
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
          <a href={selected.officialUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11.5, color: DW_COLORS.euBlue, fontWeight: 700, textDecoration: 'none' }}>
            Official Record ↗
          </a>
        </div>
      </div>

      {/* Variable-Length Institutional Journey */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: DW_COLORS.inkSoft }}>
            Institutional Journey ({selectedEvents.length} Recorded Steps)
          </div>
          <span style={{ fontSize: 11, color: DW_COLORS.inkSoft }}>
            Actual legislative steps — varies by EU treaty path
          </span>
        </div>

        <div style={{ position: 'relative', paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'absolute', left: 7, top: 6, bottom: 6, width: 2, background: DW_COLORS.border }} />

          {selectedEvents.map((ev, idx) => {
            const dotColor = ev.isLoopBack
              ? DW_COLORS.amber
              : ev.status === 'completed'
              ? DW_COLORS.success
              : ev.status === 'current'
              ? DW_COLORS.euBlue
              : '#CBD5E1';
            const instColor = INST_ACCENT[ev.institution] || DW_COLORS.inkSoft;
            const instName = ev.institution === 'joint' ? 'Parliament & Council' : INSTITUTION_LABELS[ev.institution] || ev.institution;

            return (
              <div key={`${ev.stage}-${idx}`} style={{ position: 'relative', paddingBottom: 10, borderBottom: idx < selectedEvents.length - 1 ? '1px solid #F1F5F9' : 'none' }}>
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
                  {ev.date && <span style={{ fontSize: 10.5, color: DW_COLORS.inkSoft, fontWeight: 600 }}>{ev.date}</span>}
                  {ev.isLoopBack && (
                    <span style={{ fontSize: 9.5, fontWeight: 800, padding: '1px 6px', borderRadius: 3, background: '#FEF3C7', color: '#92400E' }}>
                      ↩ Returned / Re-opened
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: ev.status === 'upcoming' ? DW_COLORS.inkSoft : DW_COLORS.ink, lineHeight: 1.3 }}>
                  {ev.label}
                </div>
                <div style={{ fontSize: 12, color: DW_COLORS.inkMuted, lineHeight: 1.48, marginTop: 2 }}>{ev.detail}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live On-Demand Party Roll-Call Breakdown */}
      {loadingDetailId === baseSelected?.id && !selected.voteResult && (
        <div style={{ paddingTop: 12, borderTop: `1px solid ${DW_COLORS.border}`, fontSize: 12, color: DW_COLORS.euBlue, fontWeight: 600 }}>
          Loading exact party-by-party roll-call vote breakdown from HowTheyVote.eu…
        </div>
      )}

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
            const total = selected.voteResult!.totalFor + selected.voteResult!.totalAgainst + selected.voteResult!.totalAbstain;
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
            <div style={{ display: 'grid', gridTemplateColumns: fullWidth ? 'repeat(2, minmax(0, 1fr))' : '1fr', gap: '6px 18px' }}>
              {selected.voteResult.byGroup.map((g) => {
                const gTotal = g.forVotes + g.againstVotes + g.abstentions;
                const fPct = gTotal ? (g.forVotes / gTotal) * 100 : 0;
                const aPct = gTotal ? (g.againstVotes / gTotal) * 100 : 0;
                return (
                  <div key={g.group} style={{ display: 'grid', gridTemplateColumns: '76px 1fr 112px', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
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
          gridTemplateColumns: 'minmax(300px, 370px) 1fr',
          gap: 24,
          padding: '16px 22px',
          height: '100%',
          overflow: 'hidden',
          background: '#FFFFFF',
          fontFamily: DW_FONT,
        }}
      >
        <div style={{ borderRight: `1px solid ${DW_COLORS.border}`, paddingRight: 18, height: '100%', overflow: 'hidden' }}>
          {listColumn}
        </div>
        <div style={{ overflowY: 'auto', paddingRight: 6, height: '100%' }}>{detailColumn}</div>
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
