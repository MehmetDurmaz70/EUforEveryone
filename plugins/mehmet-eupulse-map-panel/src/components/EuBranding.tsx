import React, { useEffect, useState } from 'react';
import { InstitutionId } from '../types';

export const LOGO_BASE = '/public/plugins/mehmet-eupulse-map-panel/img/logos';

export const INSTITUTION_LOGO_URL: Record<InstitutionId, string> = {
  commission: `${LOGO_BASE}/commission.svg`,
  parliament: `${LOGO_BASE}/parliament.svg`,
  council: `${LOGO_BASE}/council.svg`,
  ecb: `${LOGO_BASE}/ecb.svg`,
};

export const GROUP_LOGO_URL: Record<string, string> = {
  EPP: `${LOGO_BASE}/epp.svg`,
  'S&D': `${LOGO_BASE}/sd.svg`,
  PfE: `${LOGO_BASE}/pfe.svg`,
  ECR: `${LOGO_BASE}/ecr.svg`,
  Renew: `${LOGO_BASE}/renew.svg`,
  'Greens/EFA': `${LOGO_BASE}/greens.svg`,
  'The Left': `${LOGO_BASE}/left.svg`,
  ESN: `${LOGO_BASE}/esn.svg`,
};

export const EuFlagImg: React.FC<{ width?: number; height?: number; style?: React.CSSProperties }> = ({
  width = 27,
  height = 18,
  style,
}) => (
  <img
    src={`${LOGO_BASE}/eu_flag.svg`}
    alt="European Union Flag"
    width={width}
    height={height}
    style={{ borderRadius: 2, objectFit: 'cover', display: 'inline-block', flexShrink: 0, ...style }}
  />
);

export const InstitutionLogoImg: React.FC<{ id: InstitutionId; size?: number }> = ({
  id,
  size = 26,
}) => (
  <img
    src={INSTITUTION_LOGO_URL[id]}
    alt={id}
    style={{
      width: size,
      height: size,
      objectFit: 'contain',
      display: 'inline-block',
      flexShrink: 0,
    }}
  />
);

export const PoliticalGroupLogoImg: React.FC<{ group: string; height?: number }> = ({
  group,
  height = 20,
}) => {
  const url = GROUP_LOGO_URL[group];
  if (!url) {
    return (
      <span style={{ fontSize: 10, fontWeight: 700, color: '#475569' }}>
        {group}
      </span>
    );
  }
  return (
    <img
      src={url}
      alt={group}
      style={{
        height,
        maxWidth: 66,
        objectFit: 'contain',
        display: 'inline-block',
        flexShrink: 0,
      }}
    />
  );
};

/**
 * Circular portrait avatar for MEPs (official europarl.europa.eu/mepphoto/{id}.jpg)
 * and EU Commissioners/Council/ECB leaders (resolved via /api/portrait Wikipedia thumbnail)
 */
export const PortraitAvatar: React.FC<{
  name: string;
  directUrl?: string;
  apiUrl?: string;
  size?: number;
  accentColor?: string;
}> = ({ name, directUrl, apiUrl = 'http://localhost:4000', size = 44, accentColor = '#003399' }) => {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(directUrl || null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
    if (directUrl) {
      setResolvedUrl(directUrl);
      return;
    }
    // Skip non-person institutional entries like "COREPER I & II" or "ECOFIN Council"
    if (/council|coreper|presidency/i.test(name)) {
      setResolvedUrl(null);
      return;
    }
    let cancelled = false;
    fetch(`${apiUrl}/api/portrait?name=${encodeURIComponent(name)}`)
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled && j?.url) setResolvedUrl(j.url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [name, directUrl, apiUrl]);

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (resolvedUrl && !imgError) {
    return (
      <img
        src={resolvedUrl}
        alt={name}
        width={size}
        height={size}
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          objectPosition: 'top center',
          border: '1px solid #CBD5E1',
          background: '#F1F5F9',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#EFF4FB',
        border: `1px solid ${accentColor}44`,
        color: accentColor,
        fontSize: Math.round(size * 0.36),
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {initials || 'EU'}
    </div>
  );
};
