import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanelProps } from '@grafana/data';
import { COUNTRY_META_LIST, INSTITUTION_LABELS } from '../data/countryLookup';
import { EuTermId, resolveEuTermDates } from '../data/euTerms';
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
import { EuTimeRangePicker } from './EuTimeRangePicker';
import { InstitutionsHub } from './InstitutionsHub';
import { NewsArchiveTab } from './NewsArchiveTab';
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

export const EuPulseMapPanel: React.FC<Props> = ({ options, data, width, height, onChangeTimeRange }) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('map');
  const [cameraPreset, setCameraPreset] = useState<MapCameraPreset>(
    options.defaultView === 'europe' ? 'europe' : 'world'
  );
  const [activeInsts, setActiveInsts] = useState<Set<InstitutionId>>(
    new Set(['commission', 'parliament', 'council', 'ecb'])
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [archiveSearch, setArchiveSearch] = useState<string>('');
  const [archiveScope, setArchiveScope] = useState<string>('All Scopes');
  const [termId, setTermId] = useState<EuTermId>('all');
  const [customFrom, setCustomFrom] = useState<string>('2021-01-01');
  const [customTo, setCustomTo] = useState<string>(new Date().toISOString().slice(0, 10));
  const [selection, setSelection] = useState<DrawerSelection>(null);
  const [selectedLawId, setSelectedLawId] = useState<string | undefined>(undefined);
  const [summarizerMode, setSummarizerMode] = useState<'textrank' | 'tfidf'>(
    options.summarizerMode || 'textrank'
  );
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [knownArchiveTotals, setKnownArchiveTotals] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  // Lock the outer Grafana page scrollbar & dynamically fit 100% of ANY screen/scaling cleanly!
  useEffect(() => {
    const saved: Array<{ el: HTMLElement; overflowY: string; height: string; minHeight: string; maxHeight: string }> = [];

    // Inject global stylesheet while EUforEveryone is mounted so Grafana's #page-scrollbar / html / body NEVER render an outer scrollbar
    const styleEl = document.createElement('style');
    styleEl.id = 'euforeveryone-viewport-lock';
    styleEl.textContent = `
      html, body, #reactRoot, .grafana-app, .main-view, main, #page-scrollbar, .scrollbar-view {
        overflow-y: hidden !important;
        overflow-x: hidden !important;
      }
      .react-grid-layout {
        margin-bottom: 0 !important;
        padding-bottom: 0 !important;
      }
    `;
    document.head.appendChild(styleEl);

    const fitToViewport = () => {
      const node = rootRef.current;
      if (!node) return;
      const top = Math.max(40, Math.round(node.getBoundingClientRect().top));
      const avail = Math.max(420, Math.floor(window.innerHeight - top - 8));
      setViewportHeight(avail);

      // Walk ALL ancestors all the way to <html> (no depth cap!)
      let el: HTMLElement | null = node.parentElement;
      while (el) {
        const cls = typeof el.className === 'string' ? el.className : '';
        const isGridItem = cls.includes('react-grid-item');
        const isGridLayout = cls.includes('react-grid-layout');
        const computedOy = getComputedStyle(el).overflowY;
        const isScrollWrap =
          el.id === 'page-scrollbar' ||
          cls.includes('scrollbar-view') ||
          cls.includes('main-view') ||
          el.tagName === 'MAIN' ||
          el.tagName === 'BODY' ||
          el.tagName === 'HTML' ||
          computedOy === 'auto' ||
          computedOy === 'scroll';

        if (isGridItem || isGridLayout || isScrollWrap) {
          if (!saved.some((s) => s.el === el)) {
            saved.push({
              el,
              overflowY: el.style.overflowY,
              height: el.style.height,
              minHeight: el.style.minHeight,
              maxHeight: el.style.maxHeight,
            });
          }
          if (isGridItem || isGridLayout) {
            el.style.setProperty('height', `${avail}px`, 'important');
            el.style.setProperty('min-height', `${avail}px`, 'important');
            el.style.setProperty('max-height', `${avail}px`, 'important');
          }
          if (isScrollWrap) {
            el.style.setProperty('overflow-y', 'hidden', 'important');
          }
        }
        el = el.parentElement;
      }
    };

    fitToViewport();
    const t1 = window.setTimeout(fitToViewport, 120);
    const t2 = window.setTimeout(fitToViewport, 450);
    const t3 = window.setTimeout(fitToViewport, 1200);
    window.addEventListener('resize', fitToViewport);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('resize', fitToViewport);
      if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
      for (const s of saved) {
        s.el.style.overflowY = s.overflowY;
        s.el.style.height = s.height;
        s.el.style.minHeight = s.minHeight;
        s.el.style.maxHeight = s.maxHeight;
      }
    };
  }, []);

  const effectiveHeight = viewportHeight ?? height;

  const { fromDate: activeFromDate, toDate: activeToDate } = useMemo(
    () => resolveEuTermDates(termId, customFrom, customTo),
    [termId, customFrom, customTo]
  );

  // Changing EU Parliamentary Term updates Grafana's OWN top-right time bar via official onChangeTimeRange!
  const handleTermChange = (nextTerm: EuTermId) => {
    setTermId(nextTerm);
    if (nextTerm !== 'custom') {
      const resolved = resolveEuTermDates(nextTerm, customFrom, customTo);
      if (resolved.fromMs && resolved.toMs && typeof onChangeTimeRange === 'function') {
        onChangeTimeRange({ from: resolved.fromMs, to: resolved.toMs });
      }
    }
  };

  const handleCustomDatesChange = (nextFrom: string, nextTo: string) => {
    setTermId('custom');
    setCustomFrom(nextFrom);
    setCustomTo(nextTo);
    const fMs = nextFrom ? Date.parse(`${nextFrom}T00:00:00Z`) : undefined;
    const tMs = nextTo ? Date.parse(`${nextTo}T23:59:59Z`) : Date.now();
    if (fMs && tMs && tMs > fMs && typeof onChangeTimeRange === 'function') {
      onChangeTimeRange({ from: fMs, to: tMs });
    }
  };

  // Cross-panel synchronization helper (also keeps standalone Timeline panel synced if used)
  const broadcastSync = (detail: Record<string, unknown>) => {
    try {
      window.dispatchEvent(new CustomEvent('euforcitizens:sync', { detail: { source: 'map', ...detail } }));
    } catch {}
  };

  const selectCountrySynced = (iso3: string, name: string) => {
    setSelection({ kind: 'country', iso3, name });
    setArchiveScope('All Scopes');
    setArchiveSearch(name);
    broadcastSync({ kind: 'country', iso3, countryName: name });
  };

  const selectScopeSynced = (label: string, scopeType: 'eu-wide' | 'region', canonicalScope: string) => {
    setSelection({ kind: 'scope', label, scopeType });
    setArchiveSearch('');
    setArchiveScope(canonicalScope);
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

  // Fetch period-specific global country archive counts so "All Archive" vs "10th Term" updates the whole World Map accurately!
  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams();
    if (activeFromDate) qs.set('fromDate', activeFromDate);
    if (activeToDate) qs.set('toDate', activeToDate);
    fetch(`${apiUrl}/api/map/counts?${qs.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled || !json?.counts) return;
        setKnownArchiveTotals(json.counts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [apiUrl, activeFromDate, activeToDate]);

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

  const devLabel = options.developerName || 'Developed by Mehmet Durmaz — Boğaziçi University · MIS 233';

  return (
    <div
      ref={rootRef}
      style={{
        position: 'relative',
        width,
        height: effectiveHeight,
        overflow: 'hidden',
        borderRadius: 4,
        border: `1px solid ${DW_COLORS.border}`,
        fontFamily: DW_FONT,
        color: DW_COLORS.ink,
        background: '#FFFFFF',
      }}
    >
      {/* Crisp White European Institutional Top Navigation Bar (Zero Horizontal Scroll, Zero Corner Overlap) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 50,
          background: '#FFFFFF',
          borderBottom: '1px solid #E2E8F0',
          padding: '0 46px 0 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          zIndex: 25,
        }}
      >
        {/* Left: Official EU Flag + EUforEveryone Brand + 5 Compact Full-Viewport Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, paddingRight: 10, borderRight: '1px solid #E2E8F0', flexShrink: 0 }}>
            <EuFlagImg width={24} height={16} />
            <span style={{ fontSize: 13.5, fontWeight: 800, color: '#003399', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
              EUforEveryone
            </span>
          </div>

          {(
            [
              { id: 'map', label: 'Map' },
              { id: 'news', label: 'News (131k+)' },
              { id: 'institutions', label: 'Institutions' },
              { id: 'laws', label: 'Laws (2.5k+)' },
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
                  padding: '5px 10px',
                  fontSize: 12,
                  fontWeight: active ? 700 : 600,
                  borderRadius: 4,
                  border: active ? '1px solid #003399' : '1px solid transparent',
                  background: active ? '#003399' : 'transparent',
                  color: active ? '#FFFFFF' : '#334155',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right: Single Unified EU Time Range Popover + Map Quick Jump + Refresh + Live */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <EuTimeRangePicker
            termId={termId}
            customFrom={customFrom}
            customTo={customTo}
            onSelectTerm={handleTermChange}
            onApplyCustomRange={handleCustomDatesChange}
          />

          {activeTab === 'map' && (
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to country..."
                style={{
                  width: 140,
                  padding: '5px 8px',
                  fontSize: 11.5,
                  borderRadius: 4,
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
                    width: 280,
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
          )}

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            style={{
              padding: '5px 9px',
              fontSize: 11.5,
              fontWeight: 600,
              borderRadius: 4,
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
              gap: 4,
              padding: '4px 8px',
              borderRadius: 4,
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
              height={Math.max(200, effectiveHeight - 50)}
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

          {/* Single Unified Bottom Geographic Focus & Camera Bar (sits cleanly beside Bottom-Left Zoom — zero overlap at any width!) */}
          <div
            style={{
              position: 'absolute',
              bottom: 14,
              left: 132,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              background: 'rgba(255,255,255,0.96)',
              border: `1px solid ${DW_COLORS.borderStrong}`,
              borderRadius: 6,
              padding: '3px 5px',
              boxShadow: '0 2px 10px rgba(15,23,42,0.1)',
              zIndex: 13,
              maxWidth: selection ? 'calc(100% - 575px)' : 'calc(100% - 515px)',
              overflowX: 'auto',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setCameraPreset('world');
                setSelection(null);
                setArchiveScope('All Scopes');
                broadcastSync({ kind: 'scope', scope: 'All Scopes' });
              }}
              style={{
                padding: '4px 8px',
                fontSize: 11,
                fontWeight: cameraPreset === 'world' && !selection ? 800 : 600,
                borderRadius: 4,
                border: 'none',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                background: cameraPreset === 'world' && !selection ? DW_COLORS.euBlue : 'transparent',
                color: cameraPreset === 'world' && !selection ? '#FFFFFF' : '#334155',
              }}
            >
              World
            </button>
            {(
              [
                { label: 'EU-Wide', canonical: 'EU-Wide', scopeType: 'eu-wide' as const, camera: 'europe' as MapCameraPreset },
                { label: 'Middle East', canonical: 'Middle East', scopeType: 'region' as const, camera: 'mena' as MapCameraPreset },
                { label: 'Black Sea', canonical: 'Black Sea', scopeType: 'region' as const, camera: 'europe' as MapCameraPreset },
                { label: 'Africa', canonical: 'Africa', scopeType: 'region' as const, camera: 'africa' as MapCameraPreset },
                { label: 'W. Balkans', canonical: 'Western Balkans', scopeType: 'region' as const, camera: 'europe' as MapCameraPreset },
                { label: 'Indo-Pacific', canonical: 'Indo-Pacific', scopeType: 'region' as const, camera: 'asia' as MapCameraPreset },
                { label: 'Americas', canonical: 'Americas', scopeType: 'region' as const, camera: 'americas' as MapCameraPreset },
              ]
            ).map((sc) => {
              const active = selection?.kind === 'scope' && (selection.label === sc.label || selection.label === sc.canonical);
              return (
                <button
                  key={sc.canonical}
                  type="button"
                  onClick={() => {
                    setCameraPreset(sc.camera);
                    selectScopeSynced(sc.canonical, sc.scopeType, sc.canonical);
                  }}
                  style={{
                    padding: '4px 8px',
                    fontSize: 11,
                    fontWeight: active ? 800 : 600,
                    borderRadius: 4,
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

          {/* Minimal White Institution Filter Strip (Top Right on Map — 100% Collision-Free!) */}
          {!selection && (
            <div
              style={{
                position: 'absolute',
                top: 62,
                right: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: 6,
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
                      fontWeight: 700,
                      borderRadius: 4,
                      border: 'none',
                      cursor: 'pointer',
                      background: on ? '#EFF4FB' : 'transparent',
                      color: on ? '#003399' : '#94A3B8',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {INSTITUTION_LABELS[id]}
                  </button>
                );
              })}
            </div>
          )}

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
            fromDate={activeFromDate}
            toDate={activeToDate}
            onSortOrderChange={handleSortOrderChange}
            onCountryTotalResolved={(iso3, total) =>
              setKnownArchiveTotals((prev) => (prev[iso3] === total ? prev : { ...prev, [iso3]: total }))
            }
            onOpenInNewsArchive={({ query, scope: sc }) => {
              if (query !== undefined) setArchiveSearch(query);
              if (sc !== undefined) setArchiveScope(sc);
              setActiveTab('news');
            }}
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

          {/* Clean Subtle Developer Attribution (Bottom Right, compact & non-overlapping) */}
          {!selection && (
            <div
              style={{
                position: 'absolute',
                right: 14,
                bottom: 14,
                background: 'rgba(255,255,255,0.92)',
                border: '1px solid #CBD5E1',
                borderRadius: 6,
                padding: '4px 9px',
                fontSize: 10.5,
                fontWeight: 700,
                color: '#003399',
                boxShadow: '0 2px 8px rgba(15,23,42,0.06)',
                zIndex: 8,
                whiteSpace: 'nowrap',
              }}
            >
              {devLabel}
            </div>
          )}
        </>
      )}

      {/* TAB 2: FULL-VIEWPORT NEWS ARCHIVE (131,706+ LIVE RECORDS — ZERO DOUBLE SCROLL!) */}
      {activeTab === 'news' && (
        <div style={{ position: 'absolute', top: 50, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
          <NewsArchiveTab
            apiUrl={apiUrl}
            initialItems={filteredNews}
            termId={termId}
            customFrom={customFrom}
            customTo={customTo}
            onTermChange={handleTermChange}
            onCustomDatesChange={handleCustomDatesChange}
            scope={archiveScope}
            onScopeChange={setArchiveScope}
            search={archiveSearch}
            onSearchChange={setArchiveSearch}
            sortOrder={sortOrder}
            onSortOrderChange={handleSortOrderChange}
          />
        </div>
      )}

      {/* TAB 3: INSTITUTIONS & PARLIAMENT HEMICYCLE */}
      {activeTab === 'institutions' && (
        <div style={{ position: 'absolute', top: 50, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
          <InstitutionsHub
            institutions={institutions}
            meps={meps}
            politicalGroups={politicalGroups}
            procedures={procedures}
            apiUrl={apiUrl}
            onSelectCountry={(iso3, name) => {
              setActiveTab('map');
              selectCountrySynced(iso3, name);
            }}
          />
        </div>
      )}

      {/* TAB 4: FULL HISTORICAL LAWS & ROLL-CALL VOTES (2,577+ SEARCHABLE & PAGINATED) */}
      {activeTab === 'laws' && (
        <div style={{ position: 'absolute', top: 50, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
          <OlpProcedureTracker
            procedures={procedures}
            apiUrl={apiUrl}
            activeTermId={termId}
            initialProcedureId={selectedLawId}
            fullWidth
            onSelectCountry={(iso3, name) => {
              setActiveTab('map');
              selectCountrySynced(iso3, name);
            }}
          />
        </div>
      )}

      {/* TAB 5: EU 101 CITIZEN GUIDE */}
      {activeTab === 'guide' && (
        <div style={{ position: 'absolute', top: 50, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
          <EuCitizenGuide
            institutions={institutions}
            politicalGroups={politicalGroups}
            onNavigateTab={setActiveTab}
            onJumpToAfrica={() => {
              setCameraPreset('africa');
              setActiveTab('map');
            }}
          />
        </div>
      )}
    </div>
  );
};
