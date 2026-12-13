import React, { useEffect, useMemo, useState } from 'react';
import { cleanWordTruncate, synthesizeMepAiInsight } from '../ai/mepAiInsight';
import { DW_COLORS, DW_FONT } from '../theme/dwTokens';
import { LegislativeProcedure, MepDetailedProfile, MepMember, PoliticalGroupInfo } from '../types';
import { EuFlagImg, GROUP_LOGO_URL, LOGO_BASE, PortraitAvatar } from './EuBranding';

interface Props {
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  procedures: LegislativeProcedure[];
  apiUrl: string;
  onSelectGroupExternal?: (groupShortName: string) => void;
  onSelectCountry?: (iso3: string, name: string) => void;
}

const SPECTRUM_ORDER = ['The Left', 'Greens/EFA', 'S&D', 'Renew', 'EPP', 'ECR', 'PfE', 'ESN', 'NI'];

// Europe Elects high-contrast hemicycle palette
const EUROPE_ELECTS_COLORS: Record<string, { fill: string; stroke: string }> = {
  'The Left': { fill: '#991B1B', stroke: '#7F1D1D' },
  'Greens/EFA': { fill: '#16A34A', stroke: '#15803D' },
  'S&D': { fill: '#EF4444', stroke: '#DC2626' },
  Renew: { fill: '#FACC15', stroke: '#CA8A04' },
  EPP: { fill: '#38BDF8', stroke: '#0284C7' },
  ECR: { fill: '#1D4ED8', stroke: '#1E3A8A' },
  PfE: { fill: '#18181B', stroke: '#3F3F46' },
  ESN: { fill: '#52525B', stroke: '#27272A' },
  NI: { fill: '#9CA3AF', stroke: '#6B7280' },
};

const OUTER_BADGE_POS: Record<string, { x: number; y: number }> = {
  'The Left': { x: 8, y: 248 },
  'Greens/EFA': { x: 8, y: 178 },
  'S&D': { x: 22, y: 108 },
  Renew: { x: 96, y: 20 },
  EPP: { x: 406, y: 18 },
  ECR: { x: 498, y: 94 },
  PfE: { x: 506, y: 168 },
  ESN: { x: 506, y: 238 },
  NI: { x: 422, y: 292 },
};

interface SeatPoint {
  x: number;
  y: number;
  mep: MepMember;
  fill: string;
  stroke: string;
}

