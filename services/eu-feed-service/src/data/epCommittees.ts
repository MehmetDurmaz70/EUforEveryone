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

export function decodeCommitteeCode(raw: string): { code: string; name: string } | null {
  const token = (raw || '').split('/').pop()?.toUpperCase().trim() || '';
  if (!token) return null;
  if (EP_COMMITTEE_NAMES[token]) {
    return { code: token, name: EP_COMMITTEE_NAMES[token] };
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
