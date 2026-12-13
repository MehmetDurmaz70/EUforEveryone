export type InstitutionId = 'commission' | 'parliament' | 'council' | 'ecb';

export type PolicyArea =
  | 'Economy & Trade'
  | 'Foreign Policy & Security'
  | 'Climate & Energy'
  | 'Digital & AI'
  | 'Enlargement & Neighborhood'
  | 'Global Aid & Development'
  | 'Rule of Law & Democracy'
  | 'Monetary Policy';

export interface EuNewsItem {
  id: string;
  institution: InstitutionId;
  institutionName: string;
  title: string;
  description: string;
  url: string;
  publishedAt: string;
  countries: string[]; // ISO Alpha-3 codes (empty or specific countries, no fake BEL padding)
  countryNames: string[];
  region: string; // Europe, Africa, MENA, Asia-Pacific, Americas, Global
  policyArea: PolicyArea;
  procedureRef?: string;
  isLiveFetched: boolean;
}

export interface PoliticalGroupInfo {
  id: string;
  shortName: string;
  fullName: string;
  color: string;
  ideology: string;
  spectrumPos: number; // 1 (far-left) to 10 (far-right)
  citizenSummary: string;
  keyStances: string[];
  exampleParties: string[];
  seats: number;
}

export interface MepMember {
  id: string;
  fullName: string;
  countryCode: string;
  countryName: string;
  politicalGroup: string;
  nationalParty?: string;
  committee?: string;
  role?: string;
  photoUrl?: string;
  bio?: string;
  profileUrl?: string;
}

export interface MepDetailedProfile {
  id: string;
  fullName: string;
  countryCode: string;
  countryName: string;
  politicalGroup: string;
  photoUrl?: string;
  profileUrl?: string;
  birthDate?: string;
  placeOfBirth?: string;
  homepage?: string;
  totalMemberships: number;
  committeeRoles: number;
  delegationRoles: number;
  leadershipRoles: number;
  activeSinceYear: number;
  recentRoles: string[];
  fetchedLive: boolean;
}

export interface InstitutionMember {
  name: string;
  countryCode: string;
  countryName: string;
  role: string;
  partyFamily: string;
  photoUrl?: string;
  bio?: string;
}

export interface EuInstitution {
  id: InstitutionId;
  name: string;
  shortName: string;
  city: string;
  countryCode: string;
  coordinates: [number, number];
  color: string;
  plainEnglishTagline: string;
  whoSitsHere: string;
  citizenImpact: string;
  roleSummary: string;
  olpRole: string;
  treatyBasis: string;
  memberCount: number;
  officialUrl: string;
  feedUrl: string;
  leadership: InstitutionMember[];
}

export type OlpStageKey =
  | 'commission_proposal'
  | 'ep_committee'
  | 'ep_plenary_1st'
  | 'council_position'
  | 'trilogue_2nd'
  | 'adopted';

export interface OlpStage {
  key: OlpStageKey;
  label: string;
  institution: InstitutionId | 'joint';
  date?: string;
  status: 'completed' | 'current' | 'upcoming';
  note: string;
}

export interface GroupVoteBreakdown {
  group: string;
  color: string;
  forVotes: number;
  againstVotes: number;
  abstentions: number;
}

export interface LegislativeProcedure {
  id: string;
  reference: string;
  title: string;
  shortTitle: string;
  policyArea: PolicyArea;
  summary: string;
  citizenImpact: string;
  proposedBy?: string;
  leadCommittee?: string;
  rapporteurs?: string;
  voteHeadline?: string;
  progressPercent?: number;
  lastUpdated: string;
  affectedCountries: string[];
  currentStage: OlpStageKey;
  stages: OlpStage[];
  voteResult?: {
    date: string;
    totalFor: number;
    totalAgainst: number;
    totalAbstain: number;
    passed: boolean;
    source: string;
    byGroup: GroupVoteBreakdown[];
  };
  officialUrl: string;
}

export interface SourceHealth {
  source: string;
  institution: InstitutionId | 'votes' | 'global';
  url: string;
  status: 'live' | 'fallback';
  itemCount: number;
  lastChecked: string;
  error?: string;
}

export interface EuPulseSnapshot {
  timestamp: string;
  rangeApplied?: { from: number; to: number };
  totalAvailableNews: number;
  news: EuNewsItem[];
  institutions: EuInstitution[];
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  procedures: LegislativeProcedure[];
  sourceHealth: SourceHealth[];
}
