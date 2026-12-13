export const EP_COMMITTEE_NAMES: Record<string, string> = {
  AFET: 'Foreign Affairs',
  DROI: 'Human Rights',
  SEDE: 'Security & Defence',
  DEVE: 'Development & Global Aid',
  INTA: 'International Trade',
  BUDG: 'Budgets',
  CONT: 'Budgetary Control',
  ECON: 'Economic & Monetary Affairs',
  FISC: 'Tax Matters',
  EMPL: 'Employment & Social Affairs',
  ENVI: 'Environment, Climate & Food Safety',
  SANT: 'Public Health',
  ITRE: 'Industry, Research & Energy',
  IMCO: 'Internal Market & Consumer Protection',
  TRAN: 'Transport & Tourism',
  REGI: 'Regional Development',
  AGRI: 'Agriculture & Rural Development',
  PECH: 'Fisheries',
  CULT: 'Culture & Education',
  JURI: 'Legal Affairs',
  LIBE: 'Civil Liberties, Justice & Home Affairs',
  AFCO: 'Constitutional Affairs',
  FEMM: "Women's Rights & Gender Equality",
  PETI: 'Petitions',
  HOUS: 'Housing Crisis',
  EUDS: 'European Democracy Shield',
};

// Official 10th-Term (2024-2029) EP Open Data v2 corporate-body org IDs
export const EP_ORG_ID_TO_CODE: Record<string, string> = {
  '6562': 'AFET',
  '6563': 'DEVE',
  '6564': 'INTA',
  '6565': 'DROI',
  '6566': 'SEDE',
  '6567': 'BUDG',
  '6568': 'CONT',
  '6570': 'ECON',
  '6571': 'FISC',
  '6572': 'EMPL',
  '6573': 'ENVI',
  '6574': 'SANT',
  '6576': 'ITRE',
  '6579': 'IMCO',
  '6580': 'TRAN',
  '6581': 'REGI',
  '6582': 'AGRI',
  '6583': 'PECH',
  '6584': 'CULT',
  '6585': 'JURI',
  '6586': 'LIBE',
  '6587': 'AFCO',
  '6588': 'FEMM',
  '6591': 'PETI',
  '6622': 'D-TR',
};

export function decodeCommitteeCode(raw: string): { code: string; name: string } | null {
  const token = (raw || '').split('/').pop()?.toUpperCase().trim() || '';
  if (!token) return null;
  const resolved = EP_ORG_ID_TO_CODE[token] || token;
  if (EP_COMMITTEE_NAMES[resolved]) {
    return { code: resolved, name: EP_COMMITTEE_NAMES[resolved] };
  }
  return null;
}

export function formatRoleLabel(rawRole: string): string {
  const code = (rawRole || '').split('/').pop()?.toUpperCase() || '';
  if (code === 'CHAIR' || code === 'CHAIR_CO') return 'Chair';
  if (code === 'CHAIR_VICE') return 'Vice-Chair';
  if (code === 'PRESIDENT') return 'President';
  if (code === 'PRESIDENT_VICE') return 'Vice-President';
  if (code === 'MEMBER_SUBSTITUTE' || code === 'SUBSTITUTE') return 'Substitute Member';
  if (code === 'MEMBER') return 'Member';
  if (code === 'QUAESTOR') return 'Quaestor';
  return code ? code.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : 'Member';
}
