import React from 'react';
import { EuInstitution, PoliticalGroupInfo, WorkspaceTab } from '../types';
import { EuFlagImg, InstitutionLogoImg, PoliticalGroupLogoImg } from './EuBranding';

interface Props {
  institutions: EuInstitution[];
  politicalGroups: PoliticalGroupInfo[];
  onNavigateTab: (tab: WorkspaceTab) => void;
  onJumpToAfrica: () => void;
}

export const EuCitizenGuide: React.FC<Props> = ({
  institutions,
  politicalGroups,
  onNavigateTab,
  onJumpToAfrica,
}) => {
  return (
    <div
      style={{
        height: '100%',
        overflowY: 'auto',
        padding: '68px 28px 32px',
        background: '#F7F9FC',
        color: '#0F172A',
        display: 'flex',
        flexDirection: 'column',
        gap: 22,
      }}
    >
      {/* Hero */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderTop: '4px solid #003399',
          borderRadius: 10,
          padding: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ maxWidth: 780 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <EuFlagImg width={30} height={20} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#003399', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
              EU 101 · Citizen Guide
            </span>
          </div>
          <h2 style={{ margin: '8px 0 8px', fontSize: 23, fontWeight: 800, letterSpacing: '-0.02em', color: '#0F172A' }}>
            New to the European Union? How it works in 60 seconds.
          </h2>
          <p style={{ margin: 0, fontSize: 13.5, color: '#334155', lineHeight: 1.6 }}>
            The European Union unites <strong>27 member countries</strong> (~450 million citizens) under a shared Single Market, common laws, and—for 20 countries—the Euro. Instead of one government deciding alone, four distinct institutions propose, debate, amend, and enforce European policy.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => onNavigateTab('institutions')}
            style={{
              padding: '8px 14px',
              fontSize: 12,
              fontWeight: 700,
              background: '#003399',
              border: 'none',
              borderRadius: 6,
              color: '#FFFFFF',
              cursor: 'pointer',
            }}
          >
            Explore 720-Seat Parliament →
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('laws')}
            style={{
              padding: '8px 14px',
              fontSize: 12,
              fontWeight: 700,
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: 6,
              color: '#0F172A',
              cursor: 'pointer',
            }}
          >
            Track EU Laws →
          </button>
        </div>
      </div>

      {/* 1. The 4 EU Organs */}
      <div>
        <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
          1. The 4 EU Organs — Who Does What?
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(245px, 1fr))', gap: 14 }}>
          {institutions.map((inst) => (
            <div
              key={inst.id}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                padding: 15,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <InstitutionLogoImg id={inst.id} size={28} />
                  <strong style={{ fontSize: 14, color: '#0F172A' }}>{inst.name}</strong>
                </div>
                <span style={{ fontSize: 10.5, fontFamily: 'monospace', color: '#64748B' }}>{inst.city}</span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#003399' }}>{inst.plainEnglishTagline}</div>
              <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.5 }}>
                <strong>Who sits here:</strong> {inst.whoSitsHere}
              </div>
              <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.5 }}>
                <strong>How it affects citizens:</strong> {inst.citizenImpact}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. How an EU Law Is Made */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 10, padding: 18 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
          2. How Does a New EU Law Pass? (Ordinary Legislative Procedure)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
          {[
            { step: 'Step 1', title: 'Commission Proposes', desc: 'Only the European Commission drafts and submits a new EU bill.' },
            { step: 'Step 2', title: 'EP Committees', desc: 'Specialized MEP committees debate and amend the draft.' },
            { step: 'Step 3', title: 'Plenary Vote', desc: 'All 720 elected MEPs vote For, Against, or Abstain in Strasbourg.' },
            { step: 'Step 4', title: 'Council of 27 States', desc: 'National ministers adopt their position by Qualified Majority.' },
            { step: 'Step 5', title: 'Trilogue Deal', desc: 'Parliament, Council, and Commission negotiate a final compromise.' },
            { step: 'Step 6', title: 'Becomes EU Law', desc: 'Published in the Official Journal and applies across all 27 states.' },
          ].map((item) => (
            <div key={item.step} style={{ background: '#F7F9FC', border: '1px solid #E2E8F0', borderRadius: 6, padding: '10px 12px' }}>
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#003399', fontWeight: 800 }}>{item.step}</div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', marginTop: 2 }}>{item.title}</div>
              <div style={{ fontSize: 11.5, color: '#475569', marginTop: 4, lineHeight: 1.45 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Global EU Reach */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 10,
          padding: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ maxWidth: 760 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
            3. Why Does the EU Appear in Africa, MENA, Asia &amp; the Americas?
          </h3>
          <p style={{ margin: 0, fontSize: 12.5, color: '#334155', lineHeight: 1.6 }}>
            The EU is the world&apos;s largest humanitarian aid donor (<strong>ECHO</strong>) and runs the <strong>€300B Global Gateway</strong> infrastructure program across Africa (Lobito Corridor in Angola/DR Congo, green hydrogen in South Africa/Namibia, Kenya trade pact), alongside climate &amp; trade rules (<strong>CBAM</strong>) impacting Türkiye, China, India, Brazil, and the United States.
          </p>
        </div>
        <button
          type="button"
          onClick={onJumpToAfrica}
          style={{
            padding: '8px 14px',
            fontSize: 12,
            fontWeight: 700,
            background: '#003399',
            border: 'none',
            borderRadius: 6,
            color: '#FFFFFF',
            cursor: 'pointer',
          }}
        >
          View EU Projects in Africa →
        </button>
      </div>

      {/* 4. Political Families */}
      <div>
        <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
          4. Political Groups Inside the European Parliament (Left → Right)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {politicalGroups.map((g) => (
            <div
              key={g.shortName}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderLeft: `4px solid ${g.color}`,
                borderRadius: 8,
                padding: '12px 13px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <PoliticalGroupLogoImg group={g.shortName} height={22} />
                <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 700, color: '#475569' }}>{g.seats} seats</span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>{g.shortName} · {g.ideology}</div>
              <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.48 }}>{g.citizenSummary}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
