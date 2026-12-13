import React, { useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
// @ts-ignore - world-atlas ships plain JSON TopoJSON
import worldAtlas from 'world-atlas/countries-110m.json';
import { BY_NUMERIC_ID, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import { EuInstitution, EuNewsItem, InstitutionId, MapCameraPreset } from '../types';

interface Props {
  width: number;
  height: number;
  news: EuNewsItem[];
  institutions: EuInstitution[];
  cameraPreset: MapCameraPreset;
  selectedCountryIso3?: string;
  selectedInstitutionId?: InstitutionId;
  pulseCountryIso3?: string;
  showPulseRings: boolean;
  onSelectCountry: (iso3: string, name: string) => void;
  onSelectInstitution: (id: InstitutionId) => void;
  onCameraPresetChange: (preset: MapCameraPreset) => void;
}

interface HoverState {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  badges: Array<{ label: string; color: string }>;
}

const INSTITUTION_OFFSETS: Record<InstitutionId, [number, number]> = {
  commission: [-7, -5],
  council: [8, 5],
  parliament: [0, 0],
  ecb: [0, 0],
};

const CAMERA_CONFIG: Record<MapCameraPreset, { label: string; center: [number, number]; scaleMult: number }> = {
  world: { label: 'World', center: [14, 14], scaleMult: 0.2 },
  europe: { label: 'Europe', center: [12, 50.5], scaleMult: 1.15 },
  africa: { label: 'Africa', center: [20, 2], scaleMult: 0.62 },
  mena: { label: 'MENA', center: [32, 27], scaleMult: 0.95 },
  asia: { label: 'Asia', center: [92, 24], scaleMult: 0.52 },
  americas: { label: 'Americas', center: [-72, 10], scaleMult: 0.42 },
};

export const WorldMapCanvas: React.FC<Props> = ({
  width,
  height,
  news,
  institutions,
  cameraPreset,
  selectedCountryIso3,
  selectedInstitutionId,
  pulseCountryIso3,
  showPulseRings,
  onSelectCountry,
  onSelectInstitution,
  onCameraPresetChange,
}) => {
  const [zoomFactor, setZoomFactor] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<[number, number]>([0, 0]);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [hover, setHover] = useState<HoverState | null>(null);

  const geoFeatures = useMemo(() => {
    const fc: any = feature(worldAtlas as any, (worldAtlas as any).objects.countries);
    return (fc?.features || []).filter((f: any) => String(f.id) !== '010');
  }, []);

  const countryStats = useMemo(() => {
    const map = new Map<string, { count: number; institutions: Set<InstitutionId> }>();
    for (const item of news) {
      for (const iso3 of item.countries) {
        if (!map.has(iso3)) map.set(iso3, { count: 0, institutions: new Set() });
        const entry = map.get(iso3)!;
        entry.count++;
        entry.institutions.add(item.institution);
      }
    }
    return map;
  }, [news]);

  const { projection, pathGen } = useMemo(() => {
    const cfg = CAMERA_CONFIG[cameraPreset] || CAMERA_CONFIG.world;
    const baseScale =
      cameraPreset === 'world'
        ? Math.min(width / 5.2, height / 2.7) * zoomFactor
        : Math.min(width, height) * cfg.scaleMult * zoomFactor;

    const proj = geoNaturalEarth1()
      .center(cfg.center)
      .scale(baseScale)
      .translate([width / 2 + panOffset[0], height / 2 + panOffset[1]]);

    return { projection: proj, pathGen: geoPath(proj) };
  }, [width, height, cameraPreset, zoomFactor, panOffset]);

  const switchCamera = (preset: MapCameraPreset) => {
    setZoomFactor(1);
    setPanOffset([0, 0]);
    onCameraPresetChange(preset);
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
    if (iso3 && iso3 === selectedCountryIso3) return '#EAB308';
    const stat = iso3 ? countryStats.get(iso3) : undefined;
    if (stat && stat.count > 0) {
      const instCount = stat.institutions.size;
      if (instCount >= 3) return '#D97706';
      if (instCount === 2) return '#0891B2';
      const onlyInst = Array.from(stat.institutions)[0];
      return INSTITUTION_COLORS[onlyInst] || '#2563EB';
    }
    if (meta?.isEuMember) return '#22324B';
    return '#181E27';
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#0E131B',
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
        @keyframes eu-radar-ping {
          0% { r: 5; opacity: 0.85; }
          100% { r: 19; opacity: 0; }
        }
        .eu-radar-ring {
          animation: eu-radar-ping 2.4s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
      `}</style>

      <svg width={width} height={height} style={{ display: 'block' }}>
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
                fillOpacity={stat && stat.count > 0 ? (isSelected ? 1 : 0.86) : 0.95}
                stroke={isSelected ? '#FFFFFF' : meta?.isEuMember ? '#3B5278' : '#262F3D'}
                strokeWidth={isSelected ? 1.4 : meta?.isEuMember ? 0.75 : 0.45}
                style={{ transition: 'fill 0.18s ease', cursor: iso3 ? 'pointer' : 'default' }}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  const badges: Array<{ label: string; color: string }> = [];
                  if (meta?.isEuMember) badges.push({ label: 'EU-27', color: '#2563EB' });
                  else if (meta?.region) badges.push({ label: meta.region, color: '#64748B' });
                  if (stat) {
                    Array.from(stat.institutions).forEach((inst) => {
                      badges.push({
                        label: INSTITUTION_LABELS[inst] || inst,
                        color: INSTITUTION_COLORS[inst] || '#2563EB',
                      });
                    });
                  }
                  setHover({
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                    title: countryName,
                    subtitle: stat
                      ? `${stat.count} EU report${stat.count > 1 ? 's' : ''} in selected range`
                      : meta?.isEuMember
                      ? 'EU Member State — click for details'
                      : 'Click to view EU presence & reports',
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
                  if (iso3) onSelectCountry(iso3, countryName);
                }}
              />
            );
          })}
        </g>

        {/* Radar pulse rings on multi-institution hotspots & live WebSocket pulse */}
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
                    className="eu-radar-ring"
                    r={5}
                    fill="none"
                    stroke={isWsPulse ? '#EAB308' : '#22D3EE'}
                    strokeWidth={1.5}
                  />
                  <circle r={2.8} fill={isWsPulse ? '#EAB308' : '#22D3EE'} />
                </g>
              );
            })}
          </g>
        )}

        {/* 4 Clickable EU Institution City Pins */}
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
                    subtitle: inst.plainEnglishTagline || inst.roleSummary.slice(0, 70),
                    badges: [{ label: inst.shortName, color: inst.color }],
                  });
                }}
                onMouseLeave={() => setHover(null)}
              >
                {isSelected && (
                  <circle r={12} fill={inst.color} fillOpacity={0.25} stroke={inst.color} strokeWidth={1.5} />
                )}
                <circle r={isSelected ? 7 : 5.8} fill={inst.color} stroke="#FFFFFF" strokeWidth={1.6} />
                <text
                  y={-9}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize={10}
                  fontWeight={700}
                  style={{ paintOrder: 'stroke', stroke: '#0E131B', strokeWidth: 3, pointerEvents: 'none' }}
                >
                  {inst.shortName}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Global Region Jump Controls (World / Europe / Africa / MENA / Asia / Americas) */}
      <div
        style={{
          position: 'absolute',
          left: 14,
          bottom: 84,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          zIndex: 5,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            background: '#141A24',
            border: '1px solid #2A3444',
            borderRadius: 6,
            padding: 3,
          }}
        >
          {(Object.keys(CAMERA_CONFIG) as MapCameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => switchCamera(key)}
              style={{
                padding: '4px 8px',
                fontSize: 11,
                fontWeight: 600,
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                background: cameraPreset === key ? '#2563EB' : 'transparent',
                color: cameraPreset === key ? '#FFFFFF' : '#CBD5E1',
              }}
            >
              {CAMERA_CONFIG[key].label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 4 }}>
          {[
            { label: '+', action: () => setZoomFactor((z) => Math.min(5, Number((z * 1.25).toFixed(2)))) },
            { label: '−', action: () => setZoomFactor((z) => Math.max(0.75, Number((z * 0.8).toFixed(2)))) },
            { label: 'Reset', action: () => switchCamera(cameraPreset) },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              style={{
                padding: '3px 9px',
                fontSize: 11,
                fontWeight: 600,
                background: '#141A24',
                border: '1px solid #2A3444',
                borderRadius: 5,
                color: '#E2E8F0',
                cursor: 'pointer',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hover Tooltip */}
      {hover && (
        <div
          style={{
            position: 'absolute',
            left: Math.min(width - 235, hover.x + 14),
            top: Math.max(12, hover.y - 12),
            width: 220,
            background: '#11161F',
            border: '1px solid #334155',
            borderRadius: 6,
            padding: '8px 10px',
            pointerEvents: 'none',
            zIndex: 25,
            boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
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
                    borderRadius: 3,
                    background: `${b.color}24`,
                    color: b.color,
                    border: `1px solid ${b.color}55`,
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
