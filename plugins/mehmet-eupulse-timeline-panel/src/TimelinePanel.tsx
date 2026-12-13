import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanelProps } from '@grafana/data';
import {
  formatDwTimeLabel,
  groupChronologicallyByDay,
  quickClientSummary,
  WireItem,
} from './timelineUtils';

export interface TimelinePanelOptions {
  developerName: string;
  showAiSummaries: boolean;
}

const DW_FONT =
  "'Noto Sans', 'Inter', 'Helvetica Neue', 'Segoe UI', Arial, -apple-system, BlinkMacSystemFont, sans-serif";

const INST_COLOR: Record<string, string> = {
  commission: '#003399',
  parliament: '#6D28D9',
  council: '#B45309',
  ecb: '#047857',
};

const INST_LABEL: Record<string, string> = {
  commission: 'COMMISSION',
  parliament: 'PARLIAMENT',
  council: 'COUNCIL',
  ecb: 'ECB',
};

const CATEGORIES = [
  'All',
  'Economy & Trade',
  'Foreign Policy & Security',
  'Climate & Energy',
  'Agriculture & Food',
  'Migration & Borders',
  'Health & Social Rights',
  'Transport & Infrastructure',
  'Digital & AI',
  'Global Aid & Development',
  'Enlargement & Neighborhood',
  'Rule of Law & Democracy',
  'Monetary Policy',
];

const SCOPE_FILTERS = [
  'All Scopes',
  'EU-Wide',
  'Middle East',
  'Black Sea',
  'Africa',
  'Western Balkans',
  'Indo-Pacific',
  'Americas',
];

type DatePreset = 'all' | '5y' | '1y' | '2020s' | '2010s' | '2000s' | 'custom';

function resolvePresetDates(preset: DatePreset, customFrom: string, customTo: string): { fromDate?: string; toDate?: string } {
  const today = new Date().toISOString().slice(0, 10);
  if (preset === 'all') return {};
  if (preset === '5y') {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 5);
    return { fromDate: d.toISOString().slice(0, 10), toDate: today };
  }
  if (preset === '1y') {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return { fromDate: d.toISOString().slice(0, 10), toDate: today };
  }
  if (preset === '2020s') return { fromDate: '2020-01-01', toDate: today };
  if (preset === '2010s') return { fromDate: '2010-01-01', toDate: '2019-12-31' };
  if (preset === '2000s') return { fromDate: '2000-01-01', toDate: '2009-12-31' };
  return {
    fromDate: customFrom || undefined,
    toDate: customTo || undefined,
  };
}

function normalizeSearch(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/turkey/g, 'turkiye');
}

function parseWireItems(frame: any): WireItem[] {
  if (!frame || !Array.isArray(frame.fields)) return [];
  const col = (name: string) => {
    const f = frame.fields.find((x: any) => x.name === name);
    return f?.values ? Array.from(f.values) : [];
  };
  const times = col('time');
  const ids = col('id');
  const insts = col('institution');
  const instNames = col('institutionName');
  const titles = col('title');
  const descs = col('description');
  const fullTexts = col('fullText');
  const urls = col('url');
  const countries = col('countries');
  const countryNames = col('countryNames');
  const geoScopes = col('geoScope');
  const regions = col('region');
  const regionsList = col('regions');
  const policies = col('policyArea');
  const procRefs = col('procedureRef');

  const items: WireItem[] = [];
  for (let i = 0; i < titles.length; i++) {
    items.push({
      id: String(ids[i] || `w-${i}`),
      institution: String(insts[i] || 'commission'),
      institutionName: String(instNames[i] || ''),
      title: String(titles[i] || ''),
      description: String(descs[i] || ''),
      fullText: fullTexts[i] ? String(fullTexts[i]) : undefined,
      url: String(urls[i] || ''),
      publishedAt: Number(times[i] || Date.now()),
      countries: String(countries[i] || '').split(',').filter(Boolean),
      countryNames: String(countryNames[i] || '').split(',').map((s) => s.trim()).filter(Boolean),
      geoScope: geoScopes[i] ? String(geoScopes[i]) : undefined,
      region: String(regions[i] || 'EU-Wide'),
      regions: regionsList[i]
        ? String(regionsList[i]).split(',').map((s) => s.trim()).filter(Boolean)
        : [String(regions[i] || 'EU-Wide')],
      policyArea: String(policies[i] || 'Economy & Trade'),
      procedureRef: procRefs[i] ? String(procRefs[i]) : undefined,
    });
  }
  return items;
}

