import React, { useMemo, useState } from 'react';
import { MepMember, PoliticalGroupInfo } from '../types';
import { EuFlagSvg } from './EuBranding';

interface Props {
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  onSelectGroupExternal?: (groupShortName: string) => void;
  onSelectCountry?: (iso3: string, name: string) => void;
}

// Left-to-right European Parliament spectrum matching Europe Elects + Official EP 2024-2029
const SPECTRUM_ORDER = ['The Left', 'Greens/EFA', 'S&D', 'Renew', 'EPP', 'ECR', 'PfE', 'ESN', 'NI'];

// Europe Elects high-contrast vibrant palette
const EUROPE_ELECTS_COLORS: Record<string, { fill: string; stroke: string; badgeBg: string; badgeText: string; emblem: string }> = {
  'The Left': { fill: '#991B1B', stroke: '#7F1D1D', badgeBg: '#FFFFFF', badgeText: '#991B1B', emblem: '★' },
  'Greens/EFA': { fill: '#16A34A', stroke: '#15803D', badgeBg: '#16A34A', badgeText: '#FFFFFF', emblem: '✿' },
  'S&D': { fill: '#EF4444', stroke: '#DC2626', badgeBg: '#DC2626', badgeText: '#FFFFFF', emblem: 'S&D' },
  Renew: { fill: '#FACC15', stroke: '#CA8A04', badgeBg: '#0284C7', badgeText: '#FFFFFF', emblem: 'renew' },
  EPP: { fill: '#38BDF8', stroke: '#0284C7', badgeBg: '#0369A1', badgeText: '#FFFFFF', emblem: 'epp' },
  ECR: { fill: '#1D4ED8', stroke: '#1E3A8A', badgeBg: '#1D4ED8', badgeText: '#FFFFFF', emblem: 'ECR' },
  PfE: { fill: '#18181B', stroke: '#3F3F46', badgeBg: '#1E1B4B', badgeText: '#FFFFFF', emblem: 'PfE' },
  ESN: { fill: '#52525B', stroke: '#27272A', badgeBg: '#334155', badgeText: '#FFFFFF', emblem: 'ESN' },
  NI: { fill: '#9CA3AF', stroke: '#6B7280', badgeBg: '#64748B', badgeText: '#FFFFFF', emblem: 'NI' },
};

