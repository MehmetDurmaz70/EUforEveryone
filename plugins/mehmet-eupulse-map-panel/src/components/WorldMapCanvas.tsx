import React, { useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
// @ts-ignore - world-atlas ships plain JSON TopoJSON
import worldAtlas from 'world-atlas/countries-110m.json';
import { BY_NUMERIC_ID, getCountryRegions, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import { EuInstitution, EuNewsItem, InstitutionId, MapCameraPreset } from '../types';
import { INSTITUTION_LOGO_URL } from './EuBranding';

interface Props {
  width: number;
  height: number;
  news: EuNewsItem[];
  institutions: EuInstitution[];
  cameraPreset: MapCameraPreset;
  selectedCountryIso3?: string;
  selectedInstitutionId?: InstitutionId;
  showPulseRings: boolean;
  knownArchiveTotals?: Record<string, number>;
  rightDrawerOpen?: boolean;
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

// Wide geometric separation around Brussels (Commission & Council), Strasbourg (Parliament), Frankfurt (ECB)
// so individual logos NEVER collide when zoomed into Europe!
const INSTITUTION_OFFSETS: Record<InstitutionId, [number, number]> = {
  commission: [-24, -18],
  council: [-24, 16],
  parliament: [8, 22],
  ecb: [24, -16],
};

const CAMERA_CONFIG: Record<MapCameraPreset, { label: string; center: [number, number]; scaleMult: number }> = {
  world: { label: 'World', center: [14, 15], scaleMult: 0.2 },
  europe: { label: 'Europe', center: [11, 50.5], scaleMult: 1.18 },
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
  knownArchiveTotals = {},
  rightDrawerOpen = false,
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
        ? Math.min(width / 5.2, height / 2.65) * zoomFactor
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
    // Effortless mouse-only zoom inside the dedicated full-viewport Map tab (no double-scroll conflict!)
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.15 : 0.87;
    setZoomFactor((z) => Math.max(0.75, Math.min(5.5, Number((z * delta).toFixed(2)))));
  };

  const handleDoubleClick = () => {
    setZoomFactor((z) => Math.min(5.5, Number((z * 1.35).toFixed(2))));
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

  const maxKnownArchive = useMemo(() => {
    const vals = Object.values(knownArchiveTotals).filter((v) => typeof v === 'number' && v > 0);
    return vals.length > 0 ? Math.max(...vals) : 0;
  }, [knownArchiveTotals]);

  const effectiveScale = projection.scale();
  const showIndividualLogos = effectiveScale >= 420;

  // Clean European Commission / Editorial Light Map Palette driven by REAL period archive totals!
  const getCountryFill = (numericId: string) => {
    const meta = BY_NUMERIC_ID.get(numericId);
    const iso3 = meta?.iso3;
    if (iso3 && iso3 === selectedCountryIso3) return '#003399';

    // Prefer live period-specific archive counts (/api/map/counts) so All Archive vs 10th Term reflects true global depth
    const archiveCount = iso3 ? knownArchiveTotals[iso3] || 0 : 0;
    if (archiveCount > 0 && maxKnownArchive > 0) {
      const ratio = Math.log10(archiveCount + 1) / Math.log10(maxKnownArchive + 1);
      if (ratio >= 0.82) return '#1E40AF';
      if (ratio >= 0.66) return '#2563EB';
      if (ratio >= 0.48) return '#3B82F6';
      if (ratio >= 0.3) return '#60A5FA';
      return '#93C5FD';
    }

    const stat = iso3 ? countryStats.get(iso3) : undefined;
    if (stat && stat.count > 0) {
      if (stat.count >= 6 || stat.institutions.size >= 3) return '#1D4ED8';
      if (stat.count >= 3 || stat.institutions.size === 2) return '#3B82F6';
      return '#60A5FA';
    }
    if (meta?.isEuMember) return '#CBDDF7';
    return '#E5EBF1';
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#F2F6FA',
        cursor: dragging ? 'grabbing' : 'grab',
        userSelect: 'none',
      }}
      onWheel={handleWheel}
      onDoubleClick={handleDoubleClick}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        handleMouseUp();
        setHover(null);
      }}
    >
      <svg width={width} height={height} style={{ display: 'block' }}>
        <defs>
          <filter id="pin-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.22" />
          </filter>
        </defs>

        {/* Countries */}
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
                stroke={isSelected ? '#FFCC00' : meta?.isEuMember ? '#FFFFFF' : '#FFFFFF'}
                strokeWidth={isSelected ? 1.8 : 0.7}
                style={{ transition: 'fill 0.16s ease', cursor: iso3 ? 'pointer' : 'default' }}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  const badges: Array<{ label: string; color: string }> = [];
                  const regions = iso3 ? getCountryRegions(iso3) : [];
                  regions.forEach((reg) => {
                    badges.push({
                      label: reg === 'EU-27' ? 'EU-27 Member' : reg,
                      color: reg === 'EU-27' ? '#003399' : '#475569',
                    });
                  });
                  if (stat) {
                    Array.from(stat.institutions).forEach((inst) => {
                      badges.push({
                        label: INSTITUTION_LABELS[inst] || inst,
                        color: INSTITUTION_COLORS[inst] || '#2563EB',
                      });
                    });
                  }
                  const knownTotal = iso3 ? knownArchiveTotals[iso3] : undefined;
                  setHover({
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                    title: countryName,
                    subtitle: knownTotal
                      ? `${knownTotal.toLocaleString()} official EU archive records — click to inspect`
                      : stat
                      ? `${stat.count} recent reports — click for full EU archive`
                      : meta?.isEuMember
                      ? 'EU Member State — click for full EU archive'
                      : 'Click to inspect full EU archive',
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

        {/* Zoom-Aware Institution Logos: Compact Non-Overlapping Hub at World View -> Crisp Individual Logos when Zoomed Into Europe */}
        <g>
          {!showIndividualLogos ? (
            (() => {
              const hubPt = projection([6.2, 49.8]);
              if (!hubPt || isNaN(hubPt[0]) || isNaN(hubPt[1])) return null;
              return (
                <g
                  transform={`translate(${hubPt[0]}, ${hubPt[1]})`}
                  style={{ cursor: 'pointer' }}
                  data-interactive="pin"
                  filter="url(#pin-shadow)"
                  onClick={(e) => {
                    e.stopPropagation();
                    switchCamera('europe');
                  }}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                    if (!rect) return;
                    setHover({
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                      title: 'EU Institutions Hub (4)',
                      subtitle: 'Commission & Council (Brussels), Parliament (Strasbourg), ECB (Frankfurt) — click to zoom in',
                      badges: [
                        { label: 'Zoom in to select', color: '#003399' },
                      ],
                    });
                  }}
                  onMouseLeave={() => setHover(null)}
                >
                  <circle r={11} fill="#003399" stroke="#FFCC00" strokeWidth={1.6} />
                  <text
                    y={3.5}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={8.5}
                    fontWeight={800}
                    style={{ pointerEvents: 'none' }}
                  >
                    EU·4
                  </text>
                </g>
              );
            })()
          ) : (
            institutions.map((inst) => {
              const pt = projection(inst.coordinates);
              if (!pt || isNaN(pt[0]) || isNaN(pt[1])) return null;
              const offset = INSTITUTION_OFFSETS[inst.id] || [0, 0];
              const cx = pt[0] + offset[0];
              const cy = pt[1] + offset[1];
              const isSelected = selectedInstitutionId === inst.id;
              const boxW = isSelected ? 26 : 21;

              return (
                <g
                  key={inst.id}
                  transform={`translate(${cx}, ${cy})`}
                  style={{ cursor: 'pointer' }}
                  data-interactive="pin"
                  filter="url(#pin-shadow)"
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
                      subtitle: inst.plainEnglishTagline || inst.roleSummary.slice(0, 75),
                      badges: [{ label: inst.city, color: '#003399' }],
                    });
                  }}
                  onMouseLeave={() => setHover(null)}
                >
                  <circle
                    r={boxW / 2 + 2}
                    fill="#FFFFFF"
                    stroke={isSelected ? '#003399' : '#94A3B8'}
                    strokeWidth={isSelected ? 2.2 : 1.1}
                  />
                  <image
                    href={INSTITUTION_LOGO_URL[inst.id]}
                    x={-boxW / 2 + 2.5}
                    y={-boxW / 2 + 2.5}
                    width={boxW - 5}
                    height={boxW - 5}
                    preserveAspectRatio="xMidYMid meet"
                  />
                  <text
                    y={boxW / 2 + 11}
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize={8.5}
                    fontWeight={700}
                    style={{
                      paintOrder: 'stroke',
                      stroke: '#FFFFFF',
                      strokeWidth: 2.8,
                      pointerEvents: 'none',
                    }}
                  >
                    {inst.shortName}
                  </text>
                </g>
              );
            })
          )}
        </g>
      </svg>

      {/* Compact Zoom Controls (Bottom Left — single region bar lives at bottom center) */}
      <div
        style={{
          position: 'absolute',
          left: 14,
          bottom: 14,
          display: 'flex',
          alignItems: 'center',
          zIndex: 6,
        }}
      >
        <div
          style={{
            display: 'flex',
            background: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: 6,
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(15,23,42,0.08)',
          }}
        >
          {[
            { label: '+', action: () => setZoomFactor((z) => Math.min(5, Number((z * 1.25).toFixed(2)))) },
            { label: '−', action: () => setZoomFactor((z) => Math.max(0.75, Number((z * 0.8).toFixed(2)))) },
            { label: 'Reset', action: () => switchCamera('world') },
          ].map((btn, i) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              style={{
                padding: '4px 9px',
                fontSize: 11.5,
                fontWeight: 600,
                background: '#FFFFFF',
                border: 'none',
                borderLeft: i > 0 ? '1px solid #E2E8F0' : 'none',
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Crisp Light Hover Tooltip (never overlaps the right inspector drawer) */}
      {hover && (!rightDrawerOpen || hover.x < width - 445) && (
        <div
          style={{
            position: 'absolute',
            left: Math.min(rightDrawerOpen ? width - 675 : width - 250, Math.max(14, hover.x + 14)),
            top: Math.max(12, hover.y - 12),
            width: 235,
            background: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: 6,
            padding: '9px 11px',
            pointerEvents: 'none',
            zIndex: 17,
            boxShadow: '0 8px 24px rgba(15,23,42,0.14)',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{hover.title}</div>
          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{hover.subtitle}</div>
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
                    background: '#F1F5F9',
                    color: b.color,
                    border: '1px solid #E2E8F0',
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
