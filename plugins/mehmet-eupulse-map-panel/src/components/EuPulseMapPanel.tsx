import React, { useMemo, useState } from 'react';
import { PanelProps } from '@grafana/data';
import { computeInstitutionalConvergence } from '../ai/clientAiEngine';
import { BY_ISO3, COUNTRY_META_LIST, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import {
  DrawerSelection,
  EuInstitution,
  EuNewsItem,
  InstitutionId,
  LegislativeProcedure,
  MapPanelOptions,
  MepMember,
  PoliticalGroupInfo,
} from '../types';
import { RightInspectorDrawer } from './RightInspectorDrawer';
import { WorldMapCanvas } from './WorldMapCanvas';

interface Props extends PanelProps<MapPanelOptions> {}

function parseNewsFromFrame(frame: any): EuNewsItem[] {
  if (!frame || !Array.isArray(frame.fields)) return [];
  const getCol = (name: string) => {
    const f = frame.fields.find((x: any) => x.name === name);
    return f?.values ? Array.from(f.values) : [];
  };

  const times = getCol('time');
  const ids = getCol('id');
  const insts = getCol('institution');
  const instNames = getCol('institutionName');
  const titles = getCol('title');
  const descs = getCol('description');
  const urls = getCol('url');
  const countriesCol = getCol('countries');
  const countryNamesCol = getCol('countryNames');
  const policies = getCol('policyArea');
  const procRefs = getCol('procedureRef');
  const isLives = getCol('isLiveFetched');

  const items: EuNewsItem[] = [];
  for (let i = 0; i < titles.length; i++) {
    const cStr = String(countriesCol[i] || '');
    const cnStr = String(countryNamesCol[i] || '');
    items.push({
      id: String(ids[i] || `row-${i}`),
      institution: (insts[i] || 'commission') as InstitutionId,
      institutionName: String(instNames[i] || ''),
      title: String(titles[i] || ''),
      description: String(descs[i] || ''),
      url: String(urls[i] || ''),
      publishedAt: times[i] ? new Date(Number(times[i])).toISOString() : new Date().toISOString(),
      countries: cStr ? cStr.split(',').filter(Boolean) : [],
      countryNames: cnStr ? cnStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
      policyArea: String(policies[i] || 'Economy & Trade'),
      procedureRef: procRefs[i] ? String(procRefs[i]) : undefined,
      isLiveFetched: Boolean(isLives[i]),
    });
  }
  return items;
}

export const EuPulseMapPanel: React.FC<Props> = ({ options, data, width, height }) => {
  const [viewMode, setViewMode] = useState<'europe' | 'world'>(options.defaultView || 'europe');
  const [activeInsts, setActiveInsts] = useState<Set<InstitutionId>>(
    new Set(['commission', 'parliament', 'council', 'ecb'])
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selection, setSelection] = useState<DrawerSelection>(null);
  const [summarizerMode, setSummarizerMode] = useState<'textrank' | 'tfidf'>(
    options.summarizerMode || 'textrank'
  );

  const primaryFrame = data.series?.[0];
  const customMeta: any = primaryFrame?.meta?.custom || {};

  const rawNews = useMemo(() => parseNewsFromFrame(primaryFrame), [primaryFrame]);
  const institutions: EuInstitution[] = customMeta.institutions || [];
  const meps: MepMember[] = customMeta.meps || [];
  const politicalGroups: PoliticalGroupInfo[] = customMeta.politicalGroups || [];
  const procedures: LegislativeProcedure[] = customMeta.procedures || [];
  const wsStatus: string = customMeta.wsStatus || 'polling';
  const lastPulse: any = customMeta.lastPulse || null;
  const sourceError: string | null = customMeta.error || null;

  const filteredNews = useMemo(() => {
    return rawNews.filter((n) => {
      if (!activeInsts.has(n.institution)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.description.toLowerCase().includes(q) ||
          n.countryNames.some((c) => c.toLowerCase().includes(q)) ||
          n.policyArea.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rawNews, activeInsts, searchQuery]);

  const convergence = useMemo(() => computeInstitutionalConvergence(filteredNews), [filteredNews]);

  const toggleInst = (id: InstitutionId) => {
    setActiveInsts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size > 1) next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Search quick-jump suggestions (Countries, Institutions, Laws)
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: Array<{ label: string; tag: string; onClick: () => void }> = [];

    for (const inst of institutions) {
      if (inst.name.toLowerCase().includes(q) || inst.city.toLowerCase().includes(q)) {
        results.push({
          label: `${inst.name} (${inst.city})`,
          tag: 'Institution',
          onClick: () => {
            setSelection({ kind: 'institution', id: inst.id });
            setSearchQuery('');
          },
        });
      }
    }
    for (const c of COUNTRY_META_LIST) {
      if (c.name.toLowerCase().includes(q) || c.iso3.toLowerCase() === q) {
        results.push({
          label: c.name,
          tag: c.isEuMember ? 'EU-27' : 'Country',
          onClick: () => {
            setSelection({ kind: 'country', iso3: c.iso3, name: c.name });
            setSearchQuery('');
          },
        });
      }
    }
    for (const p of procedures) {
      if (p.shortTitle.toLowerCase().includes(q) || p.reference.toLowerCase().includes(q)) {
        results.push({
          label: `${p.shortTitle} (${p.reference})`,
          tag: 'EU Law',
          onClick: () => {
            setSelection({ kind: 'legislation', procedureId: p.id });
            setSearchQuery('');
          },
        });
      }
    }
    return results.slice(0, 6);
  }, [searchQuery, institutions, procedures]);

  const handleExportJson = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      developer: options.developerName || 'Developed by Mehmet Durmaz',
      convergenceIndex: convergence.overallIndex,
      regime: convergence.regime,
      filteredNewsCount: filteredNews.length,
      news: filteredNews,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eu-pulse-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pulseCountryIso3 = lastPulse?.highlightedItem?.countries?.[0];

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        borderRadius: 6,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: '#F8FAFC',
        background: '#060911',
      }}
    >
      {/* Full-bleed Interactive Map Area (MarineTraffic + CFR Style) */}
      <WorldMapCanvas
        width={width}
        height={height}
        news={filteredNews}
        institutions={institutions}
        viewMode={viewMode}
        selectedCountryIso3={selection?.kind === 'country' ? selection.iso3 : undefined}
        selectedInstitutionId={selection?.kind === 'institution' ? selection.id : undefined}
        pulseCountryIso3={pulseCountryIso3}
        showPulseRings={options.showPulseRings ?? true}
        onSelectCountry={(iso3, name) => setSelection({ kind: 'country', iso3, name })}
        onSelectInstitution={(id) => setSelection({ kind: 'institution', id })}
        onViewModeChange={setViewMode}
      />

      {/* Sleek Floating Top Toolbar */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          left: 12,
          right: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
          pointerEvents: 'none',
          zIndex: 16,
        }}
      >
        {/* Left: Search + Institution Filter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', pointerEvents: 'auto' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search country, institution, or EU law..."
              style={{
                width: 225,
                padding: '6px 10px',
                fontSize: 11.5,
                borderRadius: 8,
                background: 'rgba(9, 14, 25, 0.9)',
                border: '1px solid rgba(148, 163, 184, 0.28)',
                color: '#F8FAFC',
                outline: 'none',
                backdropFilter: 'blur(8px)',
              }}
            />
            {searchMatches.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: 34,
                  left: 0,
                  width: 270,
                  background: 'rgba(9, 14, 25, 0.96)',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  borderRadius: 8,
                  overflow: 'hidden',
                  boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
                  zIndex: 30,
                }}
              >
                {searchMatches.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={m.onClick}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '7px 10px',
                      background: 'transparent',
                      border: 'none',
                      borderBottom: '1px solid rgba(148,163,184,0.12)',
                      color: '#F1F5F9',
                      fontSize: 11,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span>{m.label}</span>
                    <span style={{ fontSize: 9.5, color: '#60A5FA', fontFamily: 'monospace' }}>{m.tag}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 4 Institution Quick Toggles */}
          {(['commission', 'parliament', 'council', 'ecb'] as InstitutionId[]).map((id) => {
            const on = activeInsts.has(id);
            const color = INSTITUTION_COLORS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleInst(id)}
                title={`Toggle ${INSTITUTION_LABELS[id]} layer (double-click to inspect)`}
                onDoubleClick={() => setSelection({ kind: 'institution', id })}
                style={{
                  padding: '5px 9px',
                  fontSize: 11,
                  fontWeight: 700,
                  borderRadius: 7,
                  cursor: 'pointer',
                  background: on ? `${color}30` : 'rgba(9, 14, 25, 0.8)',
                  border: `1px solid ${on ? color : 'rgba(148,163,184,0.2)'}`,
                  color: on ? '#F8FAFC' : '#64748B',
                  backdropFilter: 'blur(8px)',
                }}
              >
                ● {INSTITUTION_LABELS[id]}
              </button>
            );
          })}
        </div>

        {/* Right: Quick Action Buttons (Hemicycle, Laws & Votes, Export, Live WS Pill) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, pointerEvents: 'auto' }}>
          <button
            type="button"
            onClick={() => setSelection({ kind: 'institution', id: 'parliament' })}
            style={{
              padding: '5px 10px',
              fontSize: 11,
              fontWeight: 700,
              borderRadius: 7,
              cursor: 'pointer',
              background:
                selection?.kind === 'institution' && selection.id === 'parliament'
                  ? '#A855F7'
                  : 'rgba(168, 85, 247, 0.22)',
              border: '1px solid rgba(168, 85, 247, 0.6)',
              color: '#F8FAFC',
              backdropFilter: 'blur(8px)',
            }}
          >
            🏛 Hemicycle ({meps.length || 720})
          </button>

          <button
            type="button"
            onClick={() => setSelection({ kind: 'legislation' })}
            style={{
              padding: '5px 10px',
              fontSize: 11,
              fontWeight: 700,
              borderRadius: 7,
              cursor: 'pointer',
              background:
                selection?.kind === 'legislation' ? '#F59E0B' : 'rgba(245, 158, 11, 0.22)',
              border: '1px solid rgba(245, 158, 11, 0.6)',
              color: '#F8FAFC',
              backdropFilter: 'blur(8px)',
            }}
          >
            ⚖ Laws & Votes ({procedures.length})
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            title="Export filtered EU intelligence briefing as JSON"
            style={{
              padding: '5px 9px',
              fontSize: 11,
              fontWeight: 600,
              borderRadius: 7,
              cursor: 'pointer',
              background: 'rgba(9, 14, 25, 0.88)',
              border: '1px solid rgba(148, 163, 184, 0.28)',
              color: '#CBD5E1',
            }}
          >
            Export JSON
          </button>

          {/* Live WebSocket Telemetry Indicator */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 10px',
              borderRadius: 7,
              background: 'rgba(9, 14, 25, 0.9)',
              border: `1px solid ${
                wsStatus === 'connected'
                  ? 'rgba(16,185,129,0.55)'
                  : wsStatus === 'error'
                  ? 'rgba(239,68,68,0.55)'
                  : 'rgba(245,158,11,0.55)'
              }`,
              fontSize: 10.5,
              fontFamily: 'monospace',
              color: '#E2E8F0',
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background:
                  wsStatus === 'connected'
                    ? '#10B981'
                    : wsStatus === 'error'
                    ? '#EF4444'
                    : '#F59E0B',
                display: 'inline-block',
              }}
            />
            <span>
              {wsStatus === 'connected'
                ? 'LIVE WS'
                : wsStatus === 'error'
                ? 'FEED ERROR'
                : 'SYNCING'}
            </span>
            <span style={{ color: '#60A5FA' }}>| AI Sync {convergence.overallIndex}%</span>
          </div>
        </div>
      </div>

      {/* Collapsible Right Inspector Drawer */}
      <RightInspectorDrawer
        selection={selection}
        news={filteredNews}
        institutions={institutions}
        meps={meps}
        politicalGroups={politicalGroups}
        procedures={procedures}
        summarizerMode={summarizerMode}
        showAiBenchmark={options.showAiBenchmark ?? true}
        onSummarizerModeChange={setSummarizerMode}
        onSelectCountry={(iso3, name) => setSelection({ kind: 'country', iso3, name })}
        onSelectProcedure={(procedureId) => setSelection({ kind: 'legislation', procedureId })}
        onClose={() => setSelection(null)}
      />

      {/* Error banner if eu-feed-service unreachable */}
      {sourceError && (
        <div
          style={{
            position: 'absolute',
            top: 54,
            left: 14,
            background: 'rgba(127, 29, 29, 0.9)',
            border: '1px solid #EF4444',
            borderRadius: 8,
            padding: '6px 10px',
            fontSize: 11,
            color: '#FECACA',
            zIndex: 20,
          }}
        >
          Feed service notice: {sourceError}
        </div>
      )}

      {/* Bottom Bar: Live WebSocket Pulse Ticker + Mandatory Student Name Signature */}
      <div
        style={{
          position: 'absolute',
          left: 12,
          right: selection ? 414 : 12,
          bottom: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          pointerEvents: 'none',
          zIndex: 10,
        }}
      >
        {/* Mandatory Student Signature (90% Baseline Requirement) */}
        <div
          style={{
            pointerEvents: 'auto',
            background: 'rgba(9, 14, 25, 0.9)',
            border: `1px solid ${options.accentColor || '#3B82F6'}66`,
            borderRadius: 7,
            padding: '5px 10px',
            fontSize: 11,
            fontWeight: 700,
            color: '#F8FAFC',
            backdropFilter: 'blur(8px)',
            whiteSpace: 'nowrap',
          }}
        >
          ★ {options.developerName || 'Developed by Mehmet Durmaz — MIS 233'}
        </div>

        {/* Live WebSocket Pulse Preview */}
        {lastPulse?.highlightedItem && (
          <button
            type="button"
            onClick={() => {
              const firstIso = lastPulse.highlightedItem.countries?.[0];
              if (firstIso) {
                setSelection({
                  kind: 'country',
                  iso3: firstIso,
                  name: BY_ISO3.get(firstIso)?.name || firstIso,
                });
              }
            }}
            style={{
              pointerEvents: 'auto',
              maxWidth: 460,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              background: 'rgba(9, 14, 25, 0.88)',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              borderRadius: 7,
              padding: '5px 10px',
              fontSize: 10.5,
              color: '#CBD5E1',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span style={{ color: '#F4C430', fontWeight: 700, marginRight: 6 }}>LIVE PULSE</span>
            <span>
              [{INSTITUTION_LABELS[lastPulse.highlightedItem.institution] || 'EU'}]{' '}
              {lastPulse.highlightedItem.title}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
