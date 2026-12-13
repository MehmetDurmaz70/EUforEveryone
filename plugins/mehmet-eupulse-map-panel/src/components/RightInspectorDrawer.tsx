import React, { useMemo, useState } from 'react';
import { summarizeTextRank, summarizeTfIdf } from '../ai/clientAiEngine';
import { BY_ISO3, INSTITUTION_COLORS, INSTITUTION_LABELS } from '../data/countryLookup';
import {
  DrawerSelection,
  EuInstitution,
  EuNewsItem,
  LegislativeProcedure,
  MepMember,
  PoliticalGroupInfo,
} from '../types';
import { OlpProcedureTracker } from './OlpProcedureTracker';
import { ParliamentHemicycle } from './ParliamentHemicycle';

interface Props {
  selection: DrawerSelection;
  news: EuNewsItem[];
  institutions: EuInstitution[];
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  procedures: LegislativeProcedure[];
  summarizerMode: 'textrank' | 'tfidf';
  showAiBenchmark: boolean;
  onSummarizerModeChange: (mode: 'textrank' | 'tfidf') => void;
  onSelectCountry: (iso3: string, name: string) => void;
  onSelectProcedure: (procedureId: string) => void;
  onClose: () => void;
}

export const RightInspectorDrawer: React.FC<Props> = ({
  selection,
  news,
  institutions,
  meps,
  politicalGroups,
  procedures,
  summarizerMode,
  showAiBenchmark,
  onSummarizerModeChange,
  onSelectCountry,
  onSelectProcedure,
  onClose,
}) => {
  const [partyFilter, setPartyFilter] = useState<string>('ALL');
  const [aiRunCounter, setAiRunCounter] = useState<number>(0);

  const corpusTexts = useMemo(() => news.map((n) => `${n.title}. ${n.description}`), [news]);

  if (!selection) return null;

  const renderNewsCard = (item: EuNewsItem) => {
    // Pass title as excludeTitle so client-side AI distills body facts instead of repeating headline
    const tr = summarizeTextRank(item.description || item.title, 2, item.title);
    const tf = summarizeTfIdf(item.description || item.title, corpusTexts, 2, item.title);
    const activeSummary = summarizerMode === 'textrank' ? tr : tf;
    const instColor = INSTITUTION_COLORS[item.institution] || '#2563EB';
    const linkedProc = item.procedureRef
      ? procedures.find((p) => p.reference.toUpperCase() === item.procedureRef?.toUpperCase())
      : undefined;

    return (
      <div
        key={`${item.id}-${aiRunCounter}`}
        style={{
          background: '#141A24',
          border: '1px solid #263042',
          borderLeft: `3px solid ${instColor}`,
          borderRadius: 6,
          padding: '10px 11px',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: 3,
              background: `${instColor}24`,
              color: instColor,
            }}
          >
            {item.institutionName || INSTITUTION_LABELS[item.institution]}
          </span>
          <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#94A3B8' }}>
            {item.policyArea} · {new Date(item.publishedAt).toLocaleDateString()}
          </span>
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: 12.5,
            fontWeight: 700,
            color: '#F8FAFC',
            textDecoration: 'none',
            lineHeight: 1.38,
          }}
        >
          {item.title} ↗
        </a>

        {/* Clean Client-Side AI Summary Box */}
        <div
          style={{
            background: '#0E131B',
            border: '1px solid #263042',
            borderRadius: 5,
            padding: '7px 9px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ fontSize: 9.5, fontWeight: 700, color: '#60A5FA', letterSpacing: '0.04em' }}>
              CLIENT-SIDE AI BRIEF ({summarizerMode.toUpperCase()})
            </span>
            <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#94A3B8' }}>
              {activeSummary.latencyMs}ms
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: '#CBD5E1', lineHeight: 1.46 }}>{activeSummary.summary}</div>

          {showAiBenchmark && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 6, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {activeSummary.keywords.slice(0, 3).map((kw) => (
                  <span
                    key={kw}
                    style={{
                      fontSize: 9.5,
                      padding: '1px 5px',
                      borderRadius: 3,
                      background: '#1E293B',
                      color: '#CBD5E1',
                      fontFamily: 'monospace',
                    }}
                  >
                    #{kw}
                  </span>
                ))}
              </div>
              <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#64748B' }}>
                TR {tr.latencyMs}ms vs TF-IDF {tf.latencyMs}ms
              </span>
            </div>
          )}
        </div>

        {linkedProc && (
          <button
            type="button"
            onClick={() => onSelectProcedure(linkedProc.id)}
            style={{
              alignSelf: 'flex-start',
              fontSize: 10.5,
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: 4,
              background: '#1E293B',
              border: '1px solid #7C3AED',
              color: '#D8B4FE',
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
        top: 52,
        right: 12,
        bottom: 52,
        width: 400,
        maxWidth: 'calc(100% - 24px)',
        background: '#11161F',
        border: '1px solid #2A3444',
        borderRadius: 8,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 18,
        boxShadow: '0 14px 36px rgba(0,0,0,0.55)',
        overflow: 'hidden',
      }}
    >
      {/* Drawer Header */}
      <div
        style={{
          padding: '11px 14px',
          borderBottom: '1px solid #263042',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          background: '#141A24',
        }}
      >
        <div>
          {selection.kind === 'country' && (
            <>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#F8FAFC', fontFamily: 'Georgia, serif' }}>
                {selection.name}
              </div>
              <div style={{ fontSize: 10.5, color: '#94A3B8', fontFamily: 'monospace' }}>
                {selection.iso3} · {BY_ISO3.get(selection.iso3)?.isEuMember ? 'EU-27 Member State' : BY_ISO3.get(selection.iso3)?.region || 'Global Partner'}
              </div>
            </>
          )}
          {selection.kind === 'institution' && (() => {
            const inst = institutions.find((i) => i.id === selection.id);
            return (
              <>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: '#F8FAFC', fontFamily: 'Georgia, serif' }}>
                  {inst?.name || selection.id}
                </div>
                <div style={{ fontSize: 10.5, color: '#94A3B8', fontFamily: 'monospace' }}>
                  {inst?.city} · {inst?.treatyBasis}
                </div>
              </>
            );
          })()}
          {selection.kind === 'legislation' && (
            <>
              <div style={{ fontSize: 15.5, fontWeight: 700, color: '#F8FAFC', fontFamily: 'Georgia, serif' }}>
                EU Laws &amp; Roll-Call Votes
              </div>
              <div style={{ fontSize: 10.5, color: '#94A3B8', fontFamily: 'monospace' }}>
                Ordinary Legislative Procedure (OLP)
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            width: 26,
            height: 26,
            borderRadius: 5,
            border: '1px solid #334155',
            background: '#1E293B',
            color: '#E2E8F0',
            cursor: 'pointer',
            fontWeight: 700,
          }}
        >
          ✕
        </button>
      </div>

      {/* Drawer Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* MODE 1: COUNTRY BRIEFING */}
        {selection.kind === 'country' && (() => {
          const countryNews = news.filter((n) => n.countries.includes(selection.iso3));
          const activeInsts = Array.from(new Set(countryNews.map((n) => n.institution)));
          const relatedProcs = procedures.filter((p) => p.affectedCountries.includes(selection.iso3));

          return (
            <>
              <div
                style={{
                  background: '#141A24',
                  border: activeInsts.length >= 2 ? '1px solid #0891B2' : '1px solid #263042',
                  borderRadius: 6,
                  padding: '8px 10px',
                }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 700, color: activeInsts.length >= 2 ? '#22D3EE' : '#CBD5E1' }}>
                  {activeInsts.length >= 2
                    ? `Multi-Institution Activity (${activeInsts.length} EU Bodies Active)`
                    : activeInsts.length === 1
                    ? '1 EU Institution Active in Selected Range'
                    : 'No Bulletins in Current Time Window'}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                  {activeInsts.map((inst) => (
                    <span
                      key={inst}
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 3,
                        background: `${INSTITUTION_COLORS[inst]}28`,
                        color: INSTITUTION_COLORS[inst],
                      }}
                    >
                      {INSTITUTION_LABELS[inst]}
                    </span>
                  ))}
                </div>
              </div>

              {/* AI Summarizer method toggle + Re-run AI button */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>AI Summarizer:</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['textrank', 'tfidf'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onSummarizerModeChange(m)}
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        border: '1px solid #334155',
                        background: summarizerMode === m ? '#2563EB' : '#141A24',
                        color: summarizerMode === m ? '#FFF' : '#CBD5E1',
                      }}
                    >
                      {m === 'textrank' ? 'TextRank' : 'TF-IDF'}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAiRunCounter((c) => c + 1)}
                    title="Re-run client-side AI summarizer & latency measurement"
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      border: '1px solid #334155',
                      background: '#1E293B',
                      color: '#93C5FD',
                    }}
                  >
                    ↻ Re-run
                  </button>
                </div>
              </div>

              {relatedProcs.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
                    Linked EU Laws ({relatedProcs.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {relatedProcs.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectProcedure(p.id)}
                        style={{
                          fontSize: 10.5,
                          padding: '3px 8px',
                          borderRadius: 4,
                          background: '#1E293B',
                          border: '1px solid #7C3AED',
                          color: '#E9D5FF',
                          cursor: 'pointer',
                        }}
                      >
                        {p.shortTitle} →
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {countryNews.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {countryNews.map(renderNewsCard)}
                </div>
              ) : (
                <div style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.5 }}>
                  No bulletins for <strong>{selection.name}</strong> inside the current Grafana time range. Try widening Grafana&apos;s top-right time range to <strong>Last 30 days</strong> or <strong>Last 1 year</strong> to see global EU projects and agreements.
                </div>
              )}
            </>
          );
        })()}

        {/* MODE 2: INSTITUTION + HEMICYCLE */}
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
              <div
                style={{
                  background: '#141A24',
                  border: '1px solid #263042',
                  borderTop: `3px solid ${inst.color}`,
                  borderRadius: 6,
                  padding: '9px 10px',
                }}
              >
                {inst.plainEnglishTagline && (
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: inst.color, marginBottom: 4 }}>
                    {inst.plainEnglishTagline}
                  </div>
                )}
                <div style={{ fontSize: 11.5, color: '#E2E8F0', lineHeight: 1.48 }}>{inst.roleSummary}</div>
                <div style={{ fontSize: 10.5, color: '#93C5FD', marginTop: 6 }}>
                  <strong>OLP Role:</strong> {inst.olpRole}
                </div>
              </div>

              {inst.id === 'parliament' ? (
                <ParliamentHemicycle
                  meps={meps}
                  politicalGroups={politicalGroups}
                  onSelectCountry={onSelectCountry}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#E2E8F0' }}>
                      Key Members ({visibleLeaders.length})
                    </span>
                    <select
                      value={partyFilter}
                      onChange={(e) => setPartyFilter(e.target.value)}
                      style={{
                        fontSize: 10.5,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: '#0E131B',
                        color: '#E2E8F0',
                        border: '1px solid #334155',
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

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 200, overflowY: 'auto' }}>
                    {visibleLeaders.map((m, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 5,
                          background: '#141A24',
                          border: '1px solid #263042',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#F8FAFC' }}>{m.name}</span>
                          <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#93C5FD' }}>
                            {m.partyFamily}
                          </span>
                        </div>
                        <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>
                          {m.role} ·{' '}
                          <button
                            type="button"
                            onClick={() => onSelectCountry(m.countryCode, m.countryName)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#60A5FA',
                              cursor: 'pointer',
                              padding: 0,
                              fontSize: 10.5,
                            }}
                          >
                            {m.countryName}
                          </button>
                        </div>
                        {m.bio && (
                          <div style={{ fontSize: 10.5, color: '#CBD5E1', marginTop: 4, lineHeight: 1.4 }}>
                            {m.bio}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
                  Recent {inst.shortName} Bulletins ({instNews.length})
                </div>
                {instNews.slice(0, 8).map(renderNewsCard)}
              </div>
            </>
          );
        })()}

        {/* MODE 3: OLP LEGISLATION */}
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
