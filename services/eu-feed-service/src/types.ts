export type InstitutionId = 'commission' | 'parliament' | 'council' | 'ecb';

export type PolicyArea =
  | 'Economy & Trade'
  | 'Foreign Policy & Security'
  | 'Climate & Energy'
  | 'Digital & AI'
  | 'Enlargement & Neighborhood'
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
  countries: string[]; // ISO Alpha-3 codes (e.g., 'TUR', 'UKR', 'DEU', 'USA')
  countryNames: string[];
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
  seats: number;
}

export interface MepMember {
  id: string;
  fullName: string;
  countryCode: string; // ISO3
  countryName: string;
  politicalGroup: string; // EPP, S&D, PfE, ECR, Renew, Greens/EFA, The Left, ESN, NI
  nationalParty?: string;
  committee?: string;
  role?: string;
}

export interface InstitutionMember {
  name: string;
  countryCode: string;
  countryName: string;
  role: string;
  partyFamily: string;
}

export interface EuInstitution {
  id: InstitutionId;
  name: string;
  shortName: string;
  city: string;
  countryCode: string;
  coordinates: [number, number]; // [lon, lat]
  color: string;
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
  reference: string; // e.g., 2021/0106(COD)
  title: string;
  shortTitle: string;
  policyArea: PolicyArea;
  summary: string;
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
  institution: InstitutionId | 'votes';
  url: string;
  status: 'live' | 'fallback';
  itemCount: number;
  lastChecked: string;
  error?: string;
}

export interface EuPulseSnapshot {
  timestamp: string;
  news: EuNewsItem[];
  institutions: EuInstitution[];
  meps: MepMember[];
  politicalGroups: PoliticalGroupInfo[];
  procedures: LegislativeProcedure[];
  sourceHealth: SourceHealth[];
}
