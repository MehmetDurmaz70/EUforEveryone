import React from 'react';
import { InstitutionId } from '../types';

function fivePointStarPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (-Math.PI / 2) + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

/**
 * Authentic 12-star European Union Flag (Pantone Reflex Blue #003399 & Gold #FFCC00)
 */
export const EuFlagSvg: React.FC<{ width?: number; height?: number; style?: React.CSSProperties }> = ({
  width = 27,
  height = 18,
  style,
}) => {
  const stars = Array.from({ length: 12 }, (_, i) => {
    const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / 12;
    const cx = 45 + 18 * Math.cos(angle);
    const cy = 30 + 18 * Math.sin(angle);
    return fivePointStarPoints(cx, cy, 3.2, 1.3);
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 90 60"
      style={{ borderRadius: 2, display: 'inline-block', flexShrink: 0, ...style }}
      aria-label="European Union Flag"
    >
      <rect width="90" height="60" fill="#003399" />
      {stars.map((pts, idx) => (
        <polygon key={idx} points={pts} fill="#FFCC00" />
      ))}
    </svg>
  );
};

/**
 * Distinct SVG Institution Emblem Badge (used both on the World Map at city pins and inside cards)
 */
export const InstitutionEmblemSvg: React.FC<{ id: InstitutionId; size?: number }> = ({
  id,
  size = 24,
}) => {
  if (id === 'commission') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" style={{ display: 'inline-block', flexShrink: 0 }}>
        <rect x="1" y="1" width="34" height="34" rx="8" fill="#003399" stroke="#93C5FD" strokeWidth="1.5" />
        {/* Stylized European Commission Berlaymont building lines + gold arch */}
        <path d="M9 24V12L18 9L27 12V24" stroke="#FFFFFF" strokeWidth="1.8" fill="none" />
        <line x1="14" y1="24" x2="14" y2="14" stroke="#93C5FD" strokeWidth="1.5" />
        <line x1="18" y1="24" x2="18" y2="12" stroke="#FFCC00" strokeWidth="1.8" />
        <line x1="22" y1="24" x2="22" y2="14" stroke="#93C5FD" strokeWidth="1.5" />
        <line x1="8" y1="25.5" x2="28" y2="25.5" stroke="#FFCC00" strokeWidth="1.6" />
      </svg>
    );
  }
  if (id === 'parliament') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" style={{ display: 'inline-block', flexShrink: 0 }}>
        <rect x="1" y="1" width="34" height="34" rx="8" fill="#1E1B4B" stroke="#C084FC" strokeWidth="1.5" />
        {/* Stylized Hemicycle arcs + EU blue core */}
        <path d="M7 24 A11 11 0 0 1 29 24" stroke="#A855F7" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M11 24 A7 7 0 0 1 25 24" stroke="#E9D5FF" strokeWidth="2" fill="none" strokeLinecap="round" />
        <rect x="14.5" y="21.5" width="7" height="4.8" rx="0.8" fill="#003399" />
        <circle cx="18" cy="23.9" r="1.4" stroke="#FFCC00" strokeWidth="0.9" fill="none" />
      </svg>
    );
  }
  if (id === 'council') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" style={{ display: 'inline-block', flexShrink: 0 }}>
        <rect x="1" y="1" width="34" height="34" rx="8" fill="#78350F" stroke="#FCD34D" strokeWidth="1.5" />
        {/* Council circular table / globe lantern emblem */}
        <circle cx="18" cy="18" r="9.5" stroke="#FCD34D" strokeWidth="1.8" fill="none" strokeDasharray="3 2" />
        <circle cx="18" cy="18" r="5" fill="#F59E0B" />
        <circle cx="18" cy="18" r="2" fill="#FFFBEB" />
      </svg>
    );
  }
  // ECB
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={{ display: 'inline-block', flexShrink: 0 }}>
      <rect x="1" y="1" width="34" height="34" rx="8" fill="#064E3B" stroke="#34D399" strokeWidth="1.5" />
      <circle cx="18" cy="18" r="10" stroke="#34D399" strokeWidth="1.2" fill="none" strokeDasharray="2 2.5" />
      <text x="18" y="23" textAnchor="middle" fill="#FFCC00" fontSize="16" fontWeight="800" fontFamily="Georgia, serif">
        €
      </text>
    </svg>
  );
};

/**
 * SVG map-pin emblem rendered directly inside an SVG <g> at [cx, cy]
 */
export const MapInstitutionPinGlyph: React.FC<{ id: InstitutionId; selected?: boolean }> = ({
  id,
  selected,
}) => {
  const r = selected ? 12 : 10;
  const bg =
    id === 'commission'
      ? '#003399'
      : id === 'parliament'
      ? '#4C1D95'
      : id === 'council'
      ? '#92400E'
      : '#065F46';
  const stroke =
    id === 'commission'
      ? '#60A5FA'
      : id === 'parliament'
      ? '#C084FC'
      : id === 'council'
      ? '#FBBF24'
      : '#34D399';

  return (
    <g>
      {selected && <circle r={r + 5} fill={stroke} fillOpacity={0.28} stroke={stroke} strokeWidth={1.4} />}
      <circle r={r} fill={bg} stroke="#FFFFFF" strokeWidth={1.6} />
      {id === 'commission' && (
        <g>
          <path d="M-4.5 3.5V-2.5L0 -4.5L4.5 -2.5V3.5" stroke="#FFF" strokeWidth="1.2" fill="none" />
          <line x1="0" y1="3.5" x2="0" y2="-3" stroke="#FFCC00" strokeWidth="1.3" />
        </g>
      )}
      {id === 'parliament' && (
        <g>
          <path d="M-5.5 3 A5.5 5.5 0 0 1 5.5 3" stroke="#E9D5FF" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M-3 3 A3 3 0 0 1 3 3" stroke="#FFCC00" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {id === 'council' && (
        <g>
          <circle r="4.8" stroke="#FCD34D" strokeWidth="1.2" fill="none" strokeDasharray="2 1.5" />
          <circle r="2.2" fill="#FBBF24" />
        </g>
      )}
      {id === 'ecb' && (
        <text y="3.8" textAnchor="middle" fill="#FFCC00" fontSize="11.5" fontWeight="800" fontFamily="Georgia, serif">
          €
        </text>
      )}
    </g>
  );
};
