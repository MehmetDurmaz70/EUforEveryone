import React, { useState } from 'react';
import { EuInstitution, InstitutionId, MepMember, PoliticalGroupInfo } from '../types';
import { InstitutionEmblemSvg } from './EuBranding';
import { ParliamentHemicycle } from './ParliamentHemicycle';

interface Props {
  institutions: EuInstitution[];
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  initialInstitution?: InstitutionId;
  onSelectCountry: (iso3: string, name: string) => void;
}

export const InstitutionsHub: React.FC<Props> = ({
  institutions,
  meps,
  politicalGroups,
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
        padding: '62px 20px 24px',
        background: '#0E131B',
        color: '#E2E8F0',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {/* Top Row: 4 EU Institution Selector Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
        {institutions.map((item) => {
          const active = item.id === selectedInstId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedInstId(item.id)}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 6,
                cursor: 'pointer',
                background: active ? '#1A2436' : '#141A24',
                border: active ? `1px solid ${item.color}` : '1px solid #263042',
                borderTop: `3px solid ${item.color}`,
                color: '#F8FAFC',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <InstitutionEmblemSvg id={item.id} size={22} />
                  <strong style={{ fontSize: 13 }}>{item.name}</strong>
                </div>
                <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#94A3B8' }}>{item.city}</span>
              </div>
              <div style={{ fontSize: 11, color: '#CBD5E1', marginTop: 4, lineHeight: 1.38 }}>
                {item.plainEnglishTagline}
              </div>
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#94A3B8', marginTop: 6 }}>
                {item.memberCount} members · {item.treatyBasis}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      {inst?.id === 'parliament' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(320px, 1.15fr) minmax(300px, 1fr)',
            gap: 16,
            alignItems: 'start',
          }}
        >
          {/* Left: Interactive 720-Seat Hemicycle */}
          <div
            style={{
              background: '#141A24',
              border: '1px solid #263042',
              borderRadius: 6,
              padding: 14,
            }}
          >
            <ParliamentHemicycle
              meps={meps}
              politicalGroups={politicalGroups}
              onSelectGroupExternal={setSelectedGroupId}
              onSelectCountry={onSelectCountry}
            />
          </div>

          {/* Right: "What Do the Political Groups Stand For?" Explainer */}
          <div
            style={{
              background: '#141A24',
              border: '1px solid #263042',
              borderRadius: 6,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Political Groups Explained
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'Georgia, serif', color: '#F8FAFC', marginTop: 2 }}>
                What do the parties in Parliament stand for?
              </div>
            </div>

            {/* Spectrum Selector Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {politicalGroups.map((g) => (
                <button
                  key={g.shortName}
                  type="button"
                  onClick={() => setSelectedGroupId(g.shortName)}
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '4px 8px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    background: selectedGroupId === g.shortName ? g.color : '#0E131B',
                    border: `1px solid ${g.color}`,
                    color: selectedGroupId === g.shortName ? '#FFFFFF' : '#E2E8F0',
                  }}
                >
                  {g.shortName} ({g.seats})
                </button>
              ))}
            </div>

            {activeGroup && (
              <div
                style={{
                  background: '#0E131B',
                  border: '1px solid #263042',
                  borderLeft: `4px solid ${activeGroup.color}`,
                  borderRadius: 6,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 14, color: '#F8FAFC' }}>{activeGroup.fullName}</strong>
                    <span style={{ fontSize: 11, fontFamily: 'monospace', color: '#94A3B8' }}>
                      {activeGroup.seats} / {meps.length || 720} seats
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: activeGroup.color, fontWeight: 600, marginTop: 2 }}>
                    {activeGroup.ideology}
                  </div>
                </div>

                {/* Left <-> Right Spectrum Gauge */}
                {activeGroup.spectrumPos !== undefined && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, color: '#94A3B8', marginBottom: 4 }}>
                      <span>Left</span>
                      <span>Centre</span>
                      <span>Right</span>
                    </div>
                    <div style={{ position: 'relative', height: 6, borderRadius: 3, background: 'linear-gradient(90deg, #A61C3C 0%, #E5A910 50%, #1E293B 100%)' }}>
                      <div
                        style={{
                          position: 'absolute',
                          top: -4,
                          left: `calc(${((activeGroup.spectrumPos - 1) / 9) * 100}% - 7px)`,
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: '#FFFFFF',
                          border: `3px solid ${activeGroup.color}`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <p style={{ margin: 0, fontSize: 12, color: '#CBD5E1', lineHeight: 1.5 }}>
                  {activeGroup.citizenSummary}
                </p>

                {activeGroup.keyStances && activeGroup.keyStances.length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: 4 }}>
                      Core Policy Priorities
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11.5, color: '#E2E8F0', lineHeight: 1.55 }}>
                      {activeGroup.keyStances.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeGroup.exampleParties && activeGroup.exampleParties.length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: 4 }}>
                      Major National Member Parties
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {activeGroup.exampleParties.map((p, idx) => (
                        <span
                          key={idx}
                          style={{
                            fontSize: 10.5,
                            padding: '2px 7px',
                            borderRadius: 4,
                            background: '#141A24',
                            border: '1px solid #334155',
                            color: '#CBD5E1',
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
              background: '#141A24',
              border: '1px solid #263042',
              borderRadius: 6,
              padding: 16,
              display: 'grid',
              gridTemplateColumns: 'minmax(280px, 1fr) minmax(300px, 1.3fr)',
              gap: 18,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontFamily: 'Georgia, serif', color: '#F8FAFC' }}>
                {inst.name} ({inst.city})
              </h3>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: inst.color }}>{inst.plainEnglishTagline}</div>
              <p style={{ margin: 0, fontSize: 12, color: '#CBD5E1', lineHeight: 1.55 }}>{inst.roleSummary}</p>
              <div style={{ background: '#0E131B', border: '1px solid #263042', borderRadius: 5, padding: 10, fontSize: 11.5 }}>
                <div><strong>Who sits here:</strong> {inst.whoSitsHere}</div>
                <div style={{ marginTop: 6 }}><strong>Why it matters to citizens:</strong> {inst.citizenImpact}</div>
                <div style={{ marginTop: 6 }}><strong>Legislative (OLP) role:</strong> {inst.olpRole}</div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#F8FAFC', marginBottom: 8 }}>
                Leadership &amp; Commissioners ({inst.leadership.length})
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                {inst.leadership.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#0E131B',
                      border: '1px solid #263042',
                      borderRadius: 5,
                      padding: '8px 10px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <strong style={{ fontSize: 12, color: '#F8FAFC' }}>{m.name}</strong>
                      <span style={{ fontSize: 9.5, fontFamily: 'monospace', color: '#60A5FA' }}>{m.partyFamily}</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 3 }}>{m.role}</div>
                    {m.bio && (
                      <div style={{ fontSize: 10.5, color: '#CBD5E1', marginTop: 5, lineHeight: 1.42 }}>
                        {m.bio}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectCountry(m.countryCode, m.countryName)}
                      style={{
                        marginTop: 4,
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#60A5FA',
                        fontSize: 10.5,
                        cursor: 'pointer',
                      }}
                    >
                      {m.countryName} → View on Map
                    </button>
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
