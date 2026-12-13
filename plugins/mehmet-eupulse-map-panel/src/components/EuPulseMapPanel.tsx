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
  MapCameraPreset,
  MapPanelOptions,
  MepMember,
  PoliticalGroupInfo,
  WorkspaceTab,
} from '../types';
import { EuFlagSvg } from './EuBranding';
import { EuCitizenGuide } from './EuCitizenGuide';
import { InstitutionsHub } from './InstitutionsHub';
import { LeftLawRoadmapDrawer } from './LeftLawRoadmapDrawer';
import { LiveBreakingWire } from './LiveBreakingWire';
import { OlpProcedureTracker } from './OlpProcedureTracker';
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
  const regionsCol = getCol('region');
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
      region: String(regionsCol[i] || 'EU-Wide'),
      policyArea: String(policies[i] || 'Economy & Trade'),
      procedureRef: procRefs[i] ? String(procRefs[i]) : undefined,
      isLiveFetched: Boolean(isLives[i]),
    });
  }
  return items;
}

function formatRangeSpan(from?: number | null, to?: number | null): string {
  if (!from || !to || to <= from) return 'All Time';
  const hrs = Math.round((to - from) / 3_600_000);
  if (hrs <= 48) return `${hrs}h`;
  const days = Math.round(hrs / 24);
  if (days >= 360) return `${Math.round(days / 365)}y`;
  return `${days}d`;
}