// Official EP-style outer badge anchor positions around the hemicycle (x, y in 600x345 viewBox)
const OUTER_BADGE_POS: Record<string, { x: number; y: number }> = {
  'The Left': { x: 14, y: 244 },
  'Greens/EFA': { x: 24, y: 112 },
  'S&D': { x: 14, y: 178 },
  Renew: { x: 94, y: 22 },
  EPP: { x: 410, y: 18 },
  ECR: { x: 500, y: 92 },
  PfE: { x: 506, y: 164 },
  ESN: { x: 506, y: 230 },
  NI: { x: 432, y: 288 },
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
  onSelectGroupExternal,
  onSelectCountry,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [selectedMep, setSelectedMep] = useState<MepMember | null>(null);
  const [search, setSearch] = useState<string>('');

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

  // Spacious 12-row hemicycle with clear inter-seat gaps & group aisle breathing room
  const seats = useMemo<SeatPoint[]>(() => {
    const total = orderedMeps.length;
    if (total === 0) return [];
    const rows = 12;
    const innerR = 86;
    const outerR = 205;
    const cx = 300;
    const cy = 274;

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
        // Leave slight clean angle margin at bottom edges (0.04 to PI - 0.04)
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
    if (next !== 'ALL') {
      onSelectGroupExternal?.(next);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <EuFlagSvg width={22} height={15} />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#F8FAFC' }}>
            European Parliament Hemicycle ({filteredMeps.length} / {meps.length} MEPs)
          </span>
        </div>
        <span style={{ fontSize: 10, color: '#94A3B8', fontFamily: 'monospace' }}>
          Click any seat or party logo
        </span>
      </div>

      {/* Crisp Light-Card Hemicycle Stage (Europe Elects vibrant dots + Official EP 2024-2029 outer party logos) */}
      <div
        style={{
          background: '#F8FAFC',
          border: '1px solid #CBD5E1',
          borderRadius: 10,
          padding: '8px 6px 6px',
        }}
      >
        <svg viewBox="0 0 600 342" style={{ width: '100%', height: 'auto', display: 'block' }}>
          {/* 720 Spacious Seat Dots */}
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
                stroke={isSelected ? '#0F172A' : s.stroke}
                strokeWidth={isSelected ? 1.8 : 0.45}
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

          {/* Official EP-Style Clickable Party Logo Badges Around the Outer Arc */}
          {politicalGroups.map((g) => {
            const pos = OUTER_BADGE_POS[g.shortName];
            if (!pos) return null;
            const pal = EUROPE_ELECTS_COLORS[g.shortName] || EUROPE_ELECTS_COLORS.NI;
            const isSelected = selectedGroup === g.shortName;
            return (
              <g
                key={g.shortName}
                transform={`translate(${pos.x}, ${pos.y})`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleGroupClick(g.shortName)}
              >
                <rect
                  width={80}
                  height={44}
                  rx={6}
                  fill={pal.badgeBg}
                  stroke={isSelected ? '#0F172A' : pal.fill}
                  strokeWidth={isSelected ? 2.6 : 1.5}
                  opacity={selectedGroup === 'ALL' || isSelected ? 1 : 0.42}
                />
                {/* Left color bar accent */}
                <rect x={0} y={0} width={7} height={44} rx={2} fill={pal.fill} />
                <text
                  x={44}
                  y={19}
                  textAnchor="middle"
                  fill={pal.badgeText}
                  fontSize={14}
                  fontWeight={800}
                  fontFamily="system-ui, sans-serif"
                >
                  {g.seats}
                </text>
                <text
                  x={44}
                  y={35}
                  textAnchor="middle"
                  fill={pal.badgeText}
                  fontSize={9.5}
                  fontWeight={700}
                  fontFamily="system-ui, sans-serif"
                >
                  {g.shortName}
                </text>
              </g>
            );
          })}

          {/* Center Podium: Seat Count + 10th Parliament + EU Flag Emblem */}
          <text
            x={300}
            y={224}
            textAnchor="middle"
            fill="#0F172A"
            fontSize={22}
            fontWeight={800}
            fontFamily="Georgia, serif"
          >
            {selectedGroup === 'ALL' ? `${meps.length}` : `${filteredMeps.length}`}
          </text>
          <text
            x={300}
            y={241}
            textAnchor="middle"
            fill="#475569"
            fontSize={12}
            fontWeight={600}
          >
            {selectedGroup === 'ALL' ? 'seats' : `${selectedGroup} seats`}
          </text>
          <text
            x={300}
            y={266}
            textAnchor="middle"
            fill="#0F172A"
            fontSize={13.5}
            fontWeight={800}
          >
            European Parliament
          </text>
          <text
            x={300}
            y={282}
            textAnchor="middle"
            fill="#334155"
            fontSize={11}
            fontWeight={600}
          >
            10th Term · 2024–2029
          </text>
          {/* Mini Official EU Flag inside SVG center podium */}
          <g transform="translate(282, 292)">
            <rect width="36" height="24" rx="2" fill="#003399" />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (-Math.PI / 2) + (i * 2 * Math.PI) / 12;
              return (
                <circle
                  key={i}
                  cx={18 + 7.2 * Math.cos(a)}
                  cy={12 + 7.2 * Math.sin(a)}
                  r={1.15}
                  fill="#FFCC00"
                />
              );
            })}
          </g>
        </svg>
      </div>

      {/* Selected MEP Card WITH Short Biography & Official EP Link */}
      {selectedMep && (() => {
        const pal = EUROPE_ELECTS_COLORS[selectedMep.politicalGroup] || EUROPE_ELECTS_COLORS.NI;
        return (
          <div
            style={{
              background: '#141A24',
              border: `1px solid ${pal.fill}`,
              borderLeft: `4px solid ${pal.fill}`,
              borderRadius: 7,
              padding: '10px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#F8FAFC' }}>{selectedMep.fullName}</div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: 4,
                  background: pal.fill,
                  color: selectedMep.politicalGroup === 'Renew' ? '#0F172A' : '#FFFFFF',
                }}
              >
                {selectedMep.politicalGroup}
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: '#CBD5E1' }}>
              Country:{' '}
              <button
                type="button"
                onClick={() => onSelectCountry?.(selectedMep.countryCode, selectedMep.countryName)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#60A5FA',
                  cursor: 'pointer',
                  padding: 0,
                  textDecoration: 'underline',
                  fontSize: 11.5,
                }}
              >
                {selectedMep.countryName} ({selectedMep.countryCode})
              </button>
              {selectedMep.committee ? ` · Committee: ${selectedMep.committee}` : ''}
            </div>
            {selectedMep.bio && (
              <div style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.48 }}>
                {selectedMep.bio}
              </div>
            )}
            {selectedMep.profileUrl && (
              <a
                href={selectedMep.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 10.5, color: '#60A5FA', textDecoration: 'none', fontWeight: 600 }}
              >
                Open Official European Parliament Profile ↗
              </a>
            )}
          </div>
        );
      })()}

      {/* Country Filter + Search + Reset Group */}
      <div style={{ display: 'flex', gap: 6 }}>
        {selectedGroup !== 'ALL' && (
          <button
            type="button"
            onClick={() => setSelectedGroup('ALL')}
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '5px 9px',
              borderRadius: 5,
              background: '#1E293B',
              border: '1px solid #475569',
              color: '#F8FAFC',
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
            fontSize: 11.5,
            padding: '5px 8px',
            borderRadius: 5,
            background: '#0E131B',
            color: '#E2E8F0',
            border: '1px solid #334155',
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
            fontSize: 11.5,
            padding: '5px 8px',
            borderRadius: 5,
            background: '#0E131B',
            color: '#E2E8F0',
            border: '1px solid #334155',
          }}
        />
      </div>

      {/* Scrollable Compact MEP List */}
      <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {filteredMeps.slice(0, 45).map((m) => {
          const pal = EUROPE_ELECTS_COLORS[m.politicalGroup] || EUROPE_ELECTS_COLORS.NI;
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
                padding: '5px 9px',
                borderRadius: 5,
                background: selectedMep?.id === m.id ? '#1A2436' : '#0E131B',
                border: '1px solid #263042',
                color: '#E2E8F0',
                cursor: 'pointer',
                fontSize: 11.5,
              }}
            >
              <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {m.fullName}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <span style={{ fontSize: 10, color: '#94A3B8', fontFamily: 'monospace' }}>{m.countryCode}</span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 800,
                    padding: '1px 6px',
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
