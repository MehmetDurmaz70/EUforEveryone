export type InstitutionId = 'commission' | 'parliament' | 'council' | 'ecb';

export type GeoScope = 'country' | 'region' | 'eu-wide';

export interface EuNewsItem {
  id: string;
  institution: InstitutionId;
  institutionName: string;
  title: string;
  description: string;
  fullText?: string;
  url: string;
  publishedAt: string;
  countries: string[];
  countryNames: string[];
  geoScope?: GeoScope;
  region: string;
  regions?: string[];
  policyArea: string;
  procedureRef?: string;
  isLiveFetched: boolean;
}

export interface PoliticalGroupInfo {
  id: string;
  shortName: string;
  fullName: string;
  color: string;
  ideology: string;
  spectrumPos?: number;
  citizenSummary?: string;
  keyStances?: string[];
  exampleParties?: string[];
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

export interface MepCommitteeRole {
  code: string;
  name: string;
  role: string;
}

export interface MepIndividualVote {
  voteId: string;
  title: string;
  date: string;
  position: 'FOR' | 'AGAINST' | 'ABSTENTION' | 'DID_NOT_VOTE';
  groupPosition?: string;
  brokeWithGroup: boolean;
  result: string;
  url: string;
}

export interface MepSpeechTopic {
  date: string;
  topic: string;
}

export interface MepDetailedProfile {
  id: string;
  fullName: string;
  countryCode: string;
  countryName: string;
  politicalGroup: string;
  nationalParty?: string;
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
  committees?: MepCommitteeRole[];
  delegations?: string[];
  individualVotes?: MepIndividualVote[];
  partyLoyaltyPct?: number;
  recentSpeeches?: MepSpeechTopic[];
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
  officialProfileUrl?: string;
}

export interface EuInstitution {
  id: InstitutionId;
  name: string;
  shortName: string;
  city: string;
  countryCode: string;
  coordinates: [number, number];
  color: string;
  plainEnglishTagline?: string;
  whoSitsHere?: string;
  citizenImpact?: string;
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

export type ProcedureType = 'COD' | 'CNS' | 'NLE' | 'APP' | 'INI' | 'RSP' | 'VOTE';

export interface ProcedureEvent {
  date?: string;
  institution: InstitutionId | 'joint';
  stage: string;
  label: string;
  detail: string;
  status: 'completed' | 'current' | 'upcoming';
  isLoopBack?: boolean;
}

export interface LegislativeProcedure {
  id: string;
  reference: string;
  procedureType?: ProcedureType;
  title: string;
  shortTitle: string;
  policyArea: string;
  summary: string;
  citizenImpact?: string;
  proposedBy?: string;
  leadCommittee?: string;
  rapporteurs?: string;
  voteHeadline?: string;
  progressPercent?: number;
  introducedDate?: string;
  lastUpdated?: string;
  affectedCountries: string[];
  currentStage: OlpStageKey;
  stages: OlpStage[];
  events?: ProcedureEvent[];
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

export interface MapPanelOptions {
  developerName: string;
  defaultView: 'europe' | 'world';
  summarizerMode: 'textrank' | 'tfidf';
  showPulseRings: boolean;
  showAiBenchmark: boolean;
  accentColor: string;
}

export type MapCameraPreset = 'world' | 'europe' | 'africa' | 'mena' | 'asia' | 'americas';

export type WorkspaceTab = 'map' | 'news' | 'institutions' | 'laws' | 'guide';

export type DrawerSelection =
  | { kind: 'country'; iso3: string; name: string }
  | { kind: 'scope'; label: string; scopeType: 'eu-wide' | 'region' }
  | { kind: 'institution'; id: InstitutionId }
  | { kind: 'legislation'; procedureId?: string }
  | null;