export const ParliamentHemicycle: React.FC<Props> = ({
  meps,
  politicalGroups,
  procedures,
  apiUrl,
  onSelectGroupExternal,
  onSelectCountry,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [selectedMep, setSelectedMep] = useState<MepMember | null>(meps[0] || null);
  const [mepDetail, setMepDetail] = useState<MepDetailedProfile | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [search, setSearch] = useState<string>('');

  // Fetch live EP Open Data v2 detail whenever user clicks an MEP seat
  useEffect(() => {
    if (!selectedMep) {
      setMepDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    fetch(`${apiUrl}/api/mep/${encodeURIComponent(selectedMep.id)}/profile`)
      .then((r) => r.json())
      .then((d: MepDetailedProfile) => {
        if (!cancelled) setMepDetail(d);
      })
      .catch(() => {
        if (!cancelled) setMepDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedMep, apiUrl]);

  const orderedMeps = useMemo(() => {
    const rank = (g: string) => {
      const idx = SPECTRUM_ORDER.indexOf(g);
      return idx === -1 ? SPECTRUM_ORDER.length : idx;
    };
    return [...meps].sort((a, b) => {
      const r = rank(a.politicalGroup) - rank(b.politicalGroup);
      if (r !== 0) return r;
      return a.countryName.localeCompare(b.countryName);
    });
  }, [meps]);

  const countries = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of meps) map.set(m.countryCode, m.countryName);
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [meps]);

  // Spacious 12-row hemicycle with generous seat spacing
  const seats = useMemo<SeatPoint[]>(() => {
    const total = orderedMeps.length;
    if (total === 0) return [];
    const rows = 12;
    const innerR = 88;
    const outerR = 204;
    const cx = 300;
    const cy = 276;

    const radii = Array.from({ length: rows }, (_, i) => innerR + ((outerR - innerR) * i) / (rows - 1));
    const rSum = radii.reduce((a, b) => a + b, 0);
    const rowCounts = radii.map((r) => Math.max(1, Math.round((r / rSum) * total)));
    let diff = total - rowCounts.reduce((a, b) => a + b, 0);
    for (let i = rows - 1; diff !== 0 && i >= 0; i--) {
      rowCounts[i] += diff > 0 ? 1 : -1;
      diff += diff > 0 ? -1 : 1;
    }

    const slots: Array<{ angle: number; r: number }> = [];
    for (let row = 0; row < rows; row++) {
      const count = rowCounts[row];
      const r = radii[row];
      for (let j = 0; j < count; j++) {
        const angle = Math.PI - 0.03 - (j / Math.max(1, count - 1)) * (Math.PI - 0.06);
        slots.push({ angle, r });
      }
    }
    slots.sort((a, b) => b.angle - a.angle || a.r - b.r);

    return orderedMeps.slice(0, slots.length).map((mep, idx) => {
      const slot = slots[idx];
      const pal = EUROPE_ELECTS_COLORS[mep.politicalGroup] || EUROPE_ELECTS_COLORS.NI;
      return {
        x: cx + slot.r * Math.cos(slot.angle),
        y: cy - slot.r * Math.sin(slot.angle),
        mep,
        fill: pal.fill,
        stroke: pal.stroke,
      };
    });
  }, [orderedMeps]);

  const matchesFilter = (m: MepMember) => {
    if (selectedGroup !== 'ALL' && m.politicalGroup !== selectedGroup) return false;
    if (selectedCountry !== 'ALL' && m.countryCode !== selectedCountry) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.countryName.toLowerCase().includes(q) ||
        m.politicalGroup.toLowerCase().includes(q)
      );
    }
    return true;
  };

  const filteredMeps = useMemo(
    () => orderedMeps.filter(matchesFilter),
    [orderedMeps, selectedGroup, selectedCountry, search]
  );

  const handleGroupClick = (shortName: string) => {
    const next = selectedGroup === shortName ? 'ALL' : shortName;
    setSelectedGroup(next);
    if (next !== 'ALL') onSelectGroupExternal?.(next);
  };

  const activeGroupInfo = selectedMep
    ? politicalGroups.find((g) => g.shortName === selectedMep.politicalGroup)
    : undefined;

  const aiInsight = useMemo(
    () =>
      selectedMep
        ? synthesizeMepAiInsight(selectedMep, mepDetail, activeGroupInfo, procedures)
        : null,
    [selectedMep, mepDetail, activeGroupInfo, procedures]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <EuFlagImg width={24} height={16} />
          <span style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
            European Parliament Hemicycle ({filteredMeps.length} / {meps.length} MEPs)
          </span>
        </div>
        <span style={{ fontSize: 11, color: '#64748B' }}>Click any seat or official party logo</span>
      </div>

      {/* Crisp White Hemicycle with Europe Elects Colors & Official Wikimedia Party Logos */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 10,
          padding: '10px 8px 6px',
        }}
      >
        <svg viewBox="0 0 600 348" style={{ width: '100%', height: 'auto', display: 'block' }}>
          {/* 720 Seat Dots */}
          {seats.map((s) => {
            const active = matchesFilter(s.mep);
            const isSelected = selectedMep?.id === s.mep.id;
            return (
              <circle
                key={s.mep.id}
                cx={s.x}
                cy={s.y}
                r={isSelected ? 5.6 : 3.25}
                fill={s.fill}
                fillOpacity={active ? (isSelected ? 1 : 0.96) : 0.14}
                stroke={isSelected ? '#003399' : s.stroke}
                strokeWidth={isSelected ? 2 : 0.4}
                style={{ cursor: 'pointer', transition: 'opacity 0.15s ease' }}
                onClick={() => {
                  setSelectedMep(s.mep);
                  onSelectGroupExternal?.(s.mep.politicalGroup);
                }}
              >
                <title>{`${s.mep.fullName} — ${s.mep.politicalGroup} (${s.mep.countryName})`}</title>
              </circle>
            );
          })}

          {/* Real Official Wikimedia Political Group Logo Cards around the outer arc */}
          {politicalGroups.map((g) => {
            const pos = OUTER_BADGE_POS[g.shortName];
            if (!pos) return null;
            const pal = EUROPE_ELECTS_COLORS[g.shortName] || EUROPE_ELECTS_COLORS.NI;
            const logoUrl = GROUP_LOGO_URL[g.shortName];
            const isSelected = selectedGroup === g.shortName;
            return (
              <g
                key={g.shortName}
                transform={`translate(${pos.x}, ${pos.y})`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleGroupClick(g.shortName)}
              >
                <rect
                  width={84}
                  height={48}
                  rx={6}
                  fill="#FFFFFF"
                  stroke={isSelected ? '#003399' : '#CBD5E1'}
                  strokeWidth={isSelected ? 2.4 : 1.1}
                  opacity={selectedGroup === 'ALL' || isSelected ? 1 : 0.42}
                />
                <rect x={0} y={0} width={6} height={48} rx={2} fill={pal.fill} />
                {logoUrl ? (
                  <image
                    href={logoUrl}
                    x={11}
                    y={5}
                    width={66}
                    height={23}
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <text x={45} y={20} textAnchor="middle" fill="#334155" fontSize={11} fontWeight={800}>
                    {g.shortName}
                  </text>
                )}
                <text
                  x={45}
                  y={42}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize={10.5}
                  fontWeight={800}
                  fontFamily="system-ui, sans-serif"
                >
                  {g.seats} seats
                </text>
              </g>
            );
          })}

          {/* Center Podium */}
          <text x={300} y={222} textAnchor="middle" fill="#0F172A" fontSize={24} fontWeight={800} fontFamily={DW_FONT}>
            {selectedGroup === 'ALL' ? `${meps.length}` : `${filteredMeps.length}`}
          </text>
          <text x={300} y={239} textAnchor="middle" fill="#64748B" fontSize={12} fontWeight={600}>
            {selectedGroup === 'ALL' ? 'seats' : `${selectedGroup} seats`}
          </text>
          <text x={300} y={264} textAnchor="middle" fill="#0F172A" fontSize={13.5} fontWeight={800}>
            European Parliament
          </text>
          <text x={300} y={280} textAnchor="middle" fill="#475569" fontSize={11}>
            10th Term · 2024–2029
          </text>
          <image href={`${LOGO_BASE}/eu_flag.svg`} x={282} y={291} width={36} height={24} />
        </svg>
      </div>

      {/* Selected MEP Card: Real Official Portrait + Client-Side AI Citizen Insight */}
      {selectedMep && aiInsight && (() => {
        const pal = EUROPE_ELECTS_COLORS[selectedMep.politicalGroup] || EUROPE_ELECTS_COLORS.NI;
        return (
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderLeft: `4px solid ${pal.fill}`,
              borderRadius: 8,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', fontFamily: DW_FONT }}>
              <PortraitAvatar
                name={selectedMep.fullName}
                directUrl={mepDetail?.photoUrl || selectedMep.photoUrl}
                apiUrl={apiUrl}
                size={56}
                accentColor={pal.fill}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: DW_COLORS.ink, letterSpacing: '-0.02em' }}>
                    {selectedMep.fullName}
                  </div>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexShrink: 0 }}>
                    {aiInsight.partyLoyaltyPct !== undefined && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 3,
                          background: '#F1F5F9',
                          border: `1px solid ${DW_COLORS.borderStrong}`,
                          color: '#334155',
                        }}
                      >
                        {aiInsight.partyLoyaltyPct}% {selectedMep.politicalGroup} aligned
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: 3,
                        background: pal.fill,
                        color: selectedMep.politicalGroup === 'Renew' ? '#0F172A' : '#FFFFFF',
                      }}
                    >
                      {selectedMep.politicalGroup}
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: DW_COLORS.inkMuted, marginTop: 3 }}>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectCountry?.(
                        mepDetail?.countryCode || selectedMep.countryCode,
                        mepDetail?.countryName || selectedMep.countryName
                      )
                    }
                    style={{
                      background: 'none',
                      border: 'none',
                      color: DW_COLORS.euBlue,
                      cursor: 'pointer',
                      padding: 0,
                      fontWeight: 700,
                      textDecoration: 'underline',
                      fontSize: 12,
                    }}
                  >
                    {mepDetail?.countryName || selectedMep.countryName}
                  </button>
                  {aiInsight.nationalParty ? ` · ${aiInsight.nationalParty}` : ''}
                  {mepDetail?.activeSinceYear ? ` · MEP since ${mepDetail.activeSinceYear}` : ''}
                </div>
              </div>
            </div>

            {/* Real Committee Appointments */}
            {aiInsight.committees.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontFamily: DW_FONT }}>
                {aiInsight.committees.map((c) => (
                  <span
                    key={`${c.code}-${c.role}`}
                    title={`${c.name} (${c.role})`}
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 3,
                      background: '#EFF4FB',
                      border: '1px solid #BFDBFE',
                      color: DW_COLORS.euBlue,
                    }}
                  >
                    {c.code} · {c.name} ({c.role})
                  </span>
                ))}
              </div>
            )}

            {/* Truly Individual Client-Side AI Citizen Insight */}
            <div
              style={{
                background: '#F8FAFC',
                borderLeft: `3px solid ${DW_COLORS.euBlue}`,
                padding: '10px 12px',
                fontFamily: DW_FONT,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: DW_COLORS.euBlue, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Individual AI Citizen Insight
                </span>
                <span style={{ fontSize: 10, color: DW_COLORS.inkSoft }}>
                  {loadingDetail
                    ? 'Loading personal EP + vote record…'
                    : mepDetail?.fetchedLive
                    ? 'Personal EP Committees + Individual Votes'
                    : 'Parliament Profile'}
                </span>
              </div>
              <div style={{ fontSize: 12.5, color: '#1E293B', lineHeight: 1.56 }}>{aiInsight.summary}</div>

              {/* THIS MEP's Individual Roll-Call Votes (Zero truncation, Zero group copy-paste) */}
              {aiInsight.individualVotes.length > 0 && (
                <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${DW_COLORS.border}` }}>
                  <div style={{ fontSize: 9.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: DW_COLORS.inkSoft, marginBottom: 6 }}>
                    Recent Individual Roll-Call Votes ({selectedMep.fullName})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {aiInsight.individualVotes.slice(0, 4).map((v) => {
                      const posColor =
                        v.position === 'FOR'
                          ? '#15803D'
                          : v.position === 'AGAINST'
                          ? '#B91C1C'
                          : '#64748B';
                      const posBg =
                        v.position === 'FOR'
                          ? '#ECFDF5'
                          : v.position === 'AGAINST'
                          ? '#FEF2F2'
                          : '#F1F5F9';
                      const posLabel =
                        v.position === 'FOR'
                          ? 'FOR'
                          : v.position === 'AGAINST'
                          ? 'AGAINST'
                          : v.position === 'ABSTENTION'
                          ? 'ABSTAIN'
                          : 'NO VOTE';
                      return (
                        <a
                          key={v.voteId}
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            textDecoration: 'none',
                            color: DW_COLORS.ink,
                            fontSize: 11.5,
                            lineHeight: 1.38,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 800,
                              padding: '2px 6px',
                              borderRadius: 3,
                              background: posBg,
                              color: posColor,
                              flexShrink: 0,
                              marginTop: 1,
                              minWidth: 54,
                              textAlign: 'center',
                            }}
                          >
                            {posLabel}
                          </span>
                          <span style={{ flex: 1 }}>
                            <span style={{ fontWeight: 600 }}>{cleanWordTruncate(v.title, 82)}</span>
                            <span style={{ color: DW_COLORS.inkSoft, fontSize: 10.5 }}> · {v.date}</span>
                            {v.brokeWithGroup && (
                              <span
                                style={{
                                  marginLeft: 6,
                                  fontSize: 9.5,
                                  fontWeight: 800,
                                  padding: '1px 5px',
                                  borderRadius: 3,
                                  background: '#FEF3C7',
                                  color: '#92400E',
                                }}
                              >
                                Broke with {selectedMep.politicalGroup}
                              </span>
                            )}
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Votes Against Own Party (Verified Dissent vs Own Political Group Majority) */}
              {aiInsight.individualVotes.length > 0 && (
                <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${DW_COLORS.border}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 9.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#92400E' }}>
                      Votes Against Own Party ({selectedMep.politicalGroup})
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: DW_COLORS.inkSoft }}>
                      {aiInsight.rebelVotes.length} dissent{aiInsight.rebelVotes.length === 1 ? '' : 's'} in last {aiInsight.individualVotes.length} main votes
                    </span>
                  </div>

                  {aiInsight.rebelVotes.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {aiInsight.rebelVotes.slice(0, 4).map((rv) => (
                        <a
                          key={`rebel-${rv.voteId}`}
                          href={rv.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                            padding: '6px 8px',
                            borderRadius: 4,
                            background: '#FFFBEB',
                            border: '1px solid #FDE68A',
                            textDecoration: 'none',
                            color: DW_COLORS.ink,
                            fontSize: 11.5,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 10, fontWeight: 800 }}>
                            <span style={{ color: rv.position === 'FOR' ? '#15803D' : '#B91C1C' }}>
                              MEP voted {rv.position}
                            </span>
                            <span style={{ color: '#94A3B8' }}>vs</span>
                            <span style={{ color: '#92400E' }}>
                              {selectedMep.politicalGroup} majority voted {rv.groupPosition}
                            </span>
                            <span style={{ color: DW_COLORS.inkSoft, fontWeight: 600 }}>· {rv.date}</span>
                          </div>
                          <span style={{ fontWeight: 600, lineHeight: 1.35 }}>
                            {cleanWordTruncate(rv.title, 86)} ↗
                          </span>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: 11, color: '#475569', background: '#FFFFFF', border: `1px solid ${DW_COLORS.border}`, borderRadius: 4, padding: '6px 8px' }}>
                      Voted in line with the <strong>{selectedMep.politicalGroup}</strong> majority across all {aiInsight.individualVotes.length} tracked main roll-call votes (no party dissent recorded).
                    </div>
                  )}
                </div>
              )}

              {/* Individual Plenary Speeches */}
              {aiInsight.recentSpeeches.length > 0 && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${DW_COLORS.border}` }}>
                  <div style={{ fontSize: 9.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: DW_COLORS.inkSoft, marginBottom: 4 }}>
                    Recent Strasbourg Speeches
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {aiInsight.recentSpeeches.slice(0, 2).map((sp, i) => (
                      <div key={i} style={{ fontSize: 11.5, color: '#334155', lineHeight: 1.4 }}>
                        <span style={{ color: DW_COLORS.inkSoft, fontWeight: 600 }}>{sp.date} · </span>
                        {cleanWordTruncate(sp.topic, 86)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {selectedMep.profileUrl && (
              <a
                href={selectedMep.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 11.5, color: '#003399', textDecoration: 'none', fontWeight: 600 }}
              >
                View Official European Parliament Record ↗
              </a>
            )}
          </div>
        );
      })()}

      {/* Filter Row */}
      <div style={{ display: 'flex', gap: 8 }}>
        {selectedGroup !== 'ALL' && (
          <button
            type="button"
            onClick={() => setSelectedGroup('ALL')}
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              padding: '6px 10px',
              borderRadius: 5,
              background: '#EFF4FB',
              border: '1px solid #BFDBFE',
              color: '#003399',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            ✕ {selectedGroup}
          </button>
        )}
        <select
          value={selectedCountry}
          onChange={(e) => setSelectedCountry(e.target.value)}
          style={{
            flex: 1,
            fontSize: 12,
            padding: '6px 9px',
            borderRadius: 6,
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #CBD5E1',
          }}
        >
          <option value="ALL">All 27 EU Countries</option>
          {countries.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search MEP by name..."
          style={{
            flex: 1,
            fontSize: 12,
            padding: '6px 9px',
            borderRadius: 6,
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #CBD5E1',
          }}
        />
      </div>

      {/* Scrollable Clean MEP List */}
      <div style={{ maxHeight: 170, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {filteredMeps.slice(0, 45).map((m) => {
          const pal = EUROPE_ELECTS_COLORS[m.politicalGroup] || EUROPE_ELECTS_COLORS.NI;
          const active = selectedMep?.id === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMep(m)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                textAlign: 'left',
                padding: '6px 10px',
                borderRadius: 6,
                background: active ? '#EFF4FB' : '#FFFFFF',
                border: active ? '1px solid #003399' : '1px solid #E2E8F0',
                color: '#0F172A',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {m.fullName}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <span style={{ fontSize: 10.5, color: '#64748B', fontFamily: 'monospace' }}>{m.countryCode}</span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 3,
                    background: pal.fill,
                    color: m.politicalGroup === 'Renew' ? '#0F172A' : '#FFFFFF',
                  }}
                >
                  {m.politicalGroup}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
