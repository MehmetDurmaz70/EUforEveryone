import {
  LegislativeProcedure,
  MepCommitteeRole,
  MepDetailedProfile,
  MepIndividualVote,
  MepMember,
  MepSpeechTopic,
  PoliticalGroupInfo,
} from '../types';

export interface MepAiInsight {
  headline: string;
  summary: string;
  nationalParty?: string;
  committees: MepCommitteeRole[];
  individualVotes: MepIndividualVote[];
  rebelVotes: MepIndividualVote[];
  partyLoyaltyPct?: number;
  recentSpeeches: MepSpeechTopic[];
  supportedLaws: string[];
  opposedLaws: string[];
  focusTags: string[];
}

export function cleanWordTruncate(raw: string, maxLen = 72): string {
  const s = (raw || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 8 ? cut.slice(0, lastSpace) : cut).replace(/[,:;.\-]+$/, '')}…`;
}

/**
 * Truly Individual Client-Side AI Citizen Profile Synthesizer for MEPs.
 * Synthesizes THIS specific MEP's real committee assignments, national party,
 * individual roll-call votes (plus party loyalty / rebel votes), and plenary speeches
 * rather than repeating identical group-wide boilerplate across every member.
 */
export function synthesizeMepAiInsight(
  mep: MepMember,
  detail: MepDetailedProfile | null,
  groupInfo: PoliticalGroupInfo | undefined,
  procedures: LegislativeProcedure[]
): MepAiInsight {
  const group = detail?.politicalGroup || mep.politicalGroup;
  const country = detail?.countryName || mep.countryName;
  const since = detail?.activeSinceYear || 2024;
  const tenureYears = Math.max(1, new Date().getFullYear() - since + 1);
  const committees = detail?.committees || [];
  const individualVotes = detail?.individualVotes || [];
  const recentSpeeches = detail?.recentSpeeches || [];
  const rebelVotes = individualVotes.filter((v) => v.brokeWithGroup);

  // Sentence 1: Individual background + national party + real committees
  const natPartyPart = detail?.nationalParty ? ` (${detail.nationalParty})` : '';
  const committeeNames = committees
    .slice(0, 3)
    .map((c) => (c.role !== 'Member' ? `${c.role} of ${c.name} (${c.code})` : `${c.name} (${c.code})`));

  let sentence1 = `Represents ${country}${natPartyPart} in the ${group} group since ${since} (${tenureYears} yr tenure).`;
  if (committeeNames.length > 0) {
    sentence1 = `Represents ${country}${natPartyPart} since ${since}; serves on ${committeeNames.join(', ')}.`;
  } else if (detail && detail.fetchedLive && detail.committeeRoles > 0) {
    sentence1 = `Represents ${country}${natPartyPart} since ${since} with ${detail.committeeRoles} committee and ${detail.delegationRoles} delegation appointments.`;
  }

  // Sentence 2: Individual voting record & party alignment (NOT group copy-paste!)
  const votedFor = individualVotes.filter((v) => v.position === 'FOR');
  const votedAgainst = individualVotes.filter((v) => v.position === 'AGAINST');
  const votedAbstain = individualVotes.filter((v) => v.position === 'ABSTENTION');

  let sentence2 = '';
  if (individualVotes.length > 0) {
    const loyaltyPart =
      detail?.partyLoyaltyPct !== undefined
        ? `Aligned with ${group} in ${detail.partyLoyaltyPct}% of recent main roll-call votes`
        : `Across ${individualVotes.length} recent main roll-call votes, cast ${votedFor.length} For, ${votedAgainst.length} Against, and ${votedAbstain.length} Abstain`;
    if (rebelVotes.length > 0) {
      sentence2 = `${loyaltyPart}, notably breaking with the ${group} majority on "${cleanWordTruncate(rebelVotes[0].title, 58)}".`;
    } else if (votedFor.length > 0 && votedAgainst.length > 0) {
      sentence2 = `${loyaltyPart}, voting For "${cleanWordTruncate(votedFor[0].title, 48)}" and Against "${cleanWordTruncate(votedAgainst[0].title, 48)}".`;
    } else if (votedFor.length > 0) {
      sentence2 = `${loyaltyPart}, supporting "${cleanWordTruncate(votedFor[0].title, 56)}".`;
    } else {
      sentence2 = `${loyaltyPart}.`;
    }
  } else if (groupInfo?.keyStances?.[0]) {
    sentence2 = `Within ${group} (${groupInfo.ideology}), focuses on ${groupInfo.keyStances[0].toLowerCase()}.`;
  }

  // Sentence 3: Individual plenary speeches (if available)
  let sentence3 = '';
  if (recentSpeeches.length > 0) {
    sentence3 = `Recent Strasbourg plenary intervention: "${cleanWordTruncate(recentSpeeches[0].topic, 64)}" (${recentSpeeches[0].date}).`;
  }

  // Clean supported/opposed lists: strictly from individual votes when available
  const supportedLaws =
    votedFor.length > 0
      ? votedFor.slice(0, 3).map((v) => cleanWordTruncate(v.title, 62))
      : procedures
          .filter((p) => {
            const g = p.voteResult?.byGroup.find((x) => x.group.toLowerCase() === group.toLowerCase());
            return g && g.forVotes > g.againstVotes;
          })
          .slice(0, 2)
          .map((p) => cleanWordTruncate(p.shortTitle, 62));

  const opposedLaws =
    votedAgainst.length > 0
      ? votedAgainst.slice(0, 2).map((v) => cleanWordTruncate(v.title, 62))
      : [];

  const focusTags = committees.length > 0
    ? committees.slice(0, 3).map((c) => `${c.code} · ${c.role}`)
    : [group, country];

  return {
    headline: `${country} · ${group}${detail?.nationalParty ? ` · ${detail.nationalParty}` : ''}`,
    summary: [sentence1, sentence2, sentence3].filter(Boolean).join(' '),
    nationalParty: detail?.nationalParty,
    committees,
    individualVotes: individualVotes.slice(0, 5),
    rebelVotes,
    partyLoyaltyPct: detail?.partyLoyaltyPct,
    recentSpeeches: recentSpeeches.slice(0, 3),
    supportedLaws,
    opposedLaws,
    focusTags,
  };
}