function parseArchiveBaseline(raw: any[]): WireItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => ({
    id: String(item.id || `b-${idx}`),
    institution: String(item.institution || 'commission'),
    institutionName: String(item.institutionName || ''),
    title: String(item.title || ''),
    description: String(item.description || ''),
    fullText: item.fullText ? String(item.fullText) : undefined,
    url: String(item.url || ''),
    publishedAt: new Date(item.publishedAt || Date.now()).getTime(),
    countries: Array.isArray(item.countries) ? item.countries : [],
    countryNames: Array.isArray(item.countryNames) ? item.countryNames : [],
    geoScope: item.geoScope ? String(item.geoScope) : undefined,
    region: String(item.region || 'EU-Wide'),
    regions: Array.isArray(item.regions) ? item.regions : [String(item.region || 'EU-Wide')],
    policyArea: String(item.policyArea || 'Economy & Trade'),
    procedureRef: item.procedureRef ? String(item.procedureRef) : undefined,
  }));
}

export const TimelinePanel: React.FC<PanelProps<TimelinePanelOptions>> = ({
  options,
  data,
  width,
  height,
}) => {
  const [category, setCategory] = useState<string>('All');
  const [scope, setScope] = useState<string>('All Scopes');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customFrom, setCustomFrom] = useState<string>('2021-01-01');
  const [customTo, setCustomTo] = useState<string>(new Date().toISOString().slice(0, 10));
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [search, setSearch] = useState<string>('');
  const [syncedLabel, setSyncedLabel] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [jumpInput, setJumpInput] = useState<string>('');

  // Federated 40-by-40 Live Archive state
  const [liveItems, setLiveItems] = useState<WireItem[]>([]);
  const [archivePage, setArchivePage] = useState<number>(1);
  const [archiveTotalPages, setArchiveTotalPages] = useState<number>(1);
  const [archiveTotalRecords, setArchiveTotalRecords] = useState<number>(131706);
  const [archiveMatchingTotal, setArchiveMatchingTotal] = useState<number>(0);
  const [archiveHasMore, setArchiveHasMore] = useState<boolean>(true);
  const [loadingArchive, setLoadingArchive] = useState<boolean>(false);
  const [liveScopeTotal, setLiveScopeTotal] = useState<number | null>(null);
  const [liveCategoryCounts, setLiveCategoryCounts] = useState<Record<string, number> | null>(null);
  const [loadingFacets, setLoadingFacets] = useState<boolean>(false);
  const [remoteActive, setRemoteActive] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const reqIdRef = useRef<number>(0);

  const frame = data.series?.[0];
  const customMeta: any = frame?.meta?.custom || {};
  const apiUrl: string = customMeta.apiUrl || 'http://localhost:4000';
  const rangeItems = useMemo(() => parseWireItems(frame), [frame]);

  const { fromDate, toDate } = useMemo(
    () => resolvePresetDates(datePreset, customFrom, customTo),
    [datePreset, customFrom, customTo]
  );

  const broadcastSync = (detail: Record<string, unknown>) => {
    try {
      window.dispatchEvent(new CustomEvent('euforcitizens:sync', { detail: { source: 'timeline', ...detail } }));
    } catch {}
  };

  // Listen for Map Panel clicks (Country / Scope / Sort / Clear) so both panels stay synchronized!
  useEffect(() => {
    const onSync = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail || detail.source === 'timeline') return;
      if (detail.kind === 'country' && detail.countryName) {
        setScope('All Scopes');
        setCategory('All');
        setSearch(String(detail.countryName));
        setSyncedLabel(String(detail.countryName));
      } else if (detail.kind === 'scope' && detail.scope) {
        setSearch('');
        setCategory('All');
        setScope(String(detail.scope));
        setSyncedLabel(String(detail.scope));
      } else if (detail.kind === 'sort' && (detail.sort === 'asc' || detail.sort === 'desc')) {
        setSortOrder(detail.sort);
      } else if (detail.kind === 'clear') {
        setSyncedLabel(null);
        setSearch('');
        setScope('All Scopes');
      }
    };
    window.addEventListener('euforcitizens:sync', onSync);
    return () => window.removeEventListener('euforcitizens:sync', onSync);
  }, []);

  // Fetch dynamic live facet counts across all 12 EU Policy Categories whenever scope or date range changes!
  useEffect(() => {
    let cancelled = false;
    setLoadingFacets(true);
    const params = new URLSearchParams({ scope });
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    fetch(`${apiUrl}/api/archive/facets?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        if (typeof json.archiveTotalRecords === 'number' && json.archiveTotalRecords > 1000) {
          setArchiveTotalRecords(json.archiveTotalRecords);
        }
        setLiveScopeTotal(typeof json.scopeTotal === 'number' ? json.scopeTotal : null);
        setLiveCategoryCounts(json.categories || null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingFacets(false);
      });
    return () => {
      cancelled = true;
    };
  }, [apiUrl, scope, fromDate, toDate]);

  // Core 40-by-40 Federated Archive fetcher (supports append mode OR instant page-jump replace mode!)
  const fetchArchivePage = useCallback(
    async (pageNum: number, mode: 'replace' | 'append') => {
      const thisReq = ++reqIdRef.current;
      setLoadingArchive(true);
      try {
        const params = new URLSearchParams({
          page: String(pageNum),
          pageSize: '40',
          scope,
          category,
          sort: sortOrder,
        });
        if (search.trim()) params.set('q', search.trim());
        if (fromDate) params.set('fromDate', fromDate);
        if (toDate) params.set('toDate', toDate);

        const res = await fetch(`${apiUrl}/api/archive?${params.toString()}`);
        if (!res.ok || thisReq !== reqIdRef.current) return;
        const json = await res.json();
        if (thisReq !== reqIdRef.current) return;

        const mapped = parseArchiveBaseline(json?.items || []);
        if (typeof json?.archiveTotalRecords === 'number' && json.archiveTotalRecords > 1000) {
          setArchiveTotalRecords(json.archiveTotalRecords);
        }
        setArchiveMatchingTotal(Number(json?.matchingTotal || mapped.length));
        setArchiveTotalPages(Math.max(1, Number(json?.totalPages || 1)));
        setArchiveHasMore(Boolean(json?.hasMore));
        setArchivePage(pageNum);
        setRemoteActive(true);
        setLiveItems((prev) => {
          if (mode === 'replace') return mapped;
          const seen = new Set(prev.map((x) => x.title.toLowerCase()));
          const added = mapped.filter((x) => !seen.has(x.title.toLowerCase()));
          return [...prev, ...added];
        });
        if (mode === 'replace' && scrollRef.current) {
          scrollRef.current.scrollTop = 0;
        }
      } catch {
        // Fallback smoothly to local baseline if offline
      } finally {
        if (thisReq === reqIdRef.current) {
          setLoadingArchive(false);
        }
      }
    },
    [apiUrl, scope, category, sortOrder, search, fromDate, toDate]
  );

  // Trigger live 40-item Page 1 fetch whenever search, scope, category, date range, or sort order changes!
  useEffect(() => {
    const trimmed = search.trim();
    const delay = trimmed.length >= 2 ? 320 : 40;
    const timer = setTimeout(() => {
      fetchArchivePage(1, 'replace');
    }, delay);
    return () => clearTimeout(timer);
  }, [search, scope, category, datePreset, customFrom, customTo, sortOrder, fetchArchivePage]);

  // ZERO double-filtering on verified remote EC archive results!
  // Fall back to local rangeItems only while initial page 1 is loading.
  const displayedItems = useMemo(() => {
    const list = remoteActive && liveItems.length > 0 ? liveItems : rangeItems.slice(0, 40);
    return [...list].sort((a, b) =>
      sortOrder === 'asc' ? a.publishedAt - b.publishedAt : b.publishedAt - a.publishedAt
    );
  }, [remoteActive, liveItems, rangeItems, sortOrder]);

  // Group chronologically respecting active sortOrder (newest first OR oldest first!)
  const dayBuckets = useMemo(() => {
    const buckets = groupChronologicallyByDay(displayedItems);
    if (sortOrder === 'asc') {
      return [...buckets]
        .reverse()
        .map((b) => ({ ...b, items: [...b.items].reverse() }));
    }
    return buckets;
  }, [displayedItems, sortOrder]);

  const qNorm = useMemo(() => normalizeSearch(search.trim()), [search]);
  const devLabel = options.developerName || 'Developed by Mehmet Durmaz — MIS 233';

  const handlePageJump = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(archiveTotalPages, targetPage));
    if (loadingArchive || clamped === archivePage) return;
    fetchArchivePage(clamped, 'replace');
  };

  return (
    <div
      style={{
        width,
        height,
        background: '#FFFFFF',
        color: '#0F172A',
        fontFamily: DW_FONT,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 4,
        border: '1px solid #E2E8F0',
        overflow: 'hidden',
      }}
    >
      {/* DW-Inspired Top Bar (Crisp EU Blue + In Focus Scopes + High-Contrast Search) */}
      <div
        style={{
          padding: '10px 18px',
          background: '#003399',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <img
            src="/public/plugins/mehmet-eupulse-timeline-panel/img/logos/eu_flag.svg"
            alt="EU Flag"
            width={24}
            height={16}
            style={{ borderRadius: 2 }}
          />
          <span style={{ fontSize: 13.5, fontWeight: 800, letterSpacing: '-0.01em' }}>
            EU News &amp; Global Briefings
          </span>
          <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93C5FD', marginLeft: 4 }}>
            In Focus
          </span>
          {SCOPE_FILTERS.map((sc) => {
            const active = scope === sc;
            return (
              <button
                key={sc}
                type="button"
                onClick={() => {
                  setScope(sc);
                  setSyncedLabel(sc === 'All Scopes' ? null : sc);
                  broadcastSync({ kind: 'scope', scope: sc });
                }}
                style={{
                  padding: '2px 8px',
                  fontSize: 11.5,
                  fontWeight: active ? 800 : 500,
                  borderRadius: 3,
                  border: 'none',
                  cursor: 'pointer',
                  background: active ? '#0098FF' : 'transparent',
                  color: active ? '#FFFFFF' : '#E2E8F0',
                }}
              >
                {sc}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {syncedLabel && (
            <button
              type="button"
              onClick={() => {
                setSyncedLabel(null);
                setSearch('');
                setScope('All Scopes');
                broadcastSync({ kind: 'scope', scope: 'All Scopes' });
              }}
              style={{
                padding: '4px 9px',
                borderRadius: 3,
                border: '1px solid #93C5FD',
                background: 'rgba(0,152,255,0.28)',
                color: '#FFFFFF',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Synced: {syncedLabel} ✕
            </button>
          )}
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (!e.target.value.trim()) setSyncedLabel(null);
            }}
            placeholder="Search 131,706+ EU records (e.g. Türkiye, AI, Sudan)..."
            style={{
              width: 300,
              padding: '6px 11px',
              borderRadius: 4,
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#0F172A',
              fontSize: 12,
              fontWeight: 500,
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Sub-header: All 12 Dynamic Live Policy Categories + Smart Date Range & Sort Bar */}
      <div
        style={{
          padding: '8px 18px',
          borderBottom: '1px solid #E2E8F0',
          background: '#F8FAFC',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {/* 12 Live Policy Categories */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            let displayCount = '…';
            if (cat === 'All') {
              if (search.trim().length >= 2 && archiveMatchingTotal > 0) {
                displayCount = archiveMatchingTotal.toLocaleString();
              } else {
                const tot = liveScopeTotal ?? archiveTotalRecords;
                displayCount = scope === 'All Scopes' && datePreset === 'all' ? `${tot.toLocaleString()}+` : tot.toLocaleString();
              }
            } else if (liveCategoryCounts && typeof liveCategoryCounts[cat] === 'number' && search.trim().length < 2) {
              displayCount = liveCategoryCounts[cat].toLocaleString();
            } else {
              const localCnt = displayedItems.filter((x) => x.policyArea === cat).length;
              displayCount = localCnt.toLocaleString();
            }

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={{
                  padding: '3px 9px',
                  borderRadius: 3,
                  fontSize: 11,
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                  border: active ? '1px solid #003399' : '1px solid #E2E8F0',
                  background: active ? '#003399' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#334155',
                  opacity: loadingFacets ? 0.72 : 1,
                }}
              >
                {cat} ({displayCount})
              </button>
            );
          })}
        </div>

        {/* Smart Date Range Selector + Chronological Sort + Live Match Counter */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Period
            </span>
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DatePreset)}
              style={{
                padding: '3px 8px',
                borderRadius: 3,
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#0F172A',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="all">All Archive (1985–2026)</option>
              <option value="5y">Last 5 Years (2021–2026)</option>
              <option value="1y">Last 1 Year</option>
              <option value="2020s">2020–2026</option>
              <option value="2010s">2010–2019</option>
              <option value="2000s">2000–2009</option>
              <option value="custom">Custom Date Range…</option>
            </select>

            {datePreset === 'custom' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  style={{ fontSize: 11, padding: '2px 6px', borderRadius: 3, border: '1px solid #CBD5E1', color: '#0F172A' }}
                />
                <span style={{ fontSize: 11, color: '#64748B' }}>to</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  style={{ fontSize: 11, padding: '2px 6px', borderRadius: 3, border: '1px solid #CBD5E1', color: '#0F172A' }}
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const next = sortOrder === 'desc' ? 'asc' : 'desc';
                setSortOrder(next);
                broadcastSync({ kind: 'sort', sort: next });
              }}
              style={{
                padding: '3px 9px',
                borderRadius: 3,
                border: '1px solid #003399',
                background: '#EFF4FB',
                color: '#003399',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {sortOrder === 'desc' ? '↓ Newest First' : '↑ Oldest First (Earliest)'}
            </button>
          </div>

          <span style={{ fontSize: 11, color: '#475569', fontWeight: 600 }}>
            {loadingArchive
              ? `Loading 40 records (Page ${archivePage})…`
              : `${archiveMatchingTotal.toLocaleString()} matching records · Showing ${displayedItems.length} (Page ${archivePage} of ${archiveTotalPages.toLocaleString()})`}
          </span>
        </div>
      </div>

      {/* DW-Style 3-Column Typographic Editorial Grid (40-by-40 Chunked — Zero Lag!) */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        {dayBuckets.map((bucket) => (
          <div key={bucket.key} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                borderBottom: '2px solid #0F172A',
                paddingBottom: 5,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.01em' }}>
                {bucket.label}
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B' }}>
                {bucket.items.length} report{bucket.items.length === 1 ? '' : 's'}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
                gap: '18px 24px',
              }}
            >
              {bucket.items.map((item) => {
                const instColor = INST_COLOR[item.institution] || '#003399';
                const expanded = expandedId === item.id;
                const summarySource = item.fullText && item.fullText.length > 100 ? item.fullText : item.description;
                const summary = quickClientSummary(item.title, summarySource);
                const scopeTag =
                  item.countryNames.length > 0
                    ? item.countryNames.slice(0, 2).join(', ')
                    : item.geoScope === 'eu-wide'
                    ? 'EU-Wide'
                    : item.region;
                const isBodyMatch =
                  qNorm.length >= 2 &&
                  !normalizeSearch(`${item.title} ${item.description}`).includes(qNorm);

                return (
                  <article
                    key={item.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      paddingBottom: 14,
                      borderBottom: '1px solid #E2E8F0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 10.5, fontWeight: 700 }}>
                      <span style={{ color: instColor, letterSpacing: '0.04em' }}>
                        {INST_LABEL[item.institution] || item.institution.toUpperCase()}
                      </span>
                      <span style={{ color: '#CBD5E1' }}>|</span>
                      <span style={{ color: '#64748B', fontWeight: 600 }}>
                        {formatDwTimeLabel(item.publishedAt)}
                      </span>
                      <span style={{ color: '#CBD5E1' }}>|</span>
                      <span style={{ color: '#334155', fontWeight: 600 }}>{scopeTag}</span>
                      {isBodyMatch && (
                        <span
                          style={{
                            fontSize: 9.5,
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: 3,
                            background: '#EFF4FB',
                            color: '#003399',
                          }}
                        >
                          Full-text match
                        </span>
                      )}
                    </div>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: '#0F172A',
                        textDecoration: 'none',
                        lineHeight: 1.32,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {item.title}
                    </a>

                    {options.showAiSummaries !== false && (
                      <p style={{ margin: 0, fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
                        {expanded ? summarySource : summary}
                      </p>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
                      <span style={{ fontSize: 10.5, color: '#64748B', fontWeight: 600 }}>
                        {item.policyArea}
                      </span>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {summarySource.length > 220 && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : item.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              color: '#003399',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {expanded ? 'Less' : 'Read brief'}
                          </button>
                        )}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 11, fontWeight: 700, color: '#003399', textDecoration: 'none' }}
                        >
                          Source ↗
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ))}

        {/* Clean Dual Pagination Bar: Load Next 40 + Direct Page Jump (0 Browser Lag!) */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            paddingTop: 12,
            borderTop: '1px solid #E2E8F0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              disabled={loadingArchive || archivePage <= 1}
              onClick={() => handlePageJump(archivePage - 1)}
              style={{
                padding: '6px 12px',
                borderRadius: 4,
                border: '1px solid #CBD5E1',
                background: archivePage <= 1 ? '#F8FAFC' : '#FFFFFF',
                color: archivePage <= 1 ? '#94A3B8' : '#0F172A',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: archivePage <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              ← Prev 40
            </button>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#334155', padding: '0 4px' }}>
              Page {archivePage} / {archiveTotalPages.toLocaleString()}
            </span>
            <button
              type="button"
              disabled={loadingArchive || !archiveHasMore}
              onClick={() => handlePageJump(archivePage + 1)}
              style={{
                padding: '6px 12px',
                borderRadius: 4,
                border: '1px solid #CBD5E1',
                background: !archiveHasMore ? '#F8FAFC' : '#FFFFFF',
                color: !archiveHasMore ? '#94A3B8' : '#0F172A',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: !archiveHasMore ? 'not-allowed' : 'pointer',
              }}
            >
              Next 40 →
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(jumpInput);
                if (Number.isFinite(n) && n >= 1) {
                  handlePageJump(Math.floor(n));
                  setJumpInput('');
                }
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 6 }}
            >
              <input
                type="number"
                min={1}
                max={archiveTotalPages}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder="Page #"
                style={{
                  width: 68,
                  padding: '5px 7px',
                  borderRadius: 4,
                  border: '1px solid #CBD5E1',
                  fontSize: 11.5,
                  color: '#0F172A',
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '5px 10px',
                  borderRadius: 4,
                  border: '1px solid #CBD5E1',
                  background: '#F8FAFC',
                  color: '#334155',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Go
              </button>
            </form>
          </div>

          {archiveHasMore && (
            <button
              type="button"
              disabled={loadingArchive}
              onClick={() => fetchArchivePage(archivePage + 1, 'append')}
              style={{
                padding: '7px 16px',
                borderRadius: 4,
                background: '#003399',
                border: '1px solid #003399',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 700,
                cursor: loadingArchive ? 'wait' : 'pointer',
              }}
            >
              {loadingArchive
                ? 'Loading 40 records…'
                : `Load next 40 below (Page ${archivePage + 1})`}
            </button>
          )}
        </div>

        {!loadingArchive && dayBuckets.length === 0 && (
          <div style={{ textAlign: 'center', padding: 36, color: '#64748B', fontSize: 13 }}>
            No official EU bulletins matched this combination. Try widening Period to <strong>All Archive (1985–2026)</strong>.
          </div>
        )}
      </div>

      {/* Subtle Footer Attribution */}
      <div
        style={{
          padding: '6px 18px',
          borderTop: '1px solid #E2E8F0',
          background: '#F8FAFC',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 10.5,
          color: '#64748B',
        }}
      >
        <span>Official EU Feeds · SQLite Persistent Archive · 40-by-40 Live Pagination · Synced with Map</span>
        <span style={{ fontWeight: 700, color: '#003399' }}>{devLabel}</span>
      </div>
    </div>
  );
};