export const EuPulseMapPanel: React.FC<Props> = ({ options, data, width, height }) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('map');
  const [cameraPreset, setCameraPreset] = useState<MapCameraPreset>(
    options.defaultView === 'europe' ? 'europe' : 'world'
  );
  const [activeInsts, setActiveInsts] = useState<Set<InstitutionId>>(
    new Set(['commission', 'parliament', 'council', 'ecb'])
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selection, setSelection] = useState<DrawerSelection>(null);
  const [leftLawsOpen, setLeftLawsOpen] = useState<boolean>(false);
  const [selectedLawId, setSelectedLawId] = useState<string | undefined>(undefined);
  const [summarizerMode, setSummarizerMode] = useState<'textrank' | 'tfidf'>(
    options.summarizerMode || 'textrank'
  );
  const [refreshing, setRefreshing] = useState(false);
  const [lastManualRefresh, setLastManualRefresh] = useState<string | null>(null);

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
  const apiUrl: string = customMeta.apiUrl || 'http://localhost:4000';
  const totalAvailableNews: number = customMeta.totalAvailableNews ?? rawNews.length;
  const rangeLabel = formatRangeSpan(customMeta.rangeFrom, customMeta.rangeTo);

  const filteredNews = useMemo(() => {
    return rawNews.filter((n) => {
      if (!activeInsts.has(n.institution)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.description.toLowerCase().includes(q) ||
          n.countryNames.some((c) => c.toLowerCase().includes(q)) ||
          n.region.toLowerCase().includes(q) ||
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

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await fetch(`${apiUrl}/api/refresh`, { method: 'POST' });
      setLastManualRefresh(new Date().toLocaleTimeString());
    } catch {
      // handled gracefully by feed status badge
    } finally {
      setRefreshing(false);
    }
  };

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
            setActiveTab('map');
            setSelection({ kind: 'institution', id: inst.id });
            setSearchQuery('');
          },
        });
      }
    }
    for (const c of COUNTRY_META_LIST) {
      if (c.name.toLowerCase().includes(q) || c.iso3.toLowerCase() === q) {
        results.push({
          label: `${c.name} (${c.region})`,
          tag: c.isEuMember ? 'EU-27' : 'Country',
          onClick: () => {
            setActiveTab('map');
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
            setSelectedLawId(p.id);
            setActiveTab('laws');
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
      timeWindow: rangeLabel,
      convergenceIndex: convergence.overallIndex,
      regime: convergence.regime,
      filteredNewsCount: filteredNews.length,
      news: filteredNews,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eu-for-citizens-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pulseCountryIso3 = lastPulse?.highlightedItem?.countries?.[0];
  const devLabel = options.developerName || 'Developed by Mehmet Durmaz — MIS 233';

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        borderRadius: 4,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: '#F8FAFC',
        background: '#0E131B',
      }}
    >
      {/* Top Clean Civic Header & 4-Tab Navigation */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 46,
          background: '#11161F',
          borderBottom: '1px solid #263042',
          padding: '0 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          zIndex: 20,
        }}
      >
        {/* Left: Official EU Flag Brand + 4 Primary Citizen Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingRight: 8, borderRight: '1px solid #263042' }}>
            <EuFlagSvg width={24} height={16} />
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#F8FAFC', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
              EUforCitizens
            </span>
          </div>
          {(
            [
              { id: 'map', label: 'Global Map' },
              { id: 'institutions', label: `Institutions & Parties (${meps.length || 720})` },
              { id: 'laws', label: `New Laws & Votes (${procedures.length})` },
              { id: 'guide', label: 'EU 101 Guide' },
            ] as Array<{ id: WorkspaceTab; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '6px 11px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  borderRadius: 5,
                  border: active ? '1px solid #3B82F6' : '1px solid transparent',
                  background: active ? '#1D4ED8' : 'transparent',
                  color: active ? '#FFFFFF' : '#CBD5E1',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Center: Quick Search */}
        <div style={{ position: 'relative', flex: '0 1 230px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Africa, Türkiye, AI Act, EPP..."
            style={{
              width: '100%',
              padding: '5px 9px',
              fontSize: 11.5,
              borderRadius: 5,
              background: '#0E131B',
              border: '1px solid #334155',
              color: '#F8FAFC',
              outline: 'none',
            }}
          />
          {searchMatches.length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: 32,
                left: 0,
                width: 280,
                background: '#11161F',
                border: '1px solid #334155',
                borderRadius: 6,
                overflow: 'hidden',
                boxShadow: '0 10px 26px rgba(0,0,0,0.55)',
                zIndex: 35,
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
                    borderBottom: '1px solid #1E293B',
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

        {/* Right: Active Time Window Counter, Live Refresh, Export, WS Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <span
            title="Controlled by Grafana's top-right Time Picker (try Last 6h, Last 30d, Last 1y)"
            style={{
              fontSize: 10.5,
              fontFamily: 'monospace',
              padding: '4px 8px',
              borderRadius: 4,
              background: '#141A24',
              border: '1px solid #2A3444',
              color: '#CBD5E1',
            }}
          >
            Range {rangeLabel}: <strong>{filteredNews.length}</strong>/{totalAvailableNews}
          </span>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            title={lastManualRefresh ? `Last live refresh at ${lastManualRefresh}` : 'Fetch latest official EU RSS & Open Data right now'}
            style={{
              padding: '5px 9px',
              fontSize: 11,
              fontWeight: 700,
              borderRadius: 5,
              cursor: refreshing ? 'wait' : 'pointer',
              background: '#1E293B',
              border: '1px solid #334155',
              color: '#93C5FD',
            }}
          >
            {refreshing ? 'Refreshing…' : '↻ Refresh Feeds'}
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            style={{
              padding: '5px 8px',
              fontSize: 11,
              fontWeight: 600,
              borderRadius: 5,
              cursor: 'pointer',
              background: '#141A24',
              border: '1px solid #2A3444',
              color: '#CBD5E1',
            }}
          >
            Export
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 8px',
              borderRadius: 4,
              background: '#141A24',
              border: `1px solid ${wsStatus === 'connected' ? '#059669' : '#D97706'}`,
              fontSize: 10,
              fontFamily: 'monospace',
              color: '#E2E8F0',
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: wsStatus === 'connected' ? '#10B981' : '#F59E0B',
                display: 'inline-block',
              }}
            />
            <span>{wsStatus === 'connected' ? 'WS LIVE' : 'SYNC'}</span>
          </div>
        </div>
      </div>

      {/* TAB 1: GLOBAL MAP + INSTITUTION FILTERS + RIGHT BRIEFING DRAWER + LIVE BREAKING WIRE */}
      {activeTab === 'map' && (
        <>
          <div style={{ position: 'absolute', top: 46, left: 0, right: 0, bottom: 0 }}>
            <WorldMapCanvas
              width={width}
              height={Math.max(200, height - 46)}
              news={filteredNews}
              institutions={institutions}
              cameraPreset={cameraPreset}
              selectedCountryIso3={selection?.kind === 'country' ? selection.iso3 : undefined}
              selectedInstitutionId={selection?.kind === 'institution' ? selection.id : undefined}
              pulseCountryIso3={pulseCountryIso3}
              showPulseRings={options.showPulseRings ?? true}
              onSelectCountry={(iso3, name) => setSelection({ kind: 'country', iso3, name })}
              onSelectInstitution={(id) => setSelection({ kind: 'institution', id })}
              onCameraPresetChange={setCameraPreset}
            />
          </div>

          {/* Floating Institution Filter Strip (Top Left below header) */}
          <div
            style={{
              position: 'absolute',
              top: 56,
              left: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              flexWrap: 'wrap',
              zIndex: 12,
            }}
          >
            {(['commission', 'parliament', 'council', 'ecb'] as InstitutionId[]).map((id) => {
              const on = activeInsts.has(id);
              const color = INSTITUTION_COLORS[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleInst(id)}
                  title={`Filter ${INSTITUTION_LABELS[id]} (double-click to inspect)`}
                  onDoubleClick={() => setSelection({ kind: 'institution', id })}
                  style={{
                    padding: '4px 9px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 4,
                    cursor: 'pointer',
                    background: on ? '#141A24' : 'rgba(14,19,27,0.75)',
                    border: `1px solid ${on ? color : '#2A3444'}`,
                    color: on ? '#F8FAFC' : '#64748B',
                  }}
                >
                  <span style={{ color, marginRight: 5 }}>●</span>
                  {INSTITUTION_LABELS[id]}
                </button>
              );
            })}
            {lastManualRefresh && (
              <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#34D399', background: '#141A24', padding: '4px 7px', borderRadius: 4, border: '1px solid #065F46' }}>
                Updated {lastManualRefresh}
              </span>
            )}
          </div>

          {/* Left-Sliding Active Laws & Visual Roadmap Drawer */}
          <LeftLawRoadmapDrawer
            procedures={procedures}
            open={leftLawsOpen}
            onToggle={() => setLeftLawsOpen((o) => !o)}
            onSelectCountry={(iso3, name) => setSelection({ kind: 'country', iso3, name })}
            onOpenFullLawsTab={(procedureId) => {
              setSelectedLawId(procedureId);
              setActiveTab('laws');
            }}
          />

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
            onSelectProcedure={(procedureId) => {
              setSelectedLawId(procedureId);
              setActiveTab('laws');
            }}
            onClose={() => setSelection(null)}
          />

          {sourceError && (
            <div
              style={{
                position: 'absolute',
                top: 94,
                left: 14,
                background: '#450A0A',
                border: '1px solid #DC2626',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 11,
                color: '#FECACA',
                zIndex: 20,
              }}
            >
              Feed service notice: {sourceError}
            </div>
          )}

          {/* Sondakika-style Continuous Breaking EU News Wire */}
          <LiveBreakingWire
            news={filteredNews}
            wsStatus={wsStatus}
            lastPulseItem={lastPulse?.highlightedItem}
            rightInset={selection ? 422 : 12}
            developerName={devLabel}
            onSelectItem={(item) => {
              const firstIso = item.countries[0];
              if (firstIso) {
                setSelection({
                  kind: 'country',
                  iso3: firstIso,
                  name: BY_ISO3.get(firstIso)?.name || item.countryNames[0] || firstIso,
                });
              } else {
                setSelection({ kind: 'institution', id: item.institution });
              }
            }}
          />
        </>
      )}

      {/* TAB 2: INSTITUTIONS & POLITICAL PARTIES + 720-SEAT HEMICYCLE */}
      {activeTab === 'institutions' && (
        <InstitutionsHub
          institutions={institutions}
          meps={meps}
          politicalGroups={politicalGroups}
          onSelectCountry={(iso3, name) => {
            setActiveTab('map');
            setSelection({ kind: 'country', iso3, name });
          }}
        />
      )}

      {/* TAB 3: NEW LAWS & VOTES (FULL OLP TRACKER) */}
      {activeTab === 'laws' && (
        <OlpProcedureTracker
          procedures={procedures}
          initialProcedureId={selectedLawId}
          fullWidth
          onSelectCountry={(iso3, name) => {
            setActiveTab('map');
            setSelection({ kind: 'country', iso3, name });
          }}
        />
      )}

      {/* TAB 4: EU 101 CITIZEN QUICK GUIDE */}
      {activeTab === 'guide' && (
        <EuCitizenGuide
          institutions={institutions}
          politicalGroups={politicalGroups}
          onNavigateTab={setActiveTab}
          onJumpToAfrica={() => {
            setCameraPreset('africa');
            setActiveTab('map');
          }}
        />
      )}
    </div>
  );
};
