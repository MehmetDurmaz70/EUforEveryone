import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EU_PARLIAMENTARY_TERMS, EuTermId, resolveEuTermDates } from '../data/euTerms';
import { DW_COLORS, DW_FONT } from '../theme/dwTokens';
import { EuNewsItem } from '../types';

interface Props {
  apiUrl: string;
  initialItems: EuNewsItem[];
  termId: EuTermId;
  customFrom: string;
  customTo: string;
  onTermChange: (termId: EuTermId) => void;
  onCustomDatesChange: (from: string, to: string) => void;
  scope: string;
  onScopeChange: (scope: string) => void;
  search: string;
  onSearchChange: (q: string) => void;
  sortOrder: 'desc' | 'asc';
  onSortOrderChange: (sort: 'desc' | 'asc') => void;
}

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

const POLICY_CATEGORIES = [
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

const INSTITUTION_OPTIONS: Array<{ id: 'commission' | 'parliament' | 'council' | 'ecb'; label: string; color: string }> = [
  { id: 'commission', label: 'European Commission', color: '#003399' },
  { id: 'parliament', label: 'European Parliament', color: '#6D28D9' },
  { id: 'council', label: 'Council of the EU', color: '#B45309' },
  { id: 'ecb', label: 'European Central Bank', color: '#047857' },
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

function normalizeSearch(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/turkey/g, 'turkiye');
}

function formatDwTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return '';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 60) return `${Math.max(1, diffMin)} minutes ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? '' : 's'} ago`;
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function quickBrief(title: string, body: string): string {
  const cleaned = (body || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return title;
  const sents = (cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleaned])
    .map((s) => s.trim())
    .filter((s) => s.length > 18 && s.toLowerCase() !== title.toLowerCase());
  return (sents.slice(0, 2).join(' ') || cleaned).slice(0, 240);
}

interface DayBucket {
  key: string;
  label: string;
  items: EuNewsItem[];
}

