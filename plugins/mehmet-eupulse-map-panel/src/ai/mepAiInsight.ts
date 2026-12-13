import { LegislativeProcedure, MepDetailedProfile, MepMember, PoliticalGroupInfo } from '../types';

export interface MepAiInsight {
  headline: string;
  summary: string;
  supportedLaws: string[];
  opposedLaws: string[];
  focusTags: string[];
}

/**
 * Client-Side AI Citizen Profile Synthesizer for Members of the European Parliament.
 * Combines live EP Open Data v2 membership/tenure history, Political Group policy platform,
 * and real HowTheyVote.eu roll-call vote breakdowns to produce a concise, readable 2-3 sentence citizen insight.
 */
export function synthesizeMepAiInsight(
  mep: MepMember,
  detail: MepDetailedProfile | null,
  groupInfo: PoliticalGroupInfo | undefined,
  procedures: LegislativeProcedure[]
): MepAiInsight {
  const group = mep.politicalGroup;
  const country = detail?.countryName || mep.countryName;
  const since = detail?.activeSinceYear || 2024;
  const tenureYears = Math.max(1, new Date().getFullYear() - since + 1);

  const supportedLaws: string[] = [];
  const opposedLaws: string[] = [];
  const focusSet = new Set<string>();

  for (const proc of procedures) {
    const vr = proc.voteResult;
    if (!vr) continue;
    const grpVote = vr.byGroup.find((g) => g.group.toLowerCase() === group.toLowerCase());
    if (!grpVote) continue;
    if (grpVote.forVotes > grpVote.againstVotes && grpVote.forVotes >= 5) {
      if (supportedLaws.length < 3) supportedLaws.push(proc.shortTitle);
      focusSet.add(proc.policyArea);
    } else if (grpVote.againstVotes > grpVote.forVotes && grpVote.againstVotes >= 5) {
      if (opposedLaws.length < 2) opposedLaws.push(proc.shortTitle);
    }
  }

  const experiencePhrase =
    detail && detail.fetchedLive
      ? `Serves from ${country}${detail.placeOfBirth ? ` (born in ${detail.placeOfBirth})` : ''} with ${detail.committeeRoles} committee and ${detail.delegationRoles} parliamentary delegation appointments since ${since} (${tenureYears} yr tenure).`
      : `Directly elected representative from ${country} in the 10th European Parliament (2024–2029) within the ${group} group.`;

  const stancePhrase = groupInfo?.keyStances?.[0]
    ? `Within ${group} (${groupInfo.ideology}), core priorities include ${groupInfo.keyStances[0].toLowerCase()}.`
    : `Active in legislative scrutiny and Plenary roll-call votes inside the ${group} group.`;

  const votePhrase =
    supportedLaws.length > 0
      ? `In tracked roll-call votes, ${group} backed ${supportedLaws.slice(0, 2).join(' and ')}${
          opposedLaws.length > 0 ? ` while opposing ${opposedLaws[0]}` : ''
        }.`
      : `Participates in ongoing committee amendments and Strasbourg Plenary votes.`;

  const headline = `${country} · ${group}${detail?.leadershipRoles ? ' · Leadership Role' : ''}`;

  return {
    headline,
    summary: `${experiencePhrase} ${stancePhrase} ${votePhrase}`,
    supportedLaws,
    opposedLaws,
    focusTags: Array.from(focusSet).slice(0, 3),
  };
}
