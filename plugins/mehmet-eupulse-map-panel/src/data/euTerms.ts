export type EuTermId =
  | 'all'
  | 'term10'
  | 'term9'
  | 'term8'
  | 'term7'
  | 'term6'
  | 'term5'
  | 'pre1999'
  | 'custom';

export interface EuTermOption {
  id: EuTermId;
  badgeLabel: string;
  shortLabel: string;
  label: string;
  fromDate?: string; // YYYY-MM-DD
  toDate?: string;   // YYYY-MM-DD (undefined = present)
  highlights: string;
}

export const EU_PARLIAMENTARY_TERMS: EuTermOption[] = [
  {
    id: 'all',
    badgeLabel: 'All Archive (1985–2026)',
    shortLabel: 'All Archive (1985–2026)',
    label: 'All Archive (1985–2026)',
    highlights: 'Full 131,706+ official EU Press Corner & Parliamentary archive',
  },
  {
    id: 'term10',
    badgeLabel: '10th Term (2024–Now)',
    shortLabel: '10th Term · von der Leyen II (2024–Present)',
    label: '10th Term · von der Leyen II (Jul 2024 – Present)',
    fromDate: '2024-07-16',
    highlights: 'Current 2024–2029 Parliament · Competitiveness, Defence (EDIP), Clean Industrial Deal',
  },
  {
    id: 'term9',
    badgeLabel: '9th Term (2019–24)',
    shortLabel: '9th Term · von der Leyen I (2019–2024)',
    label: '9th Term · von der Leyen I (Jul 2019 – Jul 2024)',
    fromDate: '2019-07-02',
    toDate: '2024-07-15',
    highlights: 'European Green Deal, NextGenerationEU, EU AI Act, CBAM, Ukraine support',
  },
  {
    id: 'term8',
    badgeLabel: '8th Term (2014–19)',
    shortLabel: '8th Term · Juncker (2014–2019)',
    label: '8th Term · Juncker Commission (Jul 2014 – Jul 2019)',
    fromDate: '2014-07-01',
    toDate: '2019-07-01',
    highlights: 'GDPR, Brexit negotiations, 2016 EU–Türkiye Statement, Capital Markets Union',
  },
  {
    id: 'term7',
    badgeLabel: '7th Term (2009–14)',
    shortLabel: '7th Term · Barroso II (2009–2014)',
    label: '7th Term · Barroso II (Jul 2009 – Jun 2014)',
    fromDate: '2009-07-14',
    toDate: '2014-06-30',
    highlights: 'Lisbon Treaty entry, Eurozone debt crisis & Banking Union, Croatia accession',
  },
  {
    id: 'term6',
    badgeLabel: '6th Term (2004–09)',
    shortLabel: '6th Term · Barroso I (2004–2009)',
    label: '6th Term · Barroso I (Jul 2004 – Jul 2009)',
    fromDate: '2004-07-20',
    toDate: '2009-07-13',
    highlights: '2004 Big Bang Enlargement, launch of EU–Türkiye accession talks (2005)',
  },
  {
    id: 'term5',
    badgeLabel: '5th Term (1999–04)',
    shortLabel: '5th Term · Prodi (1999–2004)',
    label: '5th Term · Prodi Commission (Jul 1999 – Jul 2004)',
    fromDate: '1999-07-20',
    toDate: '2004-07-19',
    highlights: 'Launch of Euro banknotes (2002), 1999 Helsinki Summit, Nice Treaty',
  },
  {
    id: 'pre1999',
    badgeLabel: 'Pre-1999 (1985–99)',
    shortLabel: 'Pre-1999 · Delors & Santer (1985–1999)',
    label: 'Pre-1999 · Delors & Santer (1985 – Jul 1999)',
    fromDate: '1985-01-01',
    toDate: '1999-07-19',
    highlights: 'Single Market, Maastricht Treaty, 1995 EU–Türkiye Customs Union',
  },
  {
    id: 'custom',
    badgeLabel: 'Custom Range',
    shortLabel: 'Custom Date Range…',
    label: 'Custom Date Range…',
    highlights: 'Pick any start and end date',
  },
];

export function resolveEuTermDates(
  termId: EuTermId,
  customFrom: string,
  customTo: string
): { fromDate?: string; toDate?: string; fromMs?: number; toMs?: number } {
  const todayStr = new Date().toISOString().slice(0, 10);
  if (termId === 'all') {
    return {
      fromDate: undefined,
      toDate: undefined,
      fromMs: Date.parse('1985-01-01T00:00:00Z'),
      toMs: Date.now(),
    };
  }
  if (termId === 'custom') {
    const f = customFrom || undefined;
    const t = customTo || undefined;
    return {
      fromDate: f,
      toDate: t,
      fromMs: f ? Date.parse(`${f}T00:00:00Z`) : undefined,
      toMs: t ? Date.parse(`${t}T23:59:59Z`) : Date.now(),
    };
  }
  const found = EU_PARLIAMENTARY_TERMS.find((x) => x.id === termId);
  if (!found) return {};
  const f = found.fromDate;
  const t = found.toDate || todayStr;
  return {
    fromDate: f,
    toDate: found.toDate, // keep undefined for present so live Today RSS always shows!
    fromMs: f ? Date.parse(`${f}T00:00:00Z`) : undefined,
    toMs: found.toDate ? Date.parse(`${t}T23:59:59Z`) : Date.now(),
  };
}
