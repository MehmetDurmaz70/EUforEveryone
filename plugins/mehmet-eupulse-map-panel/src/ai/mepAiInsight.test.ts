import { cleanWordTruncate, synthesizeMepAiInsight } from './mepAiInsight';

describe('synthesizeMepAiInsight', () => {
  test('generates truly individual MEP profile using real committees, individual votes, and rebel-vote detection', () => {
    const insight = synthesizeMepAiInsight(
      {
        id: '256816',
        fullName: 'Marko VEŠLIGAJ',
        countryCode: 'HRV',
        countryName: 'Croatia',
        politicalGroup: 'S&D',
      },
      {
        id: '256816',
        fullName: 'Marko VEŠLIGAJ',
        countryCode: 'HRV',
        countryName: 'Croatia',
        politicalGroup: 'S&D',
        nationalParty: 'Socijaldemokratska partija Hrvatske (SDP)',
        totalMemberships: 8,
        committeeRoles: 3,
        delegationRoles: 2,
        leadershipRoles: 1,
        activeSinceYear: 2024,
        recentRoles: ['Vice-Chair'],
        committees: [
          { code: 'FEMM', name: "Women's Rights & Gender Equality", role: 'Vice-Chair' },
          { code: 'AGRI', name: 'Agriculture & Rural Development', role: 'Member' },
        ],
        individualVotes: [
          {
            voteId: '201321',
            title: 'Reduction of methane emissions in the energy sector',
            date: '2026-11-26',
            position: 'FOR',
            groupPosition: 'AGAINST',
            brokeWithGroup: true,
            result: 'ADOPTED',
            url: 'https://howtheyvote.eu/votes/201321',
          },
          {
            voteId: '201400',
            title: 'Strengthening rural cohesion and young farmers support',
            date: '2026-10-14',
            position: 'FOR',
            groupPosition: 'FOR',
            brokeWithGroup: false,
            result: 'ADOPTED',
            url: 'https://howtheyvote.eu/votes/201400',
          },
        ],
        partyLoyaltyPct: 88,
        recentSpeeches: [{ date: '2026-11-12', topic: 'Affordable housing and rural cohesion across Croatia' }],
        fetchedLive: true,
      },
      undefined,
      []
    );

    expect(insight.summary).toContain('FEMM');
    expect(insight.summary).toContain('AGRI');
    expect(insight.summary).toContain('88%');
    expect(insight.summary).toContain('breaking with the S&D majority');
    expect(insight.rebelVotes).toHaveLength(1);
    expect(insight.individualVotes).toHaveLength(2);
  });

  test('cleanWordTruncate never cuts in the middle of a word', () => {
    const out = cleanWordTruncate('Reduction of methane emissions in the energy sector', 28);
    expect(out.endsWith('…')).toBe(true);
    expect(out).not.toContain('emissio');
  });
});
