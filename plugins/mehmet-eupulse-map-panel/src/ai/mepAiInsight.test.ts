import { synthesizeMepAiInsight } from './mepAiInsight';

describe('synthesizeMepAiInsight', () => {
  test('generates citizen insight combining EP live history, group stance, and roll-call votes', () => {
    const insight = synthesizeMepAiInsight(
      {
        id: '118859',
        fullName: 'Roberta Metsola',
        countryCode: 'MLT',
        countryName: 'Malta',
        politicalGroup: 'EPP',
      },
      {
        id: '118859',
        fullName: 'Roberta Metsola',
        countryCode: 'MLT',
        countryName: 'Malta',
        politicalGroup: 'EPP',
        placeOfBirth: 'St Julians',
        totalMemberships: 63,
        committeeRoles: 12,
        delegationRoles: 8,
        leadershipRoles: 3,
        activeSinceYear: 2013,
        recentRoles: ['PRESIDENT'],
        fetchedLive: true,
      },
      {
        id: 'EPP',
        shortName: 'EPP',
        fullName: 'European People\'s Party',
        color: '#38BDF8',
        ideology: 'Centre-right / Pro-EU',
        keyStances: ['Simplifying regulations to boost European industry'],
        seats: 188,
      },
      [
        {
          id: 'p1',
          reference: '2021/0106(COD)',
          title: 'EU AI Act',
          shortTitle: 'EU Artificial Intelligence Act',
          policyArea: 'Digital & AI',
          summary: 'AI rules',
          affectedCountries: ['DEU'],
          currentStage: 'adopted',
          stages: [],
          officialUrl: 'https://europarl.europa.eu',
          voteResult: {
            date: '2024-03-13',
            totalFor: 523,
            totalAgainst: 46,
            totalAbstain: 49,
            passed: true,
            source: 'HowTheyVote.eu',
            byGroup: [{ group: 'EPP', color: '#38BDF8', forVotes: 158, againstVotes: 4, abstentions: 8 }],
          },
        },
      ]
    );

    expect(insight.headline).toContain('Malta');
    expect(insight.summary).toContain('St Julians');
    expect(insight.summary).toContain('2013');
    expect(insight.supportedLaws).toContain('EU Artificial Intelligence Act');
  });
});
