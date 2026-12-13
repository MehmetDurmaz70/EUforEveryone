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
  apiUrl,
  summarizerMode,
  onSummarizerModeChange,
  onSelectCountry,
  onSelectProcedure,
  onClose,
}) => {
  const [partyFilter, setPartyFilter] = useState<string>('ALL');

  const corpusTexts = useMemo(() => news.map((n) => `${n.title}. ${n.description}`), [news]);

  if (!selection) return null;

  const renderNewsCard = (item: EuNewsItem) => {
    const summaryObj =
      summarizerMode === 'textrank'
        ? summarizeTextRank(item.description || item.title, 2, item.title)
        : summarizeTfIdf(item.description || item.title, corpusTexts, 2, item.title);
    const instColor = INSTITUTION_COLORS[item.institution] || '#003399';
    const linkedProc = item.procedureRef
      ? procedures.find((p) => p.reference.toUpperCase() === item.procedureRef?.toUpperCase())
      : undefined;

    return (
      <div
        key={item.id}
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderLeft: `3px solid ${instColor}`,
          borderRadius: 7,
          padding: '11px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: instColor }}>
            {item.institutionName || INSTITUTION_LABELS[item.institution]}
          </span>
          <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#64748B' }}>
            {new Date(item.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: '#0F172A',
            textDecoration: 'none',
            lineHeight: 1.4,
          }}
        >
          {item.title} ↗
        </a>

        {/* Clean Citizen AI Brief (No noisy technical clutter) */}
        <div
          style={{
            background: '#F7F9FC',
            border: '1px solid #E2E8F0',
            borderRadius: 5,
            padding: '7px 9px',
            fontSize: 11.5,
            color: '#334155',
            lineHeight: 1.5,
          }}
        >
          <span style={{ fontSize: 9.5, fontWeight: 800, color: '#003399', letterSpacing: '0.04em', display: 'block', marginBottom: 2 }}>
            AI BRIEF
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
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          background: '#F7F9FC',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {selection.kind === 'institution' && <InstitutionLogoImg id={selection.id} size={30} />}
          <div>
            {selection.kind === 'country' && (
              <>
                <div style={{ fontSize: 17, fontWeight: 700, color: '#0F172A', fontFamily: 'Georgia, serif' }}>
                  {selection.name}
                </div>
                <div style={{ fontSize: 11, color: '#64748B' }}>
                  {BY_ISO3.get(selection.iso3)?.isEuMember
                    ? 'EU-27 Member State'
                    : BY_ISO3.get(selection.iso3)?.region || 'Global Partner'}
                </div>
              </>
            )}
            {selection.kind === 'institution' && (() => {
              const inst = institutions.find((i) => i.id === selection.id);
              return (
                <>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', fontFamily: 'Georgia, serif' }}>
                    {inst?.name || selection.id}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>
                    {inst?.city} · {inst?.treatyBasis}
                  </div>
                </>
              );
            })()}
            {selection.kind === 'legislation' && (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', fontFamily: 'Georgia, serif' }}>
                  EU Laws &amp; Votes
                </div>
                <div style={{ fontSize: 11, color: '#64748B' }}>Ordinary Legislative Procedure</div>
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
        {selection.kind === 'country' && (() => {
          const countryNews = news.filter((n) => n.countries.includes(selection.iso3));
          const activeInsts = Array.from(new Set(countryNews.map((n) => n.institution)));
          const relatedProcs = procedures.filter((p) => p.affectedCountries.includes(selection.iso3));

          return (
            <>
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>
                  {countryNews.length > 0
                    ? `${countryNews.length} Official EU Reports (${activeInsts.length} EU Institution${activeInsts.length > 1 ? 's' : ''})`
                    : 'No Reports in Active Time Range'}
                </div>
                {activeInsts.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                    {activeInsts.map((inst) => (
                      <span
                        key={inst}
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: '#EFF4FB',
                          color: '#003399',
                        }}
                      >
                        {INSTITUTION_LABELS[inst]}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Subtle AI method switch */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B' }}>AI Summarizer Mode</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['textrank', 'tfidf'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onSummarizerModeChange(m)}
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        border: '1px solid #CBD5E1',
                        background: summarizerMode === m ? '#003399' : '#FFFFFF',
                        color: summarizerMode === m ? '#FFFFFF' : '#334155',
                      }}
                    >
                      {m === 'textrank' ? 'TextRank' : 'TF-IDF'}
                    </button>
                  ))}
                </div>
              </div>

              {relatedProcs.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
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
                          padding: '4px 9px',
                          borderRadius: 5,
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          color: '#003399',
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

              {countryNews.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {countryNews.slice(0, 25).map(renderNewsCard)}
                </div>
              ) : (
                <div style={{ fontSize: 12, color: '#64748B', lineHeight: 1.55 }}>
                  No EU bulletins explicitly tag <strong>{selection.name}</strong> inside the current Grafana time range. Try widening Grafana&apos;s time range to <strong>Last 5 years</strong>.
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
                            {m.role} ·{' '}
                            <button
                              type="button"
                              onClick={() => onSelectCountry(m.countryCode, m.countryName)}
                              style={{ background: 'none', border: 'none', color: '#003399', cursor: 'pointer', padding: 0, fontSize: 11, fontWeight: 600 }}
                            >
                              {m.countryName}
                            </button>
                          </div>
                          {m.bio && <div style={{ fontSize: 11, color: '#334155', marginTop: 4, lineHeight: 1.45 }}>{m.bio}</div>}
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
