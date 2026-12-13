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

  const corpusTexts = useMemo(() => news.map((n) => `${n.title}. ${n.description}`), [news]);

  if (!selection) return null;

  const renderNewsCard = (item: EuNewsItem) => {
    const fullText = `${item.title}. ${item.description}`;
    const tr = summarizeTextRank(fullText, 2);
    const tf = summarizeTfIdf(fullText, corpusTexts, 2);
    const activeSummary = summarizerMode === 'textrank' ? tr : tf;
    const instColor = INSTITUTION_COLORS[item.institution] || '#3B82F6';
    const linkedProc = item.procedureRef
      ? procedures.find((p) => p.reference.toUpperCase() === item.procedureRef?.toUpperCase())
      : undefined;

    return (
      <div
        key={item.id}
        style={{
          background: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.18)',
          borderLeft: `3px solid ${instColor}`,
          borderRadius: 8,
          padding: '9px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: 4,
              background: `${instColor}28`,
              color: instColor,
            }}
          >
            {INSTITUTION_LABELS[item.institution] || item.institutionName}
          </span>
          <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#94A3B8' }}>
            {item.policyArea} • {new Date(item.publishedAt).toLocaleDateString()}
          </span>
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: '#F8FAFC',
            textDecoration: 'none',
            lineHeight: 1.35,
          }}
        >
          {item.title} ↗
        </a>

        {/* Client-side AI Summary Box */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.65)',
            border: '1px solid rgba(96, 165, 250, 0.22)',
            borderRadius: 6,
            padding: '6px 8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
            <span style={{ fontSize: 9.5, fontWeight: 700, color: '#60A5FA', letterSpacing: '0.04em' }}>
              ✦ CLIENT-SIDE AI SUMMARY ({summarizerMode.toUpperCase()})
            </span>
            <span style={{ fontSize: 9, fontFamily: 'monospace', color: '#94A3B8' }}>
              {activeSummary.latencyMs}ms
            </span>
          </div>
          <div style={{ fontSize: 11, color: '#CBD5E1', lineHeight: 1.42 }}>{activeSummary.summary}</div>

          {showAiBenchmark && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 5, gap: 6, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {activeSummary.keywords.slice(0, 3).map((kw) => (
                  <span
                    key={kw}
                    style={{
                      fontSize: 9,
                      padding: '1px 5px',
                      borderRadius: 4,
                      background: 'rgba(15,23,42,0.8)',
                      color: '#94A3B8',
                      fontFamily: 'monospace',
                    }}
                  >
                    #{kw}
                  </span>
                ))}
              </div>
              <span style={{ fontSize: 9, fontFamily: 'monospace', color: '#64748B' }}>
                TextRank {tr.latencyMs}ms vs TF-IDF {tf.latencyMs}ms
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
              fontSize: 10,
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: 5,
              background: 'rgba(168,85,247,0.2)',
              border: '1px solid rgba(168,85,247,0.5)',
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
        bottom: 12,
        width: 390,
        maxWidth: 'calc(100% - 24px)',
        background: 'rgba(9, 14, 25, 0.94)',
        border: '1px solid rgba(148, 163, 184, 0.25)',
        borderRadius: 12,
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 15,
        boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
        overflow: 'hidden',
      }}
    >
      {/* Drawer Header */}
      <div
        style={{
          padding: '11px 14px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.18)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          background: 'rgba(15, 23, 42, 0.85)',
        }}
      >
        <div>
          {selection.kind === 'country' && (
            <>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#F8FAFC', fontFamily: 'Georgia, serif' }}>
                {selection.name}
              </div>
              <div style={{ fontSize: 10.5, color: '#94A3B8', fontFamily: 'monospace' }}>
                {selection.iso3} • {BY_ISO3.get(selection.iso3)?.isEuMember ? 'EU-27 Member State' : BY_ISO3.get(selection.iso3)?.region || 'Global Partner'}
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
                  {inst?.city} • {inst?.treatyBasis}
                </div>
              </>
            );
          })()}
          {selection.kind === 'legislation' && (
            <>
              <div style={{ fontSize: 15.5, fontWeight: 700, color: '#F8FAFC', fontFamily: 'Georgia, serif' }}>
                EU Laws & Roll-Call Votes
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
            borderRadius: 6,
            border: '1px solid rgba(148,163,184,0.28)',
            background: 'rgba(30,41,59,0.8)',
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
              {/* Cross-institutional overlap highlight */}
              <div
                style={{
                  background:
                    activeInsts.length >= 2 ? 'rgba(6,182,212,0.14)' : 'rgba(30,41,59,0.55)',
                  border:
                    activeInsts.length >= 2
                      ? '1px solid rgba(6,182,212,0.45)'
                      : '1px solid rgba(148,163,184,0.18)',
                  borderRadius: 8,
                  padding: '8px 10px',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: activeInsts.length >= 2 ? '#22D3EE' : '#CBD5E1' }}>
                  {activeInsts.length >= 2
                    ? `Multi-Institution Convergence (${activeInsts.length} EU Bodies Active)`
                    : activeInsts.length === 1
                    ? 'Single EU Institution Active'
                    : 'No Recent Bulletins Mentioning This Country'}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                  {activeInsts.map((inst) => (
                    <span
                      key={inst}
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 4,
                        background: `${INSTITUTION_COLORS[inst]}2A`,
                        color: INSTITUTION_COLORS[inst],
                        border: `1px solid ${INSTITUTION_COLORS[inst]}66`,
                      }}
                    >
                      {INSTITUTION_LABELS[inst]}
                    </span>
                  ))}
                </div>
              </div>

              {/* AI Summarizer method toggle */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                  AI Summarizer Engine:
                </span>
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
                        borderRadius: 5,
                        cursor: 'pointer',
                        border: '1px solid rgba(96,165,250,0.4)',
                        background: summarizerMode === m ? '#2563EB' : 'transparent',
                        color: summarizerMode === m ? '#FFF' : '#93C5FD',
                      }}
                    >
                      {m === 'textrank' ? 'TextRank' : 'TF-IDF'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Related EU Legislation */}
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
                          borderRadius: 5,
                          background: 'rgba(168,85,247,0.18)',
                          border: '1px solid rgba(168,85,247,0.45)',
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

              {/* Country News List */}
              {countryNews.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {countryNews.map(renderNewsCard)}
                </div>
              ) : (
                <div style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.5 }}>
                  No current bulletins explicitly tag <strong>{selection.name}</strong>. Try clicking glowing countries (e.g. Türkiye, Ukraine, Germany, Netherlands, USA, China) or switch the institution filters above.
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
                  background: 'rgba(15, 23, 42, 0.72)',
                  border: `1px solid ${inst.color}55`,
                  borderRadius: 8,
                  padding: '9px 10px',
                }}
              >
                <div style={{ fontSize: 11.5, color: '#E2E8F0', lineHeight: 1.48 }}>{inst.roleSummary}</div>
                <div style={{ fontSize: 10.5, color: '#93C5FD', marginTop: 6 }}>
                  <strong>OLP Role:</strong> {inst.olpRole}
                </div>
              </div>

              {/* Interactive 720-Seat Hemicycle for European Parliament */}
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
                      Key Members & Leadership ({visibleLeaders.length})
                    </span>
                    <select
                      value={partyFilter}
                      onChange={(e) => setPartyFilter(e.target.value)}
                      style={{
                        fontSize: 10,
                        padding: '2px 6px',
                        borderRadius: 5,
                        background: '#0F172A',
                        color: '#E2E8F0',
                        border: '1px solid rgba(148,163,184,0.25)',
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

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 210, overflowY: 'auto' }}>
                    {visibleLeaders.map((m, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 6,
                          background: 'rgba(15,23,42,0.65)',
                          border: '1px solid rgba(148,163,184,0.14)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#F8FAFC' }}>{m.name}</span>
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              padding: '1px 6px',
                              borderRadius: 4,
                              background: 'rgba(59,130,246,0.2)',
                              color: '#93C5FD',
                            }}
                          >
                            {m.partyFamily}
                          </span>
                        </div>
                        <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>
                          {m.role} •{' '}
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
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Latest bulletins from this institution */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
                  Recent {inst.shortName} Bulletins ({instNews.length})
                </div>
                {instNews.slice(0, 8).map(renderNewsCard)}
              </div>
            </>
          );
        })()}

        {/* MODE 3: OLP LEGISLATION & VOTES */}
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
