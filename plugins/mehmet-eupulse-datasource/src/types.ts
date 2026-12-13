import { DataQuery, DataSourceJsonData } from '@grafana/data';

export type InstitutionId = 'commission' | 'parliament' | 'council' | 'ecb';

export interface EuPulseDataSourceOptions extends DataSourceJsonData {
  apiUrl?: string;
  wsUrl?: string;
  enableWebSocket?: boolean;
}

export interface EuPulseQuery extends DataQuery {
  institutions?: InstitutionId[];
  policyArea?: string;
  country?: string;
  useWebSocket?: boolean;
  limit?: number;
}

export const DEFAULT_QUERY: Partial<EuPulseQuery> = {
  institutions: ['commission', 'parliament', 'council', 'ecb'],
  policyArea: 'All',
  country: 'ALL',
  useWebSocket: true,
  limit: 600,
};

export const POLICY_AREAS: string[] = [
  'All',
  'Economy & Trade',
  'Foreign Policy & Security',
  'Climate & Energy',
  'Digital & AI',
  'Enlargement & Neighborhood',
  'Global Aid & Development',
  'Rule of Law & Democracy',
  'Monetary Policy',
];

export const ALL_INSTITUTIONS: Array<{ id: InstitutionId; label: string }> = [
  { id: 'commission', label: 'European Commission' },
  { id: 'parliament', label: 'European Parliament' },
  { id: 'council', label: 'Council of the EU' },
  { id: 'ecb', label: 'European Central Bank' },
];
