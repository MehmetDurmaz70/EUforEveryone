// Deutsche Welle (DW) & European Commission crisp editorial design tokens
export const DW_FONT =
  "'Noto Sans', 'Inter', 'Helvetica Neue', 'Segoe UI', Arial, -apple-system, BlinkMacSystemFont, sans-serif";

export const DW_COLORS = {
  ink: '#0F172A',
  inkMuted: '#475569',
  inkSoft: '#64748B',
  surface: '#FFFFFF',
  surfaceSubtle: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  euBlue: '#003399',
  dwCyan: '#0098FF',
  dwNavy: '#0B1D39',
  success: '#15803D',
  danger: '#B91C1C',
  amber: '#B45309',
};

export const PROCEDURE_TYPE_LABELS: Record<string, string> = {
  COD: 'Ordinary Legislative (Co-Decision)',
  CNS: 'Consultation Procedure',
  NLE: 'Non-Legislative / Consent',
  APP: 'Consent Procedure',
  INI: 'Own-Initiative Report',
  RSP: 'Plenary Resolution',
  VOTE: 'Plenary Main Vote',
};
