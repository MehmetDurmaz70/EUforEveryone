import React, { useEffect, useMemo, useState } from 'react';
import { PanelProps } from '@grafana/data';
import { COUNTRY_META_LIST, INSTITUTION_LABELS } from '../data/countryLookup';
import { DW_COLORS, DW_FONT } from '../theme/dwTokens';
import {
  DrawerSelection,
  EuInstitution,
  EuNewsItem,
  GeoScope,
  InstitutionId,
  LegislativeProcedure,
  MapCameraPreset,
  MapPanelOptions,
  MepMember,
  PoliticalGroupInfo,
  WorkspaceTab,
} from '../types';
import { EuFlagImg } from './EuBranding';
import { EuCitizenGuide } from './EuCitizenGuide';
import { InstitutionsHub } from './InstitutionsHub';
import { LeftLawRoadmapDrawer } from './LeftLawRoadmapDrawer';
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
  const fullTexts = getCol('fullText');
  const urls = getCol('url');
  const countriesCol = getCol('countries');
  const countryNamesCol = getCol('countryNames');
  const geoScopesCol = getCol('geoScope');
  const regionsCol = getCol('region');
  const regionsListCol = getCol('regions');
  const policies = getCol('policyArea');
  const procRefs = getCol('procedureRef');
  const isLives = getCol('isLiveFetched');

  const items: EuNewsItem[] = [];
  for (let i = 0; i < titles.length; i++) {
    const cStr = String(countriesCol[i] || '');
    const cnStr = String(countryNamesCol[i] || '');
    const rListStr = String(regionsListCol[i] || '');
    items.push({
      id: String(ids[i] || `row-${i}`),
      institution: (insts[i] || 'commission') as InstitutionId,
      institutionName: String(instNames[i] || ''),
      title: String(titles[i] || ''),
      description: String(descs[i] || ''),
      fullText: fullTexts[i] ? String(fullTexts[i]) : undefined,
      url: String(urls[i] || ''),
      publishedAt: times[i] ? new Date(Number(times[i])).toISOString() : new Date().toISOString(),
      countries: cStr ? cStr.split(',').filter(Boolean) : [],
      countryNames: cnStr ? cnStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
      geoScope: (geoScopesCol[i] || (cStr ? 'country' : 'eu-wide')) as GeoScope,
      region: String(regionsCol[i] || 'EU-Wide'),
      regions: rListStr ? rListStr.split(',').map((s) => s.trim()).filter(Boolean) : [String(regionsCol[i] || 'EU-Wide')],
      policyArea: String(policies[i] || 'Economy & Trade'),
      procedureRef: procRefs[i] ? String(procRefs[i]) : undefined,
      isLiveFetched: Boolean(isLives[i]),
    });
  }
  return items;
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
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [knownArchiveTotals, setKnownArchiveTotals] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);

  // Cross-panel synchronization helper (Map <-> Bottom DW News Archive)
  const broadcastSync = (detail: Record<string, unknown>) => {
    try {
      window.dispatchEvent(new CustomEvent('euforcitizens:sync', { detail: { source: 'map', ...detail } }));
    } catch {}
  };

  const selectCountrySynced = (iso3: string, name: string) => {
    setSelection({ kind: 'country', iso3, name });
    broadcastSync({ kind: 'country', iso3, countryName: name });
  };

  const selectScopeSynced = (label: string, scopeType: 'eu-wide' | 'region', canonicalScope: string) => {
    setSelection({ kind: 'scope', label, scopeType });
    broadcastSync({ kind: 'scope', scope: canonicalScope });
  };

  const handleSortOrderChange = (nextSort: 'desc' | 'asc') => {
    setSortOrder(nextSort);
    broadcastSync({ kind: 'sort', sort: nextSort });
  };

  useEffect(() => {
    const onSync = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail || detail.source === 'map') return;
      if (detail.kind === 'sort' && (detail.sort === 'asc' || detail.sort === 'desc')) {
        setSortOrder(detail.sort);
      } else if (detail.kind === 'scope' && typeof detail.scope === 'string') {
        if (detail.scope === 'All Scopes') {
          setSelection((prev) => (prev?.kind === 'scope' ? null : prev));
        } else {
          const isEuWide = detail.scope === 'EU-Wide';
          setSelection({
            kind: 'scope',
            label: isEuWide ? 'EU-Wide (All 27)' : detail.scope,
            scopeType: isEuWide ? 'eu-wide' : 'region',
          });
        }
      }
    };
    window.addEventListener('euforcitizens:sync', onSync);
    return () => window.removeEventListener('euforcitizens:sync', onSync);
  }, []);

  const primaryFrame = data.series?.[0];
  const customMeta: any = primaryFrame?.meta?.custom || {};

  const rawNews = useMemo(() => parseNewsFromFrame(primaryFrame), [primaryFrame]);
  const institutions: EuInstitution[] = customMeta.institutions || [];
  const meps: MepMember[] = customMeta.meps || [];
  const politicalGroups: PoliticalGroupInfo[] = customMeta.politicalGroups || [];
  const procedures: LegislativeProcedure[] = customMeta.procedures || [];
  const wsStatus: string = customMeta.wsStatus || 'polling';
  const sourceError: string | null = customMeta.error || null;
  const apiUrl: string = customMeta.apiUrl || 'http://localhost:4000';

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
    } catch {
      // handled gracefully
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

  const devLabel = options.developerName || 'Developed by Mehmet Durmaz — MIS 233';

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        borderRadius: 4,
        border: `1px solid ${DW_COLORS.border}`,
        fontFamily: DW_FONT,
        color: DW_COLORS.ink,
        background: '#FFFFFF',
      }}
    >
      {/* Crisp White European Institutional Top Navigation Bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 50,
          background: '#FFFFFF',
          borderBottom: '1px solid #E2E8F0',
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          zIndex: 20,
        }}
      >
        {/* Left: Official EU Flag + 4 Clean Navigation Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 12, borderRight: '1px solid #E2E8F0' }}>
            <EuFlagImg width={26} height={17} />
            <span style={{ fontSize: 13.5, fontWeight: 800, color: '#003399', letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>
              EUforCitizens
            </span>
          </div>

          {(
            [
              { id: 'map', label: 'Map' },
              { id: 'institutions', label: `Institutions & Parliament (${meps.length || 720})` },
              { id: 'laws', label: `Laws & Votes (${procedures.length})` },
              { id: 'guide', label: 'EU 101' },
            ] as Array<{ id: WorkspaceTab; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: active ? 700 : 500,
                  borderRadius: 6,
                  border: active ? '1px solid #003399' : '1px solid transparent',
                  background: active ? '#003399' : 'transparent',
                  color: active ? '#FFFFFF' : '#334155',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right: Search + Refresh + Live Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search country, organ, or EU law..."
              style={{
                width: 220,
                padding: '6px 10px',
                fontSize: 12,
                borderRadius: 6,
                background: '#F7F9FC',
                border: '1px solid #CBD5E1',
                color: '#0F172A',
                outline: 'none',
              }}
            />
            {searchMatches.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: 34,
                  right: 0,
                  width: 290,
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderRadius: 8,
                  overflow: 'hidden',
                  boxShadow: '0 10px 28px rgba(15,23,42,0.14)',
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
                      padding: '8px 11px',
                      background: '#FFFFFF',
                      border: 'none',
                      borderBottom: '1px solid #F1F5F9',
                      color: '#0F172A',
                      fontSize: 12,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span>{m.label}</span>
                    <span style={{ fontSize: 10, color: '#003399', fontWeight: 700 }}>{m.tag}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            style={{
              padding: '6px 10px',
              fontSize: 11.5,
              fontWeight: 600,
              borderRadius: 6,
              cursor: refreshing ? 'wait' : 'pointer',
              background: '#F7F9FC',
              border: '1px solid #CBD5E1',
              color: '#003399',
              whiteSpace: 'nowrap',
            }}
          >
            {refreshing ? 'Updating…' : '↻ Refresh'}
          </button>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 9px',
              borderRadius: 6,
              background: wsStatus === 'connected' ? '#ECFDF5' : '#FFFBEB',
              border: `1px solid ${wsStatus === 'connected' ? '#A7F3D0' : '#FDE68A'}`,
              fontSize: 10.5,
              fontWeight: 700,
              color: wsStatus === 'connected' ? '#065F46' : '#92400E',
              whiteSpace: 'nowrap',
            }}
          >
            ● {wsStatus === 'connected' ? 'Live' : 'Sync'} · {filteredNews.length}
          </span>
        </div>
      </div>

      {/* TAB 1: CLEAN MAP WORKSPACE (ZERO RED TICKER CLUTTER!) */}
      {activeTab === 'map' && (
        <>
          <div style={{ position: 'absolute', top: 50, left: 0, right: 0, bottom: 0 }}>
            <WorldMapCanvas
              width={width}
              height={Math.max(200, height - 50)}
              news={filteredNews}
              institutions={institutions}
              cameraPreset={cameraPreset}
              selectedCountryIso3={selection?.kind === 'country' ? selection.iso3 : undefined}
              selectedInstitutionId={selection?.kind === 'institution' ? selection.id : undefined}
              showPulseRings={options.showPulseRings ?? true}
              knownArchiveTotals={knownArchiveTotals}
              rightDrawerOpen={Boolean(selection)}
              onSelectCountry={selectCountrySynced}
              onSelectInstitution={(id) => setSelection({ kind: 'institution', id })}
              onCameraPresetChange={setCameraPreset}
            />
          </div>

          {/* Top Geographic Scope Bar (EU-Wide + Regional Scopes — synced with Bottom Archive!) */}
          <div
            style={{
              position: 'absolute',
              top: 56,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: 'rgba(255,255,255,0.96)',
              border: `1px solid ${DW_COLORS.borderStrong}`,
              borderRadius: 4,
              padding: '3px 6px',
              boxShadow: '0 2px 10px rgba(15,23,42,0.08)',
              zIndex: 13,
              maxWidth: 'calc(100% - 340px)',
              overflowX: 'auto',
            }}
          >
            <span style={{ fontSize: 9.5, fontWeight: 800, color: DW_COLORS.inkSoft, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '0 4px', whiteSpace: 'nowrap' }}>
              In Focus
            </span>
            {(
              [
                { label: 'EU-Wide (All 27)', canonical: 'EU-Wide', scopeType: 'eu-wide' as const },
                { label: 'Middle East', canonical: 'Middle East', scopeType: 'region' as const },
                { label: 'Black Sea', canonical: 'Black Sea', scopeType: 'region' as const },
                { label: 'Africa', canonical: 'Africa', scopeType: 'region' as const },
                { label: 'Western Balkans', canonical: 'Western Balkans', scopeType: 'region' as const },
                { label: 'Indo-Pacific', canonical: 'Indo-Pacific', scopeType: 'region' as const },
                { label: 'Americas', canonical: 'Americas', scopeType: 'region' as const },
              ]
            ).map((sc) => {
              const active = selection?.kind === 'scope' && selection.label === sc.label;
              return (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => selectScopeSynced(sc.label, sc.scopeType, sc.canonical)}
                  style={{
                    padding: '3px 8px',
                    fontSize: 11,
                    fontWeight: active ? 800 : 600,
                    borderRadius: 3,
                    border: 'none',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    background: active ? DW_COLORS.euBlue : 'transparent',
                    color: active ? '#FFFFFF' : '#334155',
                  }}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          {/* Minimal White Institution Filter Strip (Top Right on Map when drawer closed) */}
          {!selection && (
            <div
              style={{
                position: 'absolute',
                top: 64,
                right: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: 7,
                padding: 4,
                boxShadow: '0 2px 8px rgba(15,23,42,0.08)',
                zIndex: 12,
              }}
            >
              {(['commission', 'parliament', 'council', 'ecb'] as InstitutionId[]).map((id) => {
                const on = activeInsts.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleInst(id)}
                    style={{
                      padding: '4px 9px',
                      fontSize: 11,
                      fontWeight: 600,
                      borderRadius: 5,
                      border: 'none',
                      cursor: 'pointer',
                      background: on ? '#EFF4FB' : 'transparent',
                      color: on ? '#003399' : '#94A3B8',
                    }}
                  >
                    {INSTITUTION_LABELS[id]}
                  </button>
                );
              })}
            </div>
          )}

          {/* Left-Sliding Laws & Progress Roadmap */}
          <LeftLawRoadmapDrawer
            procedures={procedures}
            open={leftLawsOpen}
            onToggle={() => setLeftLawsOpen((o) => !o)}
            onSelectCountry={selectCountrySynced}
            onOpenFullLawsTab={(procedureId) => {
              setSelectedLawId(procedureId);
              setActiveTab('laws');
            }}
          />

          {/* Right Country / Institution Inspector */}
          <RightInspectorDrawer
            selection={selection}
            news={filteredNews}
            institutions={institutions}
            meps={meps}
            politicalGroups={politicalGroups}
            procedures={procedures}
            apiUrl={apiUrl}
            summarizerMode={summarizerMode}
            sortOrder={sortOrder}
            onSortOrderChange={handleSortOrderChange}
            onCountryTotalResolved={(iso3, total) =>
              setKnownArchiveTotals((prev) => (prev[iso3] === total ? prev : { ...prev, [iso3]: total }))
            }
            onSummarizerModeChange={setSummarizerMode}
            onSelectCountry={selectCountrySynced}
            onSelectProcedure={(procedureId) => {
              setSelectedLawId(procedureId);
              setActiveTab('laws');
            }}
            onClose={() => {
              setSelection(null);
              broadcastSync({ kind: 'clear' });
            }}
          />

          {sourceError && (
            <div
              style={{
                position: 'absolute',
                top: 108,
                left: 16,
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 11.5,
                color: '#991B1B',
                zIndex: 20,
              }}
            >
              Feed notice: {sourceError}
            </div>
          )}

          {/* Clean Subtle Developer Attribution (Bottom Right, Zero Clutter) */}
          {!selection && (
            <div
              style={{
                position: 'absolute',
                right: 16,
                bottom: 16,
                background: 'rgba(255,255,255,0.92)',
                border: '1px solid #CBD5E1',
                borderRadius: 6,
                padding: '5px 11px',
                fontSize: 11,
                fontWeight: 700,
                color: '#003399',
                boxShadow: '0 2px 8px rgba(15,23,42,0.06)',
                zIndex: 8,
              }}
            >
              {devLabel}
            </div>
          )}
        </>
      )}

      {/* TAB 2: INSTITUTIONS & PARLIAMENT HEMICYCLE */}
      {activeTab === 'institutions' && (
        <InstitutionsHub
          institutions={institutions}
          meps={meps}
          politicalGroups={politicalGroups}
          procedures={procedures}
          apiUrl={apiUrl}
          onSelectCountry={(iso3, name) => {
            setActiveTab('map');
            setSelection({ kind: 'country', iso3, name });
          }}
        />
      )}

      {/* TAB 3: FULL LAWS & ROLL-CALL VOTES */}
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

      {/* TAB 4: EU 101 CITIZEN GUIDE */}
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
