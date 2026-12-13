import React, { useState } from 'react';
import { EuInstitution, InstitutionId, LegislativeProcedure, MepMember, PoliticalGroupInfo } from '../types';
import { InstitutionLogoImg, PoliticalGroupLogoImg, PortraitAvatar } from './EuBranding';
import { ParliamentHemicycle } from './ParliamentHemicycle';

interface Props {
  institutions: EuInstitution[];
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  procedures: LegislativeProcedure[];
  apiUrl: string;
  initialInstitution?: InstitutionId;
  onSelectCountry: (iso3: string, name: string) => void;
}

export const InstitutionsHub: React.FC<Props> = ({
  institutions,
  meps,
  politicalGroups,
  procedures,
  apiUrl,
  initialInstitution = 'parliament',
  onSelectCountry,
}) => {
  const [selectedInstId, setSelectedInstId] = useState<InstitutionId>(initialInstitution);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('EPP');

  const inst = institutions.find((i) => i.id === selectedInstId) || institutions[0];
  const activeGroup =
    politicalGroups.find((g) => g.shortName === selectedGroupId) || politicalGroups[0];

  return (
    <div
      style={{
        height: '100%',
        overflowY: 'auto',
        padding: '66px 24px 28px',
        background: '#F7F9FC',
        color: '#0F172A',
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
      }}
    >
      {/* Top Row: 4 Clean White EU Institution Cards with Real Wikimedia Logos */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        {institutions.map((item) => {
          const active = item.id === selectedInstId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedInstId(item.id)}
              style={{
                textAlign: 'left',
                padding: '12px 14px',
                borderRadius: 8,
                cursor: 'pointer',
                background: active ? '#EFF4FB' : '#FFFFFF',
                border: active ? '1.5px solid #003399' : '1px solid #E2E8F0',
                color: '#0F172A',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <InstitutionLogoImg id={item.id} size={28} />
                  <strong style={{ fontSize: 13.5 }}>{item.name}</strong>
                </div>
                <span style={{ fontSize: 10.5, fontFamily: 'monospace', color: '#64748B' }}>{item.city}</span>
              </div>
              <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.42 }}>
                {item.plainEnglishTagline}
              </div>
              <div style={{ fontSize: 10.5, fontFamily: 'monospace', color: '#64748B' }}>
                {item.memberCount} members · {item.treatyBasis}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      {inst?.id === 'parliament' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(340px, 1.2fr) minmax(300px, 0.95fr)',
            gap: 20,
            alignItems: 'start',
          }}
        >
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 10, padding: 16 }}>
            <ParliamentHemicycle
              meps={meps}
              politicalGroups={politicalGroups}
              procedures={procedures}
              apiUrl={apiUrl}
              onSelectGroupExternal={setSelectedGroupId}
              onSelectCountry={onSelectCountry}
            />
          </div>

          {/* Right: "What Do the Political Groups Stand For?" Clean Editorial Card */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 10,
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Political Groups Explained
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', color: '#0F172A', marginTop: 3 }}>
                What do the parties in Parliament stand for?
              </div>
            </div>

            {/* Official Group Selector Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {politicalGroups.map((g) => (
                <button
                  key={g.shortName}
                  type="button"
                  onClick={() => setSelectedGroupId(g.shortName)}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: '5px 10px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    background: selectedGroupId === g.shortName ? '#003399' : '#F8FAFC',
                    border: selectedGroupId === g.shortName ? '1px solid #003399' : '1px solid #CBD5E1',
                    color: selectedGroupId === g.shortName ? '#FFFFFF' : '#1E293B',
                  }}
                >
                  {g.shortName} ({g.seats})
                </button>
              ))}
            </div>

            {activeGroup && (
              <div
                style={{
                  background: '#F7F9FC',
                  border: '1px solid #E2E8F0',
                  borderLeft: `4px solid ${activeGroup.color}`,
                  borderRadius: 8,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <PoliticalGroupLogoImg group={activeGroup.shortName} height={28} />
                    <div>
                      <strong style={{ fontSize: 14.5, color: '#0F172A' }}>{activeGroup.fullName}</strong>
                      <div style={{ fontSize: 11.5, color: '#475569', marginTop: 1 }}>{activeGroup.ideology}</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 11.5, fontFamily: 'monospace', fontWeight: 700, color: '#003399', flexShrink: 0 }}>
                    {activeGroup.seats} seats
                  </span>
                </div>

                {activeGroup.spectrumPos !== undefined && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#64748B', marginBottom: 4 }}>
                      <span>Left</span>
                      <span>Centre</span>
                      <span>Right</span>
                    </div>
                    <div style={{ position: 'relative', height: 6, borderRadius: 3, background: 'linear-gradient(90deg, #991B1B 0%, #FACC15 50%, #18181B 100%)' }}>
                      <div
                        style={{
                          position: 'absolute',
                          top: -4,
                          left: `calc(${((activeGroup.spectrumPos - 1) / 9) * 100}% - 7px)`,
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: '#FFFFFF',
                          border: '3px solid #003399',
                        }}
                      />
                    </div>
                  </div>
                )}

                <p style={{ margin: 0, fontSize: 12.5, color: '#1E293B', lineHeight: 1.55 }}>
                  {activeGroup.citizenSummary}
                </p>

                {activeGroup.keyStances && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 }}>
                      Core Policy Priorities
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#334155', lineHeight: 1.6 }}>
                      {activeGroup.keyStances.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeGroup.exampleParties && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 5 }}>
                      Major National Member Parties
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {activeGroup.exampleParties.map((p, idx) => (
                        <span
                          key={idx}
                          style={{
                            fontSize: 11,
                            padding: '3px 8px',
                            borderRadius: 4,
                            background: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            color: '#334155',
                          }}
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        inst && (
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 10,
              padding: 20,
              display: 'grid',
              gridTemplateColumns: 'minmax(280px, 0.9fr) minmax(340px, 1.4fr)',
              gap: 22,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <InstitutionLogoImg id={inst.id} size={42} />
                <div>
                  <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', color: '#0F172A' }}>
                    {inst.name}
                  </h3>
                  <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>
                    {inst.city} · {inst.treatyBasis}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#003399' }}>{inst.plainEnglishTagline}</div>
              <p style={{ margin: 0, fontSize: 13, color: '#334155', lineHeight: 1.6 }}>{inst.roleSummary}</p>
              <div style={{ background: '#F7F9FC', border: '1px solid #E2E8F0', borderRadius: 7, padding: 12, fontSize: 12, color: '#1E293B', display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div><strong>Who sits here:</strong> {inst.whoSitsHere}</div>
                <div><strong>Why it matters to citizens:</strong> {inst.citizenImpact}</div>
                <div><strong>Legislative (OLP) role:</strong> {inst.olpRole}</div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 10 }}>
                Leadership &amp; Commissioners ({inst.leadership.length})
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                {inst.leadership.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#F7F9FC',
                      border: '1px solid #E2E8F0',
                      borderRadius: 8,
                      padding: 11,
                      display: 'flex',
                      gap: 10,
                      alignItems: 'flex-start',
                    }}
                  >
                    <PortraitAvatar name={m.name} directUrl={m.photoUrl} apiUrl={apiUrl} size={46} accentColor="#003399" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                        <strong style={{ fontSize: 12.5, color: '#0F172A' }}>{m.name}</strong>
                        <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#003399', fontWeight: 700 }}>{m.partyFamily}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{m.role}</div>
                      {m.bio && (
                        <div style={{ fontSize: 11, color: '#334155', marginTop: 5, lineHeight: 1.45 }}>{m.bio}</div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 7 }}>
                        <span style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>{m.countryName}</span>
                        <a
                          href={m.officialProfileUrl || inst.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: '#003399',
                            fontSize: 11,
                            fontWeight: 700,
                            textDecoration: 'none',
                          }}
                        >
                          {m.partyFamily === 'Intergovernmental' ? 'Official Page ↗' : 'Official Biography ↗'}
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
};
