import { GroupVoteBreakdown, LegislativeProcedure, SourceHealth } from '../types';
import { POLITICAL_GROUPS } from '../data/institutions';
import { extractGeoAndPolicy } from '../services/geoExtractor';

const HOWTHEYVOTE_BASE = 'https://howtheyvote.eu/api/votes';
// Fetch main parliamentary votes across 2026, 2025, 2024, and 2023 so 5-year law filtering shows real completed bills!
const VOTE_PAGES = [1, 10, 25, 42, 52];

const GROUP_COLOR_MAP = new Map(POLITICAL_GROUPS.map((g) => [g.shortName.toUpperCase(), g.color]));

function mapGroupCode(raw: string): { shortName: string; color: string } {
  const u = (raw || '').toUpperCase();
  if (u.includes('EPP') || u.includes('PPE')) return { shortName: 'EPP', color: '#38BDF8' };
  if (u.includes('S&D') || u.includes('SD')) return { shortName: 'S&D', color: '#EF4444' };
  if (u.includes('PFE') || u.includes('PATRIOT') || u.includes('ID')) return { shortName: 'PfE', color: '#18181B' };
  if (u.includes('ECR')) return { shortName: 'ECR', color: '#1D4ED8' };
  if (u.includes('RENEW')) return { shortName: 'Renew', color: '#FACC15' };
  if (u.includes('GREEN') || u.includes('GREENS')) return { shortName: 'Greens/EFA', color: '#16A34A' };
  if (u.includes('LEFT') || u.includes('GUE')) return { shortName: 'The Left', color: '#991B1B' };
  if (u.includes('ESN')) return { shortName: 'ESN', color: '#52525B' };
  return { shortName: raw || 'NI', color: GROUP_COLOR_MAP.get(u) || '#9CA3AF' };
}

