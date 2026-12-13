import React, { useEffect, useMemo, useState } from 'react';
import { summarizeTextRank, summarizeTfIdf } from '../ai/clientAiEngine';
import { BY_ISO3, getCountryRegions, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import { DW_COLORS, DW_FONT } from '../theme/dwTokens';
import {
  DrawerSelection,
  EuInstitution,
  EuNewsItem,
  LegislativeProcedure,
  MepMember,
  PoliticalGroupInfo,
} from '../types';
import { InstitutionLogoImg, PortraitAvatar } from './EuBranding';
import { OlpProcedureTracker } from './OlpProcedureTracker';
import { ParliamentHemicycle } from './ParliamentHemicycle';

interface Props {
  selection: DrawerSelection;
  news: EuNewsItem[];
  institutions: EuInstitution[];
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  procedures: LegislativeProcedure[];
  apiUrl: string;
  summarizerMode: 'textrank' | 'tfidf';
  sortOrder: 'desc' | 'asc';
  fromDate?: string;
  toDate?: string;
  onSortOrderChange: (sort: 'desc' | 'asc') => void;
  onCountryTotalResolved?: (iso3: string, total: number) => void;
  onOpenInNewsArchive?: (opts: { query?: string; scope?: string }) => void;
  onSummarizerModeChange: (mode: 'textrank' | 'tfidf') => void;
  onSelectCountry: (iso3: string, name: string) => void;
  onSelectProcedure: (procedureId: string) => void;
  onClose: () => void;
}

function resolveCountryRegionalScope(iso3: string): { scope: string; label: string; isEu: boolean } {
  const meta = BY_ISO3.get(iso3);
  if (meta?.isEuMember) {
    return { scope: 'EU-Wide', label: 'EU-Wide (All 27)', isEu: true };
  }
  const regs = getCountryRegions(iso3);
  const canonicalOrder = ['Africa', 'Middle East', 'Black Sea', 'Western Balkans', 'Indo-Pacific', 'Americas'];
  for (const r of regs) {
    const mapped = r === 'MENA' ? 'Middle East' : r === 'Asia-Pacific' ? 'Indo-Pacific' : r;
    if (canonicalOrder.includes(mapped)) {
      return { scope: mapped, label: `Regional · ${mapped}`, isEu: false };
    }
  }
  const fallback = meta?.region === 'MENA' ? 'Middle East' : meta?.region === 'Asia-Pacific' ? 'Indo-Pacific' : meta?.region || 'Global';
  return { scope: fallback, label: `Regional · ${fallback}`, isEu: false };
}

export const RightInspectorDrawer: React.FC<Props> = ({
  selection,
  news,
  institutions,
  meps,
  politicalGroups,
  procedures,
  apiUrl,
  summarizerMode,
  sortOrder,
  fromDate,
  toDate,
  onSortOrderChange,
  onCountryTotalResolved,
  onOpenInNewsArchive,
  onSummarizerModeChange,
  onSelectCountry,
  onSelectProcedure,
  onClose,
}) => {
  const [partyFilter, setPartyFilter] = useState<string>('ALL');
  const [countryTab, setCountryTab] = useState<'direct' | 'regional'>('direct');
  const [deepCountryItems, setDeepCountryItems] = useState<EuNewsItem[]>([]);
  const [deepCountryTotal, setDeepCountryTotal] = useState<number>(0);
  const [deepCountryPage, setDeepCountryPage] = useState<number>(1);
  const [deepCountryHasMore, setDeepCountryHasMore] = useState<boolean>(false);
  const [loadingDeepCountry, setLoadingDeepCountry] = useState<boolean>(false);

  const [regionalItems, setRegionalItems] = useState<EuNewsItem[]>([]);
  const [regionalTotal, setRegionalTotal] = useState<number>(0);
  const [regionalPage, setRegionalPage] = useState<number>(1);
  const [regionalHasMore, setRegionalHasMore] = useState<boolean>(false);
  const [loadingRegional, setLoadingRegional] = useState<boolean>(false);

  useEffect(() => {
    setCountryTab('direct');
    setDeepCountryItems([]);
    setDeepCountryTotal(0);
    setDeepCountryPage(1);
    setDeepCountryHasMore(false);
    setRegionalItems([]);
    setRegionalTotal(0);
    setRegionalPage(1);
    setRegionalHasMore(false);

    if (!selection || selection.kind !== 'country') return;
    let cancelled = false;
    setLoadingDeepCountry(true);
    setLoadingRegional(true);

    const qs = new URLSearchParams({ page: '1', pageSize: '40', sort: sortOrder });
    if (fromDate) qs.set('fromDate', fromDate);
    if (toDate) qs.set('toDate', toDate);

    // 1. Live direct country archive
    fetch(`${apiUrl}/api/country/${encodeURIComponent(selection.iso3)}/archive?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (Array.isArray(d?.items)) {
          const total = Number(d.matchingTotal || d.items.length);
          setDeepCountryItems(d.items);
          setDeepCountryTotal(total);
          setDeepCountryHasMore(Boolean(d.hasMore));
          if (total > 0) onCountryTotalResolved?.(selection.iso3, total);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDeepCountry(false);
      });

    // 2. Live accurate regional (or EU-Wide for EU-27 members ONLY!) archive
    const regInfo = resolveCountryRegionalScope(selection.iso3);
    const rQs = new URLSearchParams({
      scope: regInfo.scope,
      page: '1',
      pageSize: '40',
      sort: sortOrder,
    });
    if (fromDate) rQs.set('fromDate', fromDate);
    if (toDate) rQs.set('toDate', toDate);

    fetch(`${apiUrl}/api/archive?${rQs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (Array.isArray(d?.items)) {
          setRegionalItems(d.items);
          setRegionalTotal(Number(d.matchingTotal || d.items.length));
          setRegionalHasMore(Boolean(d.hasMore));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingRegional(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selection, apiUrl, sortOrder, fromDate, toDate]);

  const loadMoreRegionalArchive = () => {
    if (!selection || selection.kind !== 'country' || loadingRegional) return;
    const regInfo = resolveCountryRegionalScope(selection.iso3);
    const nextPage = regionalPage + 1;
    setLoadingRegional(true);
    const rQs = new URLSearchParams({
      scope: regInfo.scope,
      page: String(nextPage),
      pageSize: '40',
      sort: sortOrder,
    });
    if (fromDate) rQs.set('fromDate', fromDate);
    if (toDate) rQs.set('toDate', toDate);
    fetch(`${apiUrl}/api/archive?${rQs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.items)) {
          setRegionalItems((prev) => {
            const seen = new Set(prev.map((x) => x.title.toLowerCase()));
            const added = d.items.filter((x: EuNewsItem) => !seen.has(x.title.toLowerCase()));
            return [...prev, ...added];
          });
          setRegionalPage(nextPage);
          setRegionalHasMore(Boolean(d.hasMore));
        }
      })
      .catch(() => {})
      .finally(() => setLoadingRegional(false));
  };

  const loadMoreCountryArchive = () => {
    if (!selection || selection.kind !== 'country' || loadingDeepCountry) return;
    const nextPage = deepCountryPage + 1;
    setLoadingDeepCountry(true);
    const qs = new URLSearchParams({ page: String(nextPage), pageSize: '40', sort: sortOrder });
    if (fromDate) qs.set('fromDate', fromDate);
    if (toDate) qs.set('toDate', toDate);
    fetch(`${apiUrl}/api/country/${encodeURIComponent(selection.iso3)}/archive?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.items)) {
          setDeepCountryItems((prev) => {
            const seen = new Set(prev.map((x) => x.title.toLowerCase()));
            const added = d.items.filter((x: EuNewsItem) => !seen.has(x.title.toLowerCase()));
            return [...prev, ...added];
          });
          setDeepCountryPage(nextPage);
          setDeepCountryHasMore(Boolean(d.hasMore));
        }
      })
      .catch(() => {})
      .finally(() => setLoadingDeepCountry(false));
  };

  const corpusTexts = useMemo(() => news.map((n) => `${n.title}. ${n.fullText || n.description}`), [news]);

  if (!selection) return null;

  const renderNewsCard = (item: EuNewsItem) => {
    const sourceText = item.fullText && item.fullText.length > 100 ? item.fullText : item.description || item.title;
    const summaryObj =
      summarizerMode === 'textrank'
        ? summarizeTextRank(sourceText, 2, item.title)
        : summarizeTfIdf(sourceText, corpusTexts, 2, item.title);
    const instColor = INSTITUTION_COLORS[item.institution] || '#003399';
    const linkedProc = item.procedureRef
      ? procedures.find((p) => p.reference.toUpperCase() === item.procedureRef?.toUpperCase())
      : undefined;

    return (
      <div
        key={item.id}
        style={{
          background: '#FFFFFF',
          borderBottom: `1px solid ${DW_COLORS.border}`,
          borderLeft: `3px solid ${instColor}`,
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          fontFamily: DW_FONT,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: instColor }}>
            {item.institutionName || INSTITUTION_LABELS[item.institution]}
            {item.geoScope === 'eu-wide' ? ' · EU-WIDE' : item.geoScope === 'region' ? ` · ${item.region.toUpperCase()}` : ''}
          </span>
          <span style={{ fontSize: 10.5, color: DW_COLORS.inkSoft, fontWeight: 600 }}>
            {new Date(item.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: 13.5,
            fontWeight: 700,
            color: DW_COLORS.ink,
            textDecoration: 'none',
            lineHeight: 1.35,
            letterSpacing: '-0.01em',
          }}
        >
          {item.title} ↗
        </a>

        <div
          style={{
            background: '#F8FAFC',
            padding: '7px 9px',
            borderLeft: `2px solid ${DW_COLORS.borderStrong}`,
            fontSize: 11.5,
            color: '#334155',
            lineHeight: 1.5,
          }}
        >
          <span style={{ fontSize: 9.5, fontWeight: 800, color: DW_COLORS.euBlue, letterSpacing: '0.05em', display: 'block', marginBottom: 2 }}>
            {item.fullText ? 'AI BRIEF (FULL TEXT)' : 'AI BRIEF'}
          </span>
          {summaryObj.summary}
        </div>

        {linkedProc && (
          <button
            type="button"
            onClick={() => onSelectProcedure(linkedProc.id)}
            style={{
              alignSelf: 'flex-start',
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: 4,
              background: '#EFF4FB',
              border: '1px solid #BFDBFE',
              color: '#003399',
              cursor: 'pointer',
            }}
          >
            Track Law {linkedProc.reference} →
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 56,
        right: 14,
        bottom: 14,
        width: 415,
        maxWidth: 'calc(100% - 28px)',
        background: '#FFFFFF',
        border: '1px solid #CBD5E1',
        borderRadius: 10,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 18,
        boxShadow: '0 14px 36px rgba(15,23,42,0.14)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '12px 15px',
          borderBottom: `1px solid ${DW_COLORS.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          background: '#F8FAFC',
          fontFamily: DW_FONT,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {selection.kind === 'institution' && <InstitutionLogoImg id={selection.id} size={30} />}
          <div>
            {selection.kind === 'country' && (
              <>
                <div style={{ fontSize: 18, fontWeight: 800, color: DW_COLORS.ink, letterSpacing: '-0.02em' }}>
                  {selection.name}
                </div>
                <div style={{ fontSize: 11, color: DW_COLORS.inkSoft, fontWeight: 600 }}>
                  {getCountryRegions(selection.iso3).join(' · ')}
                </div>
              </>
            )}
            {selection.kind === 'scope' && (
              <>
                <div style={{ fontSize: 18, fontWeight: 800, color: DW_COLORS.ink, letterSpacing: '-0.02em' }}>
                  {selection.label}
                </div>
                <div style={{ fontSize: 11, color: DW_COLORS.inkSoft, fontWeight: 600 }}>
                  {selection.scopeType === 'eu-wide'
                    ? 'Union-wide policies, monetary & institutional decisions (All 27)'
                    : 'Regional & cross-border EU diplomatic and aid bulletins'}
                </div>
              </>
            )}
            {selection.kind === 'institution' && (() => {
              const inst = institutions.find((i) => i.id === selection.id);
              return (
                <>
                  <div style={{ fontSize: 16.5, fontWeight: 800, color: DW_COLORS.ink, letterSpacing: '-0.02em' }}>
                    {inst?.name || selection.id}
                  </div>
                  <div style={{ fontSize: 11, color: DW_COLORS.inkSoft, fontWeight: 600 }}>
                    {inst?.city} · {inst?.treatyBasis}
                  </div>
                </>
              );
            })()}
            {selection.kind === 'legislation' && (
              <>
                <div style={{ fontSize: 16.5, fontWeight: 800, color: DW_COLORS.ink, letterSpacing: '-0.02em' }}>
                  EU Laws &amp; Votes
                </div>
                <div style={{ fontSize: 11, color: DW_COLORS.inkSoft }}>EU Legislative Observatory</div>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            width: 28,
            height: 28,
            borderRadius: 6,
            border: '1px solid #CBD5E1',
            background: '#FFFFFF',
            color: '#334155',
            cursor: 'pointer',
            fontWeight: 700,
          }}
        >
          ✕
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 14, background: '#F7F9FC' }}>
        {selection.kind === 'scope' && (() => {
          const target = selection.label.toLowerCase();
          const scopeNews = news.filter((n) => {
            if (selection.scopeType === 'eu-wide') {
              return n.geoScope === 'eu-wide' || n.region === 'EU-Wide' || (n.regions || []).includes('EU-Wide');
            }
            const regs = [n.region, ...(n.regions || [])].map((r) => r.toLowerCase());
            if (target.includes('middle east')) {
              return regs.some((r) => r.includes('middle east') || r === 'mena');
            }
            return regs.some((r) => r.includes(target));
          });

          return (
            <>
              <div style={{ fontSize: 12, fontWeight: 700, color: DW_COLORS.ink, fontFamily: DW_FONT }}>
                {scopeNews.length} Official EU Bulletins in {selection.label}
              </div>
              {scopeNews.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {scopeNews.slice(0, 35).map(renderNewsCard)}
                </div>
              ) : (
                <div style={{ fontSize: 12, color: DW_COLORS.inkSoft, fontFamily: DW_FONT }}>
                  No bulletins found in this scope for the current Grafana time range.
                </div>
              )}
            </>
          );
        })()}

        {selection.kind === 'country' && (() => {
          const regInfo = resolveCountryRegionalScope(selection.iso3);
          const localDirect = sortOrder === 'desc' ? news.filter((n) => n.countries.includes(selection.iso3)) : [];
          const directSeen = new Set<string>();
          const directNews = [...localDirect, ...deepCountryItems]
            .filter((item) => {
              const k = item.title.toLowerCase().trim();
              if (directSeen.has(k)) return false;
              directSeen.add(k);
              return true;
            })
            .sort((a, b) =>
              sortOrder === 'asc'
                ? new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
                : new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
            );
          const regionalDisplayList = regionalItems.length > 0 ? regionalItems : [];
          const activeList = countryTab === 'direct' ? directNews : regionalDisplayList;
          const activeInsts = Array.from(new Set(directNews.map((n) => n.institution)));
          const relatedProcs = procedures.filter((p) => p.affectedCountries.includes(selection.iso3));
          const unifiedDirectCount = deepCountryTotal > 0 ? deepCountryTotal : directNews.length;
          const unifiedRegionalCount = regionalTotal > 0 ? regionalTotal : regionalDisplayList.length;

          return (
            <>
              {/* Clean 2-Tab Separation: Direct Country vs True Region (or EU-Wide for EU-27 Members ONLY!) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontFamily: DW_FONT }}>
                <button
                  type="button"
                  onClick={() => setCountryTab('direct')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: countryTab === 'direct' ? DW_COLORS.euBlue : '#FFFFFF',
                    border: countryTab === 'direct' ? `1px solid ${DW_COLORS.euBlue}` : `1px solid ${DW_COLORS.borderStrong}`,
                    color: countryTab === 'direct' ? '#FFFFFF' : DW_COLORS.ink,
                  }}
                >
                  Direct {selection.name} ({unifiedDirectCount.toLocaleString()})
                </button>
                <button
                  type="button"
                  onClick={() => setCountryTab('regional')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: countryTab === 'regional' ? DW_COLORS.euBlue : '#FFFFFF',
                    border: countryTab === 'regional' ? `1px solid ${DW_COLORS.euBlue}` : `1px solid ${DW_COLORS.borderStrong}`,
                    color: countryTab === 'regional' ? '#FFFFFF' : DW_COLORS.ink,
                  }}
                >
                  {regInfo.label} ({loadingRegional && unifiedRegionalCount === 0 ? '…' : unifiedRegionalCount.toLocaleString()})
                </button>
              </div>

              {activeInsts.length > 0 && countryTab === 'direct' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontFamily: DW_FONT }}>
                  {activeInsts.map((inst) => (
                    <span
                      key={inst}
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 3,
                        background: '#EFF4FB',
                        color: DW_COLORS.euBlue,
                      }}
                    >
                      {INSTITUTION_LABELS[inst]}
                    </span>
                  ))}
                </div>
              )}

              {/* Subtle AI method switch */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: DW_FONT }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: DW_COLORS.inkSoft, textTransform: 'uppercase' }}>AI Summarizer</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['textrank', 'tfidf'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onSummarizerModeChange(m)}
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 3,
                        cursor: 'pointer',
                        border: `1px solid ${DW_COLORS.borderStrong}`,
                        background: summarizerMode === m ? DW_COLORS.euBlue : '#FFFFFF',
                        color: summarizerMode === m ? '#FFFFFF' : '#334155',
                      }}
                    >
                      {m === 'textrank' ? 'TextRank' : 'TF-IDF'}
                    </button>
                  ))}
                </div>
              </div>

              {relatedProcs.length > 0 && countryTab === 'direct' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontFamily: DW_FONT }}>
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: DW_COLORS.inkSoft, textTransform: 'uppercase' }}>
                    Related EU Laws ({relatedProcs.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {relatedProcs.slice(0, 6).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectProcedure(p.id)}
                        style={{
                          fontSize: 11,
                          padding: '4px 8px',
                          borderRadius: 3,
                          background: '#FFFFFF',
                          border: `1px solid ${DW_COLORS.borderStrong}`,
                          color: DW_COLORS.euBlue,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {p.shortTitle} →
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(countryTab === 'direct' ? loadingDeepCountry || deepCountryTotal > 0 : loadingRegional || regionalTotal > 0) && (
                <div style={{ fontSize: 11, color: DW_COLORS.inkSoft, fontFamily: DW_FONT, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span>
                    {countryTab === 'direct'
                      ? loadingDeepCountry
                        ? `Loading 40 ${selection.name} records…`
                        : `Showing ${directNews.length} of ${deepCountryTotal.toLocaleString()}`
                      : loadingRegional
                      ? `Loading 40 ${regInfo.scope} records…`
                      : `Showing ${regionalDisplayList.length} of ${regionalTotal.toLocaleString()}`}
                  </span>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    {onOpenInNewsArchive && (
                      <button
                        type="button"
                        onClick={() =>
                          countryTab === 'direct'
                            ? onOpenInNewsArchive({ query: selection.name, scope: 'All Scopes' })
                            : onOpenInNewsArchive({ query: '', scope: regInfo.scope })
                        }
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 3,
                          border: `1px solid ${DW_COLORS.euBlue}`,
                          background: '#EFF4FB',
                          color: DW_COLORS.euBlue,
                          cursor: 'pointer',
                        }}
                      >
                        Full Archive →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSortOrderChange(sortOrder === 'desc' ? 'asc' : 'desc')}
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 3,
                        border: `1px solid ${DW_COLORS.borderStrong}`,
                        background: '#FFFFFF',
                        color: '#334155',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {sortOrder === 'desc' ? '↓ Newest' : '↑ Oldest'}
                    </button>
                  </div>
                </div>
              )}

              {activeList.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeList.map(renderNewsCard)}
                  {countryTab === 'direct' && deepCountryHasMore && (
                    <button
                      type="button"
                      disabled={loadingDeepCountry}
                      onClick={loadMoreCountryArchive}
                      style={{
                        marginTop: 6,
                        padding: '8px 12px',
                        borderRadius: 4,
                        background: '#FFFFFF',
                        border: `1px solid ${DW_COLORS.euBlue}`,
                        color: DW_COLORS.euBlue,
                        fontSize: 11.5,
                        fontWeight: 700,
                        fontFamily: DW_FONT,
                        cursor: loadingDeepCountry ? 'wait' : 'pointer',
                      }}
                    >
                      {loadingDeepCountry
                        ? 'Loading next 40 records…'
                        : `Load next 40 ${selection.name} reports (Page ${deepCountryPage + 1})`}
                    </button>
                  )}
                  {countryTab === 'regional' && regionalHasMore && (
                    <button
                      type="button"
                      disabled={loadingRegional}
                      onClick={loadMoreRegionalArchive}
                      style={{
                        marginTop: 6,
                        padding: '8px 12px',
                        borderRadius: 4,
                        background: '#FFFFFF',
                        border: `1px solid ${DW_COLORS.euBlue}`,
                        color: DW_COLORS.euBlue,
                        fontSize: 11.5,
                        fontWeight: 700,
                        fontFamily: DW_FONT,
                        cursor: loadingRegional ? 'wait' : 'pointer',
                      }}
                    >
                      {loadingRegional
                        ? 'Loading next 40 records…'
                        : `Load next 40 ${regInfo.scope} reports (Page ${regionalPage + 1})`}
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: 12, color: DW_COLORS.inkSoft, lineHeight: 1.55, fontFamily: DW_FONT }}>
                  {countryTab === 'direct'
                    ? loadingDeepCountry
                      ? `Loading ${selection.name} records…`
                      : `No direct EU bulletins explicitly name ${selection.name} inside the active time range. Check the "${regInfo.label}" tab or widen the EU Term.`
                    : loadingRegional
                    ? `Loading ${regInfo.scope} records…`
                    : `No regional bulletins matched for ${regInfo.scope} in this window.`}
                </div>
              )}
            </>
          );
        })()}

        {selection.kind === 'institution' && (() => {
          const inst = institutions.find((i) => i.id === selection.id);
          if (!inst) return null;
          const instNews = news.filter((n) => n.institution === inst.id);
          const parties = Array.from(new Set(inst.leadership.map((l) => l.partyFamily)));
          const visibleLeaders =
            partyFilter === 'ALL'
              ? inst.leadership
              : inst.leadership.filter((l) => l.partyFamily === partyFilter);

          return (
            <>
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 8, padding: 12 }}>
                {inst.plainEnglishTagline && (
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#003399', marginBottom: 4 }}>
                    {inst.plainEnglishTagline}
                  </div>
                )}
                <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.5 }}>{inst.roleSummary}</div>
              </div>

              {inst.id === 'parliament' ? (
                <ParliamentHemicycle
                  meps={meps}
                  politicalGroups={politicalGroups}
                  procedures={procedures}
                  apiUrl={apiUrl}
                  onSelectCountry={onSelectCountry}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>
                      Leadership ({visibleLeaders.length})
                    </span>
                    <select
                      value={partyFilter}
                      onChange={(e) => setPartyFilter(e.target.value)}
                      style={{
                        fontSize: 11,
                        padding: '3px 7px',
                        borderRadius: 5,
                        background: '#FFFFFF',
                        color: '#0F172A',
                        border: '1px solid #CBD5E1',
                      }}
                    >
                      <option value="ALL">All Families</option>
                      {parties.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 260, overflowY: 'auto' }}>
                    {visibleLeaders.map((m, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: 10,
                          borderRadius: 7,
                          background: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          display: 'flex',
                          gap: 10,
                          alignItems: 'flex-start',
                        }}
                      >
                        <PortraitAvatar name={m.name} directUrl={m.photoUrl} apiUrl={apiUrl} size={42} accentColor="#003399" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>{m.name}</span>
                            <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#003399', fontWeight: 700 }}>{m.partyFamily}</span>
                          </div>
                          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                            {m.role} · <span style={{ color: '#64748B', fontWeight: 600 }}>{m.countryName}</span>
                          </div>
                          {m.bio && <div style={{ fontSize: 11, color: '#334155', marginTop: 4, lineHeight: 1.45 }}>{m.bio}</div>}
                          <div style={{ marginTop: 5 }}>
                            <a
                              href={m.officialProfileUrl || inst.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: '#003399', fontSize: 11, fontWeight: 700, textDecoration: 'none' }}
                            >
                              {m.partyFamily === 'Intergovernmental' ? 'Official Page ↗' : 'Official Biography ↗'}
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
                  Recent {inst.shortName} Reports ({instNews.length})
                </div>
                {instNews.slice(0, 8).map(renderNewsCard)}
              </div>
            </>
          );
        })()}

        {selection.kind === 'legislation' && (
          <OlpProcedureTracker
            procedures={procedures}
            initialProcedureId={selection.procedureId}
            onSelectCountry={onSelectCountry}
          />
        )}
      </div>
    </div>
  );
};
