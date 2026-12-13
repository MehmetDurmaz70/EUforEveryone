import React, { useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
// @ts-ignore - world-atlas ships plain JSON TopoJSON
import worldAtlas from 'world-atlas/countries-110m.json';
import { BY_NUMERIC_ID, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import { EuInstitution, EuNewsItem, InstitutionId } from '../types';

interface Props {
  width: number;
  height: number;
  news: EuNewsItem[];
  institutions: EuInstitution[];
  viewMode: 'europe' | 'world';
  selectedCountryIso3?: string;
  selectedInstitutionId?: InstitutionId;
  pulseCountryIso3?: string;
  showPulseRings: boolean;
  onSelectCountry: (iso3: string, name: string) => void;
  onSelectInstitution: (id: InstitutionId) => void;
  onViewModeChange: (mode: 'europe' | 'world') => void;
}

interface HoverState {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  badges: Array<{ label: string; color: string }>;
}

// Slight visual offsets for Brussels institutions so Commission & Council pins never overlap
const INSTITUTION_OFFSETS: Record<InstitutionId, [number, number]> = {
  commission: [-7, -5],
  council: [8, 5],
  parliament: [0, 0],
  ecb: [0, 0],
};

export const WorldMapCanvas: React.FC<Props> = ({
  width,
  height,
  news,
  institutions,
  viewMode,
  selectedCountryIso3,
  selectedInstitutionId,
  pulseCountryIso3,
  showPulseRings,
  onSelectCountry,
  onSelectInstitution,
  onViewModeChange,
}) => {
  const [zoomFactor, setZoomFactor] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<[number, number]>([0, 0]);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [hover, setHover] = useState<HoverState | null>(null);

  const geoFeatures = useMemo(() => {
    const fc: any = feature(worldAtlas as any, (worldAtlas as any).objects.countries);
    return (fc?.features || []).filter((f: any) => String(f.id) !== '010'); // exclude Antarctica for cleaner focus
  }, []);

  // Build per-country institutional activity map
  const countryStats = useMemo(() => {
    const map = new Map<string, { count: number; institutions: Set<InstitutionId> }>();
    for (const item of news) {
      for (const iso3 of item.countries) {
        if (!map.has(iso3)) {
          map.set(iso3, { count: 0, institutions: new Set() });
        }
        const entry = map.get(iso3)!;
        entry.count++;
        entry.institutions.add(item.institution);
      }
    }
    return map;
  }, [news]);

  // Compute Natural Earth projection tailored to Europe Focus or World View
  const { projection, pathGen } = useMemo(() => {
    const baseScale =
      viewMode === 'europe'
        ? Math.min(width, height) * 1.18 * zoomFactor
        : Math.min(width / 5.4, height / 2.9) * zoomFactor;

    const center: [number, number] = viewMode === 'europe' ? [12, 50.5] : [12, 18];
    const proj = geoNaturalEarth1()
      .center(center)
      .scale(baseScale)
      .translate([width / 2 + panOffset[0], height / 2 + panOffset[1]]);

    return { projection: proj, pathGen: geoPath(proj) };
  }, [width, height, viewMode, zoomFactor, panOffset]);

  const resetCamera = (nextMode: 'europe' | 'world') => {
    setZoomFactor(1);
    setPanOffset([0, 0]);
    onViewModeChange(nextMode);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.16 : 0.86;
    setZoomFactor((z) => Math.max(0.75, Math.min(5, Number((z * delta).toFixed(2)))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).dataset?.interactive === 'pin') return;
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: panOffset[0], panY: panOffset[1] };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragging && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setPanOffset([dragStartRef.current.panX + dx, dragStartRef.current.panY + dy]);
    }
  };

  const handleMouseUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const getCountryFill = (numericId: string) => {
    const meta = BY_NUMERIC_ID.get(numericId);
    const iso3 = meta?.iso3;
    if (iso3 && iso3 === selectedCountryIso3) {
      return '#F4C430';
    }
    const stat = iso3 ? countryStats.get(iso3) : undefined;
    if (stat && stat.count > 0) {
      const instCount = stat.institutions.size;
      if (instCount >= 3) return '#F59E0B'; // 3+ EU institutions overlapping hotspot
      if (instCount === 2) return '#06B6D4'; // 2 institutions overlapping
      const onlyInst = Array.from(stat.institutions)[0];
      return INSTITUTION_COLORS[onlyInst] || '#3B82F6';
    }
    if (meta?.isEuMember) {
      return '#1C3054'; // Subtle EU-27 deep blue base
    }
    return '#131C2B';
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'radial-gradient(circle at 42% 38%, #0F1C33 0%, #090E19 72%, #060911 100%)',
        cursor: dragging ? 'grabbing' : 'grab',
        userSelect: 'none',
      }}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        handleMouseUp();
        setHover(null);
      }}
    >
      <style>{`
        @keyframes eupulse-ping {
          0% { r: 6; opacity: 0.9; }
          100% { r: 22; opacity: 0; }
        }
        .eupulse-ring {
          animation: eupulse-ping 2.2s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
      `}</style>

      <svg width={width} height={height} style={{ display: 'block' }}>
        {/* Subtle graticule lines */}
        <defs>
          <filter id="eu-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Countries layer */}
        <g>
          {geoFeatures.map((feat: any, idx: number) => {
            const numericId = String(feat.id || '').padStart(3, '0');
            const meta = BY_NUMERIC_ID.get(numericId);
            const iso3 = meta?.iso3;
            const countryName = meta?.name || feat.properties?.name || 'Territory';
            const stat = iso3 ? countryStats.get(iso3) : undefined;
            const d = pathGen(feat) || '';
            const isSelected = Boolean(iso3 && iso3 === selectedCountryIso3);

            return (
              <path
                key={numericId || idx}
                d={d}
                fill={getCountryFill(numericId)}
                fillOpacity={stat && stat.count > 0 ? (isSelected ? 0.96 : 0.8) : 0.92}
                stroke={isSelected ? '#FFFFFF' : meta?.isEuMember ? '#334E7D' : '#1F2D45'}
                strokeWidth={isSelected ? 1.5 : meta?.isEuMember ? 0.75 : 0.45}
                style={{
                  transition: 'fill 0.2s ease, fill-opacity 0.2s ease',
                  cursor: iso3 ? 'pointer' : 'default',
                }}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  const badges: Array<{ label: string; color: string }> = [];
                  if (meta?.isEuMember) badges.push({ label: 'EU-27', color: '#3B82F6' });
                  if (stat) {
                    Array.from(stat.institutions).forEach((inst) => {
                      badges.push({
                        label: INSTITUTION_LABELS[inst] || inst,
                        color: INSTITUTION_COLORS[inst] || '#60A5FA',
                      });
                    });
                  }
                  setHover({
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                    title: countryName,
                    subtitle: stat
                      ? `${stat.count} EU bulletin${stat.count > 1 ? 's' : ''} • ${stat.institutions.size} institution${stat.institutions.size > 1 ? 's' : ''}`
                      : meta?.isEuMember
                      ? 'EU Member State — Click to inspect'
                      : 'Click to inspect EU relations',
                    badges,
                  });
                }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  setHover((prev) =>
                    prev ? { ...prev, x: e.clientX - rect.left, y: e.clientY - rect.top } : null
                  );
                }}
                onMouseLeave={() => setHover(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (iso3) {
                    onSelectCountry(iso3, countryName);
                  }
                }}
              />
            );
          })}
        </g>

        {/* Pulse rings for multi-institution overlap hotspots & live WebSocket pulse */}
        {showPulseRings && (
          <g pointerEvents="none">
            {geoFeatures.map((feat: any) => {
              const numericId = String(feat.id || '').padStart(3, '0');
              const meta = BY_NUMERIC_ID.get(numericId);
              if (!meta) return null;
              const stat = countryStats.get(meta.iso3);
              const isWsPulse = meta.iso3 === pulseCountryIso3;
              if (!isWsPulse && (!stat || stat.institutions.size < 2)) return null;
              const centroid = pathGen.centroid(feat);
              if (!centroid || isNaN(centroid[0]) || isNaN(centroid[1])) return null;
              return (
                <g key={`pulse-${meta.iso3}`} transform={`translate(${centroid[0]}, ${centroid[1]})`}>
                  <circle
                    className="eupulse-ring"
                    r={6}
                    fill="none"
                    stroke={isWsPulse ? '#F4C430' : '#06B6D4'}
                    strokeWidth={1.6}
                  />
                  <circle r={3} fill={isWsPulse ? '#F4C430' : '#06B6D4'} />
                </g>
              );
            })}
          </g>
        )}

        {/* 4 Clickable EU Institution City Pins (Brussels, Strasbourg, Frankfurt) */}
        <g>
          {institutions.map((inst) => {
            const pt = projection(inst.coordinates);
            if (!pt || isNaN(pt[0]) || isNaN(pt[1])) return null;
            const offset = INSTITUTION_OFFSETS[inst.id] || [0, 0];
            const cx = pt[0] + offset[0];
            const cy = pt[1] + offset[1];
            const isSelected = selectedInstitutionId === inst.id;

            return (
              <g
                key={inst.id}
                transform={`translate(${cx}, ${cy})`}
                style={{ cursor: 'pointer' }}
                data-interactive="pin"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectInstitution(inst.id);
                }}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  setHover({
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                    title: `${inst.name} (${inst.city})`,
                    subtitle:
                      inst.id === 'parliament'
                        ? 'Click to open 720-seat Hemicycle & MEPs'
                        : `Click to inspect ${inst.memberCount} members & decisions`,
                    badges: [{ label: inst.shortName, color: inst.color }],
                  });
                }}
                onMouseLeave={() => setHover(null)}
              >
                {isSelected && (
                  <circle r={13} fill={inst.color} fillOpacity={0.28} stroke={inst.color} strokeWidth={1.5} />
                )}
                <circle
                  r={isSelected ? 7.5 : 6.2}
                  fill={inst.color}
                  stroke="#FFFFFF"
                  strokeWidth={1.8}
                  filter="url(#eu-glow)"
                />
                <text
                  y={-10}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize={10}
                  fontWeight={700}
                  style={{
                    paintOrder: 'stroke',
                    stroke: '#060911',
                    strokeWidth: 3,
                    letterSpacing: '0.03em',
                    pointerEvents: 'none',
                  }}
                >
                  {inst.shortName}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* MarineTraffic-style floating camera controls (Bottom Right of Map) */}
      <div
        style={{
          position: 'absolute',
          left: 14,
          bottom: 48,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          zIndex: 5,
        }}
      >
        <div
          style={{
            display: 'flex',
            background: 'rgba(11, 18, 32, 0.88)',
            border: '1px solid rgba(148, 163, 184, 0.22)',
            borderRadius: 8,
            overflow: 'hidden',
            backdropFilter: 'blur(8px)',
          }}
        >
          <button
            type="button"
            onClick={() => resetCamera('europe')}
            style={{
              padding: '5px 10px',
              fontSize: 11,
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              background: viewMode === 'europe' ? '#3B82F6' : 'transparent',
              color: viewMode === 'europe' ? '#FFF' : '#CBD5E1',
            }}
          >
            Europe Focus
          </button>
          <button
            type="button"
            onClick={() => resetCamera('world')}
            style={{
              padding: '5px 10px',
              fontSize: 11,
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              background: viewMode === 'world' ? '#3B82F6' : 'transparent',
              color: viewMode === 'world' ? '#FFF' : '#CBD5E1',
            }}
          >
            World View
          </button>
        </div>

        <div style={{ display: 'flex', gap: 4 }}>
          {[
            { label: '+', action: () => setZoomFactor((z) => Math.min(5, Number((z * 1.25).toFixed(2)))) },
            { label: '−', action: () => setZoomFactor((z) => Math.max(0.75, Number((z * 0.8).toFixed(2)))) },
            { label: 'Reset', action: () => resetCamera(viewMode) },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              style={{
                padding: '4px 9px',
                fontSize: 11,
                fontWeight: 600,
                background: 'rgba(11, 18, 32, 0.88)',
                border: '1px solid rgba(148, 163, 184, 0.22)',
                borderRadius: 6,
                color: '#E2E8F0',
                cursor: 'pointer',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Legend (Bottom Left above signature) */}
      <div
        style={{
          position: 'absolute',
          left: 14,
          bottom: 118,
          background: 'rgba(11, 18, 32, 0.82)',
          border: '1px solid rgba(148, 163, 184, 0.18)',
          borderRadius: 8,
          padding: '6px 10px',
          fontSize: 10,
          color: '#CBD5E1',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          backdropFilter: 'blur(6px)',
          pointerEvents: 'none',
        }}
      >
        <div style={{ fontWeight: 700, color: '#94A3B8', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          Activity Overlap
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#F59E0B', display: 'inline-block' }} />
          <span>3+ EU Institutions</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#06B6D4', display: 'inline-block' }} />
          <span>2 EU Institutions</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#3B82F6', display: 'inline-block' }} />
          <span>1 EU Institution</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#1C3054', border: '1px solid #334E7D', display: 'inline-block' }} />
          <span>EU-27 Member</span>
        </div>
      </div>

      {/* Floating MarineTraffic-style hover tooltip */}
      {hover && (
        <div
          style={{
            position: 'absolute',
            left: Math.min(width - 230, hover.x + 14),
            top: Math.max(12, hover.y - 12),
            width: 215,
            background: 'rgba(9, 14, 25, 0.94)',
            border: '1px solid rgba(148, 163, 184, 0.3)',
            borderRadius: 8,
            padding: '8px 10px',
            pointerEvents: 'none',
            zIndex: 20,
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#F8FAFC' }}>{hover.title}</div>
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{hover.subtitle}</div>
          {hover.badges.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
              {hover.badges.map((b, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 4,
                    background: `${b.color}28`,
                    color: b.color,
                    border: `1px solid ${b.color}66`,
                  }}
                >
                  {b.label}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
