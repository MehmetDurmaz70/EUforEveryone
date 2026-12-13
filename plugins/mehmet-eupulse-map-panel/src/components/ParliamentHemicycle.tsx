import React, { useMemo, useState } from 'react';
import { MepMember, PoliticalGroupInfo } from '../types';

interface Props {
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  onSelectCountry?: (iso3: string, name: string) => void;
}

// Left-to-right European Parliament political spectrum order
const SPECTRUM_ORDER = ['The Left', 'Greens/EFA', 'S&D', 'Renew', 'EPP', 'ECR', 'PfE', 'ESN', 'NI'];

interface SeatPoint {
  x: number;
  y: number;
  mep: MepMember;
  color: string;
}

export const ParliamentHemicycle: React.FC<Props> = ({ meps, politicalGroups, onSelectCountry }) => {
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [selectedMep, setSelectedMep] = useState<MepMember | null>(null);
  const [search, setSearch] = useState<string>('');

  const groupColorMap = useMemo(
    () => new Map(politicalGroups.map((g) => [g.shortName, g.color])),
    [politicalGroups]
  );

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

  // Compute semi-circular SVG seat coordinates across 11 concentric rows (like Strasbourg Hemicycle)
  const seats = useMemo<SeatPoint[]>(() => {
    const total = orderedMeps.length;
    if (total === 0) return [];
    const rows = 11;
    const innerR = 54;
    const outerR = 148;
    const cx = 170;
    const cy = 162;

    // Distribute seats proportional to arc radius
    const radii = Array.from({ length: rows }, (_, i) => innerR + ((outerR - innerR) * i) / (rows - 1));
    const rSum = radii.reduce((a, b) => a + b, 0);
    const rowCounts = radii.map((r) => Math.max(1, Math.round((r / rSum) * total)));
    let diff = total - rowCounts.reduce((a, b) => a + b, 0);
    for (let i = rows - 1; diff !== 0 && i >= 0; i--) {
      rowCounts[i] += diff > 0 ? 1 : -1;
      diff += diff > 0 ? -1 : 1;
    }

    // Generate all (angle, radius) slots and sort by angle left->right so each political group forms clean wedges!
    const slots: Array<{ angle: number; r: number }> = [];
    for (let row = 0; row < rows; row++) {
      const count = rowCounts[row];
      const r = radii[row];
      for (let j = 0; j < count; j++) {
        // Angle from PI (left) to 0 (right)
        const angle = Math.PI - (j / Math.max(1, count - 1)) * Math.PI;
        slots.push({ angle, r });
      }
    }

    slots.sort((a, b) => b.angle - a.angle || a.r - b.r);

    return orderedMeps.slice(0, slots.length).map((mep, idx) => {
      const slot = slots[idx];
      return {
        x: cx + slot.r * Math.cos(slot.angle),
        y: cy - slot.r * Math.sin(slot.angle),
        mep,
        color: groupColorMap.get(mep.politicalGroup) || '#94A3B8',
      };
    });
  }, [orderedMeps, groupColorMap]);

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

  const filteredMeps = useMemo(() => orderedMeps.filter(matchesFilter), [orderedMeps, selectedGroup, selectedCountry, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#E2E8F0' }}>
          Strasbourg Hemicycle ({filteredMeps.length} / {meps.length} MEPs)
        </div>
        <span style={{ fontSize: 10, color: '#94A3B8', fontFamily: 'monospace' }}>
          Click any seat
        </span>
      </div>

      {/* Semi-circular SVG Hemicycle */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: 10,
          padding: '8px 6px 4px',
        }}
      >
        <svg viewBox="0 0 340 176" style={{ width: '100%', height: 'auto', display: 'block' }}>
          {seats.map((s) => {
            const active = matchesFilter(s.mep);
            const isSelected = selectedMep?.id === s.mep.id;
            return (
              <circle
                key={s.mep.id}
                cx={s.x}
                cy={s.y}
                r={isSelected ? 4.4 : 2.35}
                fill={s.color}
                fillOpacity={active ? (isSelected ? 1 : 0.92) : 0.14}
                stroke={isSelected ? '#FFFFFF' : 'none'}
                strokeWidth={isSelected ? 1.4 : 0}
                style={{ cursor: 'pointer', transition: 'opacity 0.15s ease' }}
                onClick={() => setSelectedMep(s.mep)}
              >
                <title>{`${s.mep.fullName} (${s.mep.politicalGroup} • ${s.mep.countryName})`}</title>
              </circle>
            );
          })}
          {/* Center podium indicator */}
          <text
            x={170}
            y={152}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize={10}
            fontFamily="monospace"
          >
            {selectedGroup === 'ALL' ? `${meps.length} SEATS` : `${selectedGroup}: ${filteredMeps.length}`}
          </text>
          <text x={170} y={166} textAnchor="middle" fill="#64748B" fontSize={8.5}>
            10th European Parliament
          </text>
        </svg>
      </div>

      {/* Selected Seat Card */}
      {selectedMep && (
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.85)',
            border: `1px solid ${groupColorMap.get(selectedMep.politicalGroup) || '#3B82F6'}`,
            borderRadius: 8,
            padding: '8px 10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#F8FAFC' }}>{selectedMep.fullName}</div>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: 4,
                background: `${groupColorMap.get(selectedMep.politicalGroup) || '#3B82F6'}30`,
                color: groupColorMap.get(selectedMep.politicalGroup) || '#60A5FA',
              }}
            >
              {selectedMep.politicalGroup}
            </span>
          </div>
          <div style={{ fontSize: 11, color: '#CBD5E1', marginTop: 3 }}>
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
                fontSize: 11,
              }}
            >
              {selectedMep.countryName} ({selectedMep.countryCode})
            </button>
            {selectedMep.committee ? ` • Committee: ${selectedMep.committee}` : ''}
          </div>
          {selectedMep.role && (
            <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>{selectedMep.role}</div>
          )}
        </div>
      )}

      {/* Political Group Filter Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        <button
          type="button"
          onClick={() => setSelectedGroup('ALL')}
          style={{
            fontSize: 10,
            fontWeight: 700,
            padding: '3px 7px',
            borderRadius: 5,
            cursor: 'pointer',
            border: '1px solid rgba(148,163,184,0.28)',
            background: selectedGroup === 'ALL' ? '#3B82F6' : 'rgba(15,23,42,0.7)',
            color: '#F8FAFC',
          }}
        >
          All ({meps.length})
        </button>
        {politicalGroups.map((g) => (
          <button
            key={g.shortName}
            type="button"
            onClick={() => setSelectedGroup(selectedGroup === g.shortName ? 'ALL' : g.shortName)}
            title={`${g.fullName} — ${g.ideology}`}
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '3px 7px',
              borderRadius: 5,
              cursor: 'pointer',
              border: `1px solid ${g.color}88`,
              background: selectedGroup === g.shortName ? g.color : `${g.color}22`,
              color: selectedGroup === g.shortName ? '#FFF' : '#E2E8F0',
            }}
          >
            {g.shortName} ({g.seats})
          </button>
        ))}
      </div>

      {/* Country Filter + Search */}
      <div style={{ display: 'flex', gap: 6 }}>
        <select
          value={selectedCountry}
          onChange={(e) => setSelectedCountry(e.target.value)}
          style={{
            flex: 1,
            fontSize: 11,
            padding: '5px 7px',
            borderRadius: 6,
            background: '#0F172A',
            color: '#E2E8F0',
            border: '1px solid rgba(148,163,184,0.25)',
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
          placeholder="Search MEP..."
          style={{
            flex: 1,
            fontSize: 11,
            padding: '5px 8px',
            borderRadius: 6,
            background: '#0F172A',
            color: '#E2E8F0',
            border: '1px solid rgba(148,163,184,0.25)',
          }}
        />
      </div>

      {/* Scrollable Compact MEP List */}
      <div
        style={{
          maxHeight: 155,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          paddingRight: 2,
        }}
      >
        {filteredMeps.slice(0, 40).map((m) => {
          const color = groupColorMap.get(m.politicalGroup) || '#94A3B8';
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
                padding: '5px 8px',
                borderRadius: 6,
                background: selectedMep?.id === m.id ? 'rgba(59,130,246,0.2)' : 'rgba(15,23,42,0.55)',
                border: '1px solid rgba(148,163,184,0.14)',
                color: '#E2E8F0',
                cursor: 'pointer',
                fontSize: 11,
              }}
            >
              <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {m.fullName}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                <span style={{ fontSize: 10, color: '#94A3B8' }}>{m.countryCode}</span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 4,
                    background: `${color}28`,
                    color,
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
