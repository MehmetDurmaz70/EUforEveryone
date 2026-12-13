import { GroupVoteBreakdown, LegislativeProcedure, SourceHealth } from '../types';
import { POLITICAL_GROUPS } from '../data/institutions';

const HOWTHEYVOTE_URL = 'https://howtheyvote.eu/api/votes?page_size=8&sort_by=timestamp&sort_order=desc';

const GROUP_COLOR_MAP = new Map(POLITICAL_GROUPS.map((g) => [g.shortName.toUpperCase(), g.color]));

function mapGroupCode(raw: string): { shortName: string; color: string } {
  const u = (raw || '').toUpperCase();
  if (u.includes('EPP') || u.includes('PPE')) return { shortName: 'EPP', color: '#2563EB' };
  if (u.includes('S&D') || u.includes('SD')) return { shortName: 'S&D', color: '#D62839' };
  if (u.includes('PFE') || u.includes('PATRIOT') || u.includes('ID')) return { shortName: 'PfE', color: '#1E293B' };
  if (u.includes('ECR')) return { shortName: 'ECR', color: '#1E4E8C' };
  if (u.includes('RENEW')) return { shortName: 'Renew', color: '#E5A910' };
  if (u.includes('GREEN') || u.includes('GREENS')) return { shortName: 'Greens/EFA', color: '#2A9D5C' };
  if (u.includes('LEFT') || u.includes('GUE')) return { shortName: 'The Left', color: '#A61C3C' };
  if (u.includes('ESN')) return { shortName: 'ESN', color: '#475569' };
  return { shortName: raw || 'NI', color: GROUP_COLOR_MAP.get(u) || '#64748B' };
}

export async function fetchHowTheyVoteProcedures(): Promise<{
  procedures: LegislativeProcedure[];
  health: SourceHealth;
}> {
  const checkedAt = new Date().toISOString();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(HOWTHEYVOTE_URL, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EUforCitizens-MIS233/1.0',
      },
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json: any = await res.json();
    const results: any[] = Array.isArray(json?.results) ? json.results : [];

    const procedures: LegislativeProcedure[] = results.slice(0, 6).map((v: any, idx: number) => {
      const ref = v.reference || `EP-VOTE-${v.id || idx}`;
      const title = v.display_title || v.description || `European Parliament Roll-Call Vote #${v.id}`;
      const stats = v.stats || {};
      const totalFor = Number(stats.total?.FOR ?? 0);
      const totalAgainst = Number(stats.total?.AGAINST ?? 0);
      const totalAbstain = Number(stats.total?.ABSTENTION ?? 0);

      const byGroupRaw: any[] = Array.isArray(stats.by_group) ? stats.by_group : [];
      const byGroup: GroupVoteBreakdown[] = byGroupRaw.map((bg: any) => {
        const mapped = mapGroupCode(bg.group?.code || bg.group?.short_label || bg.group?.label || 'NI');
        return {
          group: mapped.shortName,
          color: mapped.color,
          forVotes: Number(bg.stats?.FOR ?? 0),
          againstVotes: Number(bg.stats?.AGAINST ?? 0),
          abstentions: Number(bg.stats?.ABSTENTION ?? 0),
        };
      });

      const voteDate = v.timestamp ? String(v.timestamp).slice(0, 10) : checkedAt.slice(0, 10);
      const passed = totalFor > totalAgainst;

      return {
        id: `htv-${v.id || idx}`,
        reference: String(ref),
        shortTitle: String(title).length > 70 ? `${String(title).slice(0, 67)}...` : String(title),
        title: String(title),
        policyArea: 'Rule of Law & Democracy',
        summary: `Official Plenary roll-call vote recorded on ${voteDate} via HowTheyVote.eu (${totalFor} For, ${totalAgainst} Against, ${totalAbstain} Abstentions).`,
        citizenImpact: passed
          ? `Approved by elected MEPs (${totalFor} to ${totalAgainst}). Shows which political families built the winning majority in Strasbourg.`
          : `Rejected by Parliament (${totalAgainst} Against vs ${totalFor} For). Demonstrates parliamentary checks on proposals.`,
        lastUpdated: v.timestamp ? new Date(v.timestamp).toISOString() : checkedAt,
        affectedCountries: ['FRA', 'DEU', 'ITA', 'ESP'],
        currentStage: 'ep_plenary_1st',
        officialUrl: `https://howtheyvote.eu/votes/${v.id}`,
        stages: [
          { key: 'commission_proposal', label: 'Proposal / Initiative', institution: 'commission', status: 'completed', note: 'Submitted for European Parliament consideration.' },
          { key: 'ep_committee', label: 'EP Committee Report', institution: 'parliament', status: 'completed', note: 'Prepared by responsible parliamentary committee.' },
          { key: 'ep_plenary_1st', label: 'EP Plenary Roll-Call Vote', institution: 'parliament', date: voteDate, status: 'current', note: `Plenary voted ${totalFor} For vs ${totalAgainst} Against (${totalAbstain} Abstentions).` },
          { key: 'council_position', label: 'Council Action', institution: 'council', status: 'upcoming', note: 'Transmitted to Council of the EU / Commission.' },
          { key: 'trilogue_2nd', label: 'Trilogue', institution: 'joint', status: 'upcoming', note: 'Follow-up inter-institutional coordination.' },
          { key: 'adopted', label: 'Final Adoption', institution: 'joint', status: 'upcoming', note: 'Final signature & publication.' },
        ],
        voteResult:
          totalFor + totalAgainst + totalAbstain > 0
            ? {
                date: voteDate,
                totalFor,
                totalAgainst,
                totalAbstain,
                passed,
                source: 'HowTheyVote.eu Live API',
                byGroup,
              }
            : undefined,
      };
    });

    return {
      procedures,
      health: {
        source: 'HowTheyVote.eu Roll-Call Votes API',
        institution: 'votes',
        url: HOWTHEYVOTE_URL,
        status: procedures.length > 0 ? 'live' : 'fallback',
        itemCount: procedures.length,
        lastChecked: checkedAt,
      },
    };
  } catch (err) {
    return {
      procedures: [],
      health: {
        source: 'HowTheyVote.eu Roll-Call Votes API',
        institution: 'votes',
        url: HOWTHEYVOTE_URL,
        status: 'fallback',
        itemCount: 0,
        lastChecked: checkedAt,
        error: err instanceof Error ? err.message : 'Unknown error',
      },
    };
  }
}
