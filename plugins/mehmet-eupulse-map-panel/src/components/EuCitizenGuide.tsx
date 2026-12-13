import React from 'react';
import { EuInstitution, PoliticalGroupInfo, WorkspaceTab } from '../types';
import { EuFlagSvg, InstitutionEmblemSvg } from './EuBranding';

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
        padding: '62px 22px 24px',
        background: '#0E131B',
        color: '#E2E8F0',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      {/* Hero Explainer */}
      <div
        style={{
          borderBottom: '1px solid #263042',
          paddingBottom: 14,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ maxWidth: 780 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <EuFlagSvg width={28} height={19} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              EU 101 · Citizen Quick Guide
            </span>
          </div>
          <h2 style={{ margin: '4px 0 6px', fontSize: 22, fontFamily: 'Georgia, serif', color: '#F8FAFC' }}>
            New to the European Union? Here is how it actually works in 60 seconds.
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#CBD5E1', lineHeight: 1.55 }}>
            The EU is a political and economic union of <strong>27 European countries</strong> (~450 million people) that share a Single Market, common trade rules, and—for 20 countries—the Euro currency. Instead of one president or one parliament deciding alone, power is split across <strong>four institutions</strong> that check and balance each other.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => onNavigateTab('institutions')}
            style={{
              padding: '7px 12px',
              fontSize: 12,
              fontWeight: 600,
              background: '#2563EB',
              border: 'none',
              borderRadius: 5,
              color: '#FFF',
              cursor: 'pointer',
            }}
          >
            Explore 720-Seat Parliament →
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('laws')}
            style={{
              padding: '7px 12px',
              fontSize: 12,
              fontWeight: 600,
              background: '#1E293B',
              border: '1px solid #334155',
              borderRadius: 5,
              color: '#F8FAFC',
              cursor: 'pointer',
            }}
          >
            Track Active EU Laws →
          </button>
        </div>
      </div>

      {/* 1. The 4 EU Organs in Plain English */}
      <div>
        <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: '#F8FAFC' }}>
          1. The 4 EU Organs — Who Does What?
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {institutions.map((inst) => (
            <div
              key={inst.id}
              style={{
                background: '#141A24',
                border: '1px solid #263042',
                borderTop: `3px solid ${inst.color}`,
                borderRadius: 6,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <InstitutionEmblemSvg id={inst.id} size={22} />
                  <strong style={{ fontSize: 14, color: '#F8FAFC' }}>{inst.name}</strong>
                </div>
                <span style={{ fontSize: 10.5, fontFamily: 'monospace', color: '#94A3B8' }}>{inst.city}</span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: inst.color }}>
                {inst.plainEnglishTagline}
              </div>
              <div style={{ fontSize: 11.5, color: '#CBD5E1', lineHeight: 1.48 }}>
                <strong>Who sits here:</strong> {inst.whoSitsHere}
              </div>
              <div style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.48 }}>
                <strong>How it affects you:</strong> {inst.citizenImpact}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. How an EU Law Is Made (OLP) */}
      <div
        style={{
          background: '#141A24',
          border: '1px solid #263042',
          borderRadius: 6,
          padding: 14,
        }}
      >
        <h3 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700, color: '#F8FAFC' }}>
          2. How Does a New EU Law Actually Pass? (Ordinary Legislative Procedure)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          {[
            { step: 'Step 1', title: 'Commission Proposes', desc: 'Only the European Commission can draft and submit a new EU bill (e.g., AI Act, CBAM).' },
            { step: 'Step 2', title: 'Parliament Committees', desc: 'Specialized MEP committees (Environment, Tech, Foreign Affairs) rewrite & amend the draft.' },
            { step: 'Step 3', title: 'Plenary Vote (720 MEPs)', desc: 'All political groups vote For, Against, or Abstain in Strasbourg.' },
            { step: 'Step 4', title: '27 Governments (Council)', desc: 'National ministers adopt their own version by Qualified Majority Voting.' },
            { step: 'Step 5', title: 'Trilogue Compromise', desc: 'Parliament, Council, and Commission negotiate a single final text together.' },
            { step: 'Step 6', title: 'Becomes EU Law', desc: 'Both Parliament & Council sign off; published in the Official Journal across all 27 nations.' },
          ].map((item) => (
            <div
              key={item.step}
              style={{
                background: '#0E131B',
                border: '1px solid #263042',
                borderRadius: 5,
                padding: '9px 10px',
              }}
            >
              <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#60A5FA', fontWeight: 700 }}>{item.step}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#F8FAFC', marginTop: 2 }}>{item.title}</div>
              <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4, lineHeight: 1.4 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Why the EU Appears in Africa, MENA, Asia & Americas */}
      <div
        style={{
          background: '#141A24',
          border: '1px solid #263042',
          borderRadius: 6,
          padding: 14,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ maxWidth: 760 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 14, fontWeight: 700, color: '#F8FAFC' }}>
            3. Why Does the EU Show Up in Africa, the Middle East, Asia & Latin America?
          </h3>
          <p style={{ margin: 0, fontSize: 12, color: '#CBD5E1', lineHeight: 1.55 }}>
            The EU is the world&apos;s largest provider of humanitarian &amp; development aid (<strong>ECHO</strong>) and runs the <strong>€300B Global Gateway</strong> infrastructure program across Africa (e.g., Lobito Rail Corridor in Angola/DR Congo, green hydrogen in South Africa/Namibia, trade pacts with Kenya), alongside trade/climate rules (<strong>CBAM</strong>) impacting Türkiye, China, India, Brazil, and the United States.
          </p>
        </div>
        <button
          type="button"
          onClick={onJumpToAfrica}
          style={{
            padding: '7px 12px',
            fontSize: 12,
            fontWeight: 600,
            background: '#0891B2',
            border: 'none',
            borderRadius: 5,
            color: '#FFF',
            cursor: 'pointer',
          }}
        >
          View EU Projects in Africa on Map →
        </button>
      </div>

      {/* 4. Quick Political Spectrum Overview */}
      <div>
        <h3 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700, color: '#F8FAFC' }}>
          4. Political Families Inside the European Parliament (Left → Right)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          {politicalGroups.map((g) => (
            <div
              key={g.shortName}
              style={{
                background: '#141A24',
                border: '1px solid #263042',
                borderLeft: `4px solid ${g.color}`,
                borderRadius: 5,
                padding: '9px 11px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 12.5, color: '#F8FAFC' }}>{g.shortName}</strong>
                <span style={{ fontSize: 10.5, fontFamily: 'monospace', color: '#94A3B8' }}>{g.seats} seats</span>
              </div>
              <div style={{ fontSize: 10.5, color: g.color, fontWeight: 600, marginTop: 2 }}>{g.ideology}</div>
              <div style={{ fontSize: 11, color: '#CBD5E1', marginTop: 5, lineHeight: 1.42 }}>
                {g.citizenSummary}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