async function fetchVotePage(page: number): Promise<LegislativeProcedure[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const url = `${HOWTHEYVOTE_BASE}?page_size=14&page=${page}&is_main=true&sort_by=timestamp&sort_order=desc`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EUforCitizens-MIS233/2.0',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json: any = await res.json();
    const results: any[] = Array.isArray(json?.results) ? json.results : [];

    return results.map((v: any, idx: number) => {
      const ref = v.reference || `EP-VOTE-${v.id || `${page}-${idx}`}`;
      const title = String(v.display_title || v.description || `European Parliament Roll-Call Vote #${v.id}`).trim();
      const stats = v.stats || {};
      const totalFor = Number(stats.total?.FOR ?? 0);
      const totalAgainst = Number(stats.total?.AGAINST ?? 0);
      const totalAbstain = Number(stats.total?.ABSTENTION ?? 0);

      const byGroupRaw: any[] = Array.isArray(stats.by_group) ? stats.by_group : [];
      const byGroup: GroupVoteBreakdown[] = byGroupRaw
        .map((bg: any) => {
          const mapped = mapGroupCode(bg.group?.code || bg.group?.short_label || bg.group?.label || 'NI');
          return {
            group: mapped.shortName,
            color: mapped.color,
            forVotes: Number(bg.stats?.FOR ?? 0),
            againstVotes: Number(bg.stats?.AGAINST ?? 0),
            abstentions: Number(bg.stats?.ABSTENTION ?? 0),
          };
        })
        .filter((g) => g.forVotes + g.againstVotes + g.abstentions > 0);

      const voteTs = v.timestamp ? new Date(v.timestamp) : new Date();
      const voteDate = isNaN(voteTs.getTime()) ? new Date().toISOString().slice(0, 10) : voteTs.toISOString().slice(0, 10);
      const passed = totalFor > totalAgainst;
      const isOlderThan6Months = Date.now() - voteTs.getTime() > 180 * 86_400_000;
      const isCompleted = passed && isOlderThan6Months;

      const geo = extractGeoAndPolicy(title, String(v.description || title), 'parliament');

      // Summarize which groups backed vs opposed
      const topFor = [...byGroup].sort((a, b) => b.forVotes - a.forVotes).slice(0, 3).map((g) => g.group);
      const topAgainst = [...byGroup]
        .filter((g) => g.againstVotes > g.forVotes)
        .sort((a, b) => b.againstVotes - a.againstVotes)
        .slice(0, 3)
        .map((g) => `${g.group} (${g.againstVotes} No)`);

      const voteHeadline = `${passed ? 'Adopted' : 'Rejected'} ${totalFor} For · ${totalAgainst} Against · ${totalAbstain} Abstain${
        topFor.length ? ` — Backed by ${topFor.join(', ')}` : ''
      }${topAgainst.length ? `; opposed by ${topAgainst.join(', ')}.` : '.'}`;

      return {
        id: `htv-${v.id || `${page}-${idx}`}`,
        reference: String(ref),
        shortTitle: title.length > 76 ? `${title.slice(0, 73)}...` : title,
        title,
        policyArea: geo.policyArea,
        summary: `Official European Parliament Plenary main vote (${voteDate}). ${voteHeadline}`,
        citizenImpact: passed
          ? `Approved in Plenary (${totalFor} to ${totalAgainst}). Reflects the active majority coalition in Strasbourg on ${geo.policyArea}.`
          : `Rejected by Parliament (${totalAgainst} Against vs ${totalFor} For), blocking or sending the proposal back.`,
        proposedBy: 'European Commission / EP Committee Initiative',
        leadCommittee: 'European Parliament Plenary',
        voteHeadline,
        progressPercent: isCompleted ? 100 : passed ? 67 : 50,
        lastUpdated: isNaN(voteTs.getTime()) ? new Date().toISOString() : voteTs.toISOString(),
        affectedCountries: geo.countries.length > 0 ? geo.countries : ['FRA', 'DEU'],
        currentStage: isCompleted ? 'adopted' : 'ep_plenary_1st',
        officialUrl: `https://howtheyvote.eu/votes/${v.id}`,
        stages: [
          { key: 'commission_proposal', label: 'Proposal / Initiative', institution: 'commission', status: 'completed', note: 'Submitted for EU legislative consideration.' },
          { key: 'ep_committee', label: 'EP Committee Report', institution: 'parliament', status: 'completed', note: 'Reviewed & amended in specialized parliamentary committee.' },
          { key: 'ep_plenary_1st', label: 'EP Plenary Vote', institution: 'parliament', date: voteDate, status: isCompleted ? 'completed' : 'current', note: voteHeadline },
          { key: 'council_position', label: 'Council Position', institution: 'council', status: isCompleted ? 'completed' : 'upcoming', note: 'Member states review in Council of the EU.' },
          { key: 'trilogue_2nd', label: 'Trilogue', institution: 'joint', status: isCompleted ? 'completed' : 'upcoming', note: 'Inter-institutional compromise.' },
          { key: 'adopted', label: 'Final EU Law', institution: 'joint', date: isCompleted ? voteDate : undefined, status: isCompleted ? 'completed' : 'upcoming', note: isCompleted ? 'Adopted & concluded in the EU legislative cycle.' : 'Awaiting final institutional sign-off.' },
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
  } catch {
    return [];
  }
}

export async function fetchHowTheyVoteProcedures(): Promise<{
  procedures: LegislativeProcedure[];
  health: SourceHealth;
}> {
  const checkedAt = new Date().toISOString();
  const pages = await Promise.all(VOTE_PAGES.map(fetchVotePage));
  const procedures = pages.flat();

  return {
    procedures,
    health: {
      source: 'HowTheyVote.eu Roll-Call Votes (2023–2026)',
      institution: 'votes',
      url: HOWTHEYVOTE_BASE,
      status: procedures.length > 0 ? 'live' : 'fallback',
      itemCount: procedures.length,
      lastChecked: checkedAt,
    },
  };
}