function groupByDay(items: EuNewsItem[], sortOrder: 'desc' | 'asc'): DayBucket[] {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayMs = todayStart.getTime();
  const yesterdayMs = todayMs - 86_400_000;

  const sorted = [...items].sort((a, b) =>
    sortOrder === 'asc'
      ? new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
      : new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  const map = new Map<string, DayBucket>();
  for (const item of sorted) {
    const d = new Date(item.publishedAt);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    let key: string;
    let label: string;
    if (dayStart >= todayMs) {
      key = 'today';
      label = `Today · ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} (Live)`;
    } else if (dayStart >= yesterdayMs) {
      key = 'yesterday';
      label = `Yesterday · ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      label = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
    }
    if (!map.has(key)) map.set(key, { key, label, items: [] });
    map.get(key)!.items.push(item);
  }
  return Array.from(map.values());
}

export const NewsArchiveTab: React.FC<Props> = ({
  apiUrl,
  initialItems,
  termId,
  customFrom,
  customTo,
  onTermChange,
  onCustomDatesChange,
  scope,
  onScopeChange,
  search,
  onSearchChange,
  sortOrder,
  onSortOrderChange,
}) => {
  // Empty selectedCategories = All categories; selectedInstitutions defaults to all 4
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedInstitutions, setSelectedInstitutions] = useState<Array<'commission' | 'parliament' | 'council' | 'ecb'>>([
    'commission',
    'parliament',
    'council',
    'ecb',
  ]);
  const [openMenu, setOpenMenu] = useState<'categories' | 'institutions' | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [jumpInput, setJumpInput] = useState<string>('');

  const [liveItems, setLiveItems] = useState<EuNewsItem[]>([]);
  const [archivePage, setArchivePage] = useState<number>(1);
  const [archiveTotalPages, setArchiveTotalPages] = useState<number>(1);
  const [archiveTotalRecords, setArchiveTotalRecords] = useState<number>(131706);
  const [archiveMatchingTotal, setArchiveMatchingTotal] = useState<number>(0);
  const [archiveHasMore, setArchiveHasMore] = useState<boolean>(true);
  const [loadingArchive, setLoadingArchive] = useState<boolean>(false);
  const [liveScopeTotal, setLiveScopeTotal] = useState<number | null>(null);
  const [liveCategoryCounts, setLiveCategoryCounts] = useState<Record<string, number> | null>(null);
  const [loadingFacets, setLoadingFacets] = useState<boolean>(false);
  const [remoteReady, setRemoteReady] = useState<boolean>(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const filterMenuRef = useRef<HTMLDivElement | null>(null);
  const reqIdRef = useRef<number>(0);

  useEffect(() => {
    if (!openMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleInstitution = (id: 'commission' | 'parliament' | 'council' | 'ecb') => {
    setSelectedInstitutions((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const { fromDate, toDate } = useMemo(
    () => resolveEuTermDates(termId, customFrom, customTo),
    [termId, customFrom, customTo]
  );

  // Fetch real live counts for all 12 EU Policy Categories for the active Scope & EU Mandate Term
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

  const fetchArchivePage = useCallback(
    async (pageNum: number, mode: 'replace' | 'append') => {
      const thisReq = ++reqIdRef.current;
      setLoadingArchive(true);
      try {
        const params = new URLSearchParams({
          page: String(pageNum),
          pageSize: '40',
          scope,
          sort: sortOrder,
          institutions: selectedInstitutions.join(','),
        });
        if (selectedCategories.length > 0) {
          params.set('categories', selectedCategories.join(','));
        }
        if (search.trim()) params.set('q', search.trim());
        if (fromDate) params.set('fromDate', fromDate);
        if (toDate) params.set('toDate', toDate);

        const res = await fetch(`${apiUrl}/api/archive?${params.toString()}`);
        if (!res.ok || thisReq !== reqIdRef.current) return;
        const json = await res.json();
        if (thisReq !== reqIdRef.current) return;

        const items: EuNewsItem[] = Array.isArray(json?.items) ? json.items : [];
        if (typeof json?.archiveTotalRecords === 'number' && json.archiveTotalRecords > 1000) {
          setArchiveTotalRecords(json.archiveTotalRecords);
        }
        setArchiveMatchingTotal(Number(json?.matchingTotal || items.length));
        setArchiveTotalPages(Math.max(1, Number(json?.totalPages || 1)));
        setArchiveHasMore(Boolean(json?.hasMore));
        setArchivePage(pageNum);
        setRemoteReady(true);
        setLiveItems((prev) => {
          if (mode === 'replace') return items;
          const seen = new Set(prev.map((x) => x.title.toLowerCase()));
          const added = items.filter((x) => !seen.has(x.title.toLowerCase()));
          return [...prev, ...added];
        });
        if (mode === 'replace' && scrollRef.current) {
          scrollRef.current.scrollTop = 0;
        }
      } catch {
        // fallback cleanly
      } finally {
        if (thisReq === reqIdRef.current) setLoadingArchive(false);
      }
    },
    [apiUrl, scope, selectedCategories, selectedInstitutions, sortOrder, search, fromDate, toDate]
  );

  useEffect(() => {
    const delay = search.trim().length >= 2 ? 320 : 30;
    const timer = setTimeout(() => {
      fetchArchivePage(1, 'replace');
    }, delay);
    return () => clearTimeout(timer);
  }, [search, scope, selectedCategories, selectedInstitutions, termId, customFrom, customTo, sortOrder, fetchArchivePage]);

  const displayedItems = useMemo(
    () => (remoteReady ? liveItems : initialItems.slice(0, 40)),
    [remoteReady, liveItems, initialItems]
  );
  const dayBuckets = useMemo(() => groupByDay(displayedItems, sortOrder), [displayedItems, sortOrder]);
  const qNorm = useMemo(() => normalizeSearch(search.trim()), [search]);
  const activeTermMeta = EU_PARLIAMENTARY_TERMS.find((t) => t.id === termId);

  const handlePageJump = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(archiveTotalPages, targetPage));
    if (loadingArchive || clamped === archivePage) return;
    fetchArchivePage(clamped, 'replace');
  };

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#FFFFFF',
        fontFamily: DW_FONT,
        overflow: 'hidden',
      }}
    >
      {/* DW-Inspired Blue Scope + Search Bar */}
      <div
        style={{
          padding: '9px 20px',
          background: '#003399',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93C5FD', marginRight: 4 }}>
            In Focus
          </span>
          {SCOPE_FILTERS.map((sc) => {
            const active = scope === sc;
            return (
              <button
                key={sc}
                type="button"
                onClick={() => onScopeChange(sc)}
                style={{
                  padding: '3px 9px',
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
          {search.trim() && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              style={{
                padding: '4px 9px',
                borderRadius: 3,
                border: '1px solid #93C5FD',
                background: 'rgba(0,152,255,0.28)',
                color: '#FFFFFF',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Filter: {search.trim()} ✕
            </button>
          )}
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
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

      {/* Clean Single-Row Multi-Select Filters: Select Categories + Institutions + Sort + Stats */}
      <div
        ref={filterMenuRef}
        style={{
          padding: '8px 20px',
          borderBottom: `1px solid ${DW_COLORS.border}`,
          background: '#F8FAFC',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          position: 'relative',
          zIndex: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {/* Multi-Select Categories Popover */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'categories' ? null : 'categories'))}
              style={{
                padding: '5px 11px',
                borderRadius: 4,
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                border: `1px solid ${selectedCategories.length > 0 || openMenu === 'categories' ? DW_COLORS.euBlue : DW_COLORS.borderStrong}`,
                background: selectedCategories.length > 0 ? DW_COLORS.euBlue : '#FFFFFF',
                color: selectedCategories.length > 0 ? '#FFFFFF' : DW_COLORS.ink,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>
                {selectedCategories.length === 0
                  ? `Select Categories (All · ${(liveScopeTotal ?? archiveTotalRecords).toLocaleString()})`
                  : selectedCategories.length === 1
                  ? `Category: ${selectedCategories[0]}`
                  : `Categories (${selectedCategories.length} selected)`}
              </span>
              <span style={{ fontSize: 10 }}>{openMenu === 'categories' ? '▲' : '▼'}</span>
            </button>

            {openMenu === 'categories' && (
              <div
                style={{
                  position: 'absolute',
                  top: 34,
                  left: 0,
                  width: 310,
                  background: '#FFFFFF',
                  border: `1px solid ${DW_COLORS.borderStrong}`,
                  borderRadius: 6,
                  boxShadow: '0 12px 30px rgba(15, 23, 42, 0.16)',
                  padding: 10,
                  zIndex: 50,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingBottom: 6, borderBottom: `1px solid ${DW_COLORS.border}` }}>
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: DW_COLORS.inkSoft, textTransform: 'uppercase' }}>
                    EU Policy Categories
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCategories([])}
                    style={{ background: 'none', border: 'none', color: DW_COLORS.euBlue, fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    Reset (All)
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 300, overflowY: 'auto' }}>
                  {POLICY_CATEGORIES.map((cat) => {
                    const checked = selectedCategories.includes(cat);
                    const count = liveCategoryCounts && typeof liveCategoryCounts[cat] === 'number' ? liveCategoryCounts[cat] : null;
                    return (
                      <label
                        key={cat}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '5px 7px',
                          borderRadius: 4,
                          background: checked ? '#EFF4FB' : 'transparent',
                          cursor: 'pointer',
                          fontSize: 12,
                          fontWeight: checked ? 700 : 500,
                          color: checked ? DW_COLORS.euBlue : DW_COLORS.ink,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(cat)}
                            style={{ accentColor: DW_COLORS.euBlue, cursor: 'pointer' }}
                          />
                          {cat}
                        </span>
                        {count !== null && (
                          <span style={{ fontSize: 10.5, color: DW_COLORS.inkSoft, opacity: loadingFacets ? 0.6 : 1 }}>
                            {count.toLocaleString()}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Multi-Select Institutions Popover */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'institutions' ? null : 'institutions'))}
              style={{
                padding: '5px 11px',
                borderRadius: 4,
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                border: `1px solid ${selectedInstitutions.length < 4 || openMenu === 'institutions' ? DW_COLORS.euBlue : DW_COLORS.borderStrong}`,
                background: selectedInstitutions.length < 4 ? DW_COLORS.euBlue : '#FFFFFF',
                color: selectedInstitutions.length < 4 ? '#FFFFFF' : DW_COLORS.ink,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>
                {selectedInstitutions.length === 4
                  ? 'Institutions (All 4)'
                  : `Institutions (${selectedInstitutions.length} / 4)`}
              </span>
              <span style={{ fontSize: 10 }}>{openMenu === 'institutions' ? '▲' : '▼'}</span>
            </button>

            {openMenu === 'institutions' && (
              <div
                style={{
                  position: 'absolute',
                  top: 34,
                  left: 0,
                  width: 260,
                  background: '#FFFFFF',
                  border: `1px solid ${DW_COLORS.borderStrong}`,
                  borderRadius: 6,
                  boxShadow: '0 12px 30px rgba(15, 23, 42, 0.16)',
                  padding: 10,
                  zIndex: 50,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingBottom: 6, borderBottom: `1px solid ${DW_COLORS.border}` }}>
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: DW_COLORS.inkSoft, textTransform: 'uppercase' }}>
                    EU Institutions
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedInstitutions(['commission', 'parliament', 'council', 'ecb'])}
                    style={{ background: 'none', border: 'none', color: DW_COLORS.euBlue, fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    Select All 4
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {INSTITUTION_OPTIONS.map((inst) => {
                    const checked = selectedInstitutions.includes(inst.id);
                    return (
                      <label
                        key={inst.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '5px 7px',
                          borderRadius: 4,
                          background: checked ? '#EFF4FB' : 'transparent',
                          cursor: 'pointer',
                          fontSize: 12,
                          fontWeight: checked ? 700 : 500,
                          color: checked ? DW_COLORS.ink : DW_COLORS.inkMuted,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleInstitution(inst.id)}
                          style={{ accentColor: inst.color, cursor: 'pointer' }}
                        />
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: inst.color, flexShrink: 0 }} />
                        <span>{inst.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSortOrderChange(sortOrder === 'desc' ? 'asc' : 'desc')}
            style={{
              padding: '5px 10px',
              borderRadius: 4,
              border: `1px solid ${DW_COLORS.euBlue}`,
              background: '#EFF4FB',
              color: DW_COLORS.euBlue,
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {sortOrder === 'desc' ? '↓ Newest First' : '↑ Oldest First (Earliest)'}
          </button>

          {(selectedCategories.length > 0 || selectedInstitutions.length < 4) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategories([]);
                setSelectedInstitutions(['commission', 'parliament', 'council', 'ecb']);
              }}
              style={{
                padding: '4px 8px',
                borderRadius: 4,
                border: `1px solid ${DW_COLORS.borderStrong}`,
                background: '#FFFFFF',
                color: '#B91C1C',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Clear filters ✕
            </button>
          )}

          {activeTermMeta && termId !== 'all' && termId !== 'custom' && (
            <span style={{ fontSize: 11, color: DW_COLORS.inkSoft }}>
              {activeTermMeta.badgeLabel}
            </span>
          )}
        </div>

        <span style={{ fontSize: 11, color: DW_COLORS.inkMuted, fontWeight: 600 }}>
          {loadingArchive
            ? `Loading 40 records (Page ${archivePage})…`
            : `${archiveMatchingTotal.toLocaleString()} records · Showing ${displayedItems.length} (Page ${archivePage} / ${archiveTotalPages.toLocaleString()})`}
        </span>
      </div>

      {/* Single Clean Scrollable DW 3-Column Editorial Newsroom Grid */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '18px 24px 28px',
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
              <span style={{ fontSize: 13.5, fontWeight: 800, color: DW_COLORS.ink, letterSpacing: '-0.01em' }}>
                {bucket.label}
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: DW_COLORS.inkSoft }}>
                {bucket.items.length} report{bucket.items.length === 1 ? '' : 's'}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                gap: '18px 26px',
              }}
            >
              {bucket.items.map((item) => {
                const instColor = INST_COLOR[item.institution] || DW_COLORS.euBlue;
                const expanded = expandedId === item.id;
                const summarySource = item.fullText && item.fullText.length > 100 ? item.fullText : item.description;
                const summary = quickBrief(item.title, summarySource);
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
                      borderBottom: `1px solid ${DW_COLORS.border}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 10.5, fontWeight: 700 }}>
                      <span style={{ color: instColor, letterSpacing: '0.04em' }}>
                        {INST_LABEL[item.institution] || item.institution.toUpperCase()}
                      </span>
                      <span style={{ color: '#CBD5E1' }}>|</span>
                      <span style={{ color: DW_COLORS.inkSoft, fontWeight: 600 }}>
                        {formatDwTime(item.publishedAt)}
                      </span>
                      <span style={{ color: '#CBD5E1' }}>|</span>
                      <span style={{ color: '#334155', fontWeight: 600 }}>{scopeTag}</span>
                      {isBodyMatch && (
                        <span style={{ fontSize: 9.5, fontWeight: 700, padding: '1px 5px', borderRadius: 3, background: '#EFF4FB', color: DW_COLORS.euBlue }}>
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
                        color: DW_COLORS.ink,
                        textDecoration: 'none',
                        lineHeight: 1.32,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {item.title}
                    </a>

                    <p style={{ margin: 0, fontSize: 12.5, color: DW_COLORS.inkMuted, lineHeight: 1.5 }}>
                      {expanded ? summarySource : summary}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
                      <span style={{ fontSize: 10.5, color: DW_COLORS.inkSoft, fontWeight: 600 }}>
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
                              color: DW_COLORS.euBlue,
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
                          style={{ fontSize: 11, fontWeight: 700, color: DW_COLORS.euBlue, textDecoration: 'none' }}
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

        {/* Dual 40-by-40 Pagination + Direct Page Jump */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            paddingTop: 12,
            borderTop: `1px solid ${DW_COLORS.border}`,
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
                border: `1px solid ${DW_COLORS.borderStrong}`,
                background: archivePage <= 1 ? '#F8FAFC' : '#FFFFFF',
                color: archivePage <= 1 ? '#94A3B8' : DW_COLORS.ink,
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
                border: `1px solid ${DW_COLORS.borderStrong}`,
                background: !archiveHasMore ? '#F8FAFC' : '#FFFFFF',
                color: !archiveHasMore ? '#94A3B8' : DW_COLORS.ink,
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
                  border: `1px solid ${DW_COLORS.borderStrong}`,
                  fontSize: 11.5,
                  color: DW_COLORS.ink,
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '5px 10px',
                  borderRadius: 4,
                  border: `1px solid ${DW_COLORS.borderStrong}`,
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
                background: DW_COLORS.euBlue,
                border: `1px solid ${DW_COLORS.euBlue}`,
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 700,
                cursor: loadingArchive ? 'wait' : 'pointer',
              }}
            >
              {loadingArchive ? 'Loading 40 records…' : `Load next 40 below (Page ${archivePage + 1})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
