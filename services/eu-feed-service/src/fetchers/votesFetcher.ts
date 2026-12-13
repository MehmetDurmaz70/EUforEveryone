import { GroupVoteBreakdown, LegislativeProcedure, ProcedureEvent, ProcedureType, SourceHealth } from '../types';
import { POLITICAL_GROUPS } from '../data/institutions';
import { extractGeoAndPolicy } from '../services/geoExtractor';

const HOWTHEYVOTE_BASE = 'https://howtheyvote.eu/api/votes';
// Sample pages spanning 2026 -> 2021 for fast startup baseline
const VOTE_PAGES = [1, 25, 52, 90, 115, 140];

let latestLawsTotalCount = 2577;
const detailVoteCache = new Map<string, LegislativeProcedure>();

export function getLawsArchiveTotalCount(): number {
  return latestLawsTotalCount;
}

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

async function fetchVoteDetailRaw(voteId: string): Promise<any | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${HOWTHEYVOTE_BASE}/${encodeURIComponent(voteId)}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EUforEveryone-MIS233/4.0',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function mapHowTheyVoteItem(v: any, statsOverride: any | null, idx: number, page: number): LegislativeProcedure {
  const ref = v.reference || `EP-VOTE-${v.id || `${page}-${idx}`}`;
  const title = String(v.display_title || v.description || `European Parliament Roll-Call Vote #${v.id}`).trim();
  const stats = statsOverride || v.stats || null;
  const totalFor = Number(stats?.total?.FOR ?? 0);
  const totalAgainst = Number(stats?.total?.AGAINST ?? 0);
  const totalAbstain = Number(stats?.total?.ABSTENTION ?? 0);
  const hasRollCall = totalFor + totalAgainst + totalAbstain > 0;

  const byGroupRaw: any[] = Array.isArray(stats?.by_group) ? stats.by_group : [];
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
  const rawResult = String(v.result || '').toUpperCase();
  const passed = hasRollCall ? totalFor >= totalAgainst : rawResult !== 'REJECTED';
  const subjectText = `${v.amendment_subject || ''} ${v.description || ''}`.toLowerCase();
  const isFinalAgreement =
    subjectText.includes('provisional agreement') ||
    subjectText.includes('accord provisoire') ||
    subjectText.includes('final') ||
    subjectText.includes('vote: resolution');
  const isOlderThan6Months = Date.now() - voteTs.getTime() > 180 * 86_400_000;
  const isCompleted = passed && (isFinalAgreement || isOlderThan6Months);

  const committees: any[] = Array.isArray(v.responsible_committees) ? v.responsible_committees : [];
  const leadCommittee =
    committees.length > 0
      ? committees.map((c: any) => `${c.abbreviation || c.code} — ${c.label}`).slice(0, 2).join(' · ')
      : 'European Parliament Plenary';

  const geo = extractGeoAndPolicy(title, `${v.description || ''} ${v.amendment_subject || ''}`, 'parliament');
  const apiGeoIso3 = (Array.isArray(v.geo_areas) ? v.geo_areas : [])
    .map((g: any) => String(g?.code || '').toUpperCase())
    .filter((c: string) => /^[A-Z]{3}$/.test(c));
  const countries = Array.from(new Set([...apiGeoIso3, ...geo.countries]));

  const topFor = [...byGroup].sort((a, b) => b.forVotes - a.forVotes).slice(0, 3).map((g) => g.group);
  const topAgainst = [...byGroup]
    .filter((g) => g.againstVotes > g.forVotes)
    .sort((a, b) => b.againstVotes - a.againstVotes)
    .slice(0, 3)
    .map((g) => `${g.group} (${g.againstVotes} No)`);

  const voteHeadline = hasRollCall
    ? `${passed ? 'Adopted' : 'Rejected'} ${totalFor} For · ${totalAgainst} Against · ${totalAbstain} Abstain${
        topFor.length ? ` — Backed by ${topFor.join(', ')}` : ''
      }${topAgainst.length ? `; opposed by ${topAgainst.join(', ')}.` : '.'}`
    : `${passed ? 'Adopted' : 'Rejected'} in EP Plenary (${voteDate})${
        v.amendment_subject ? ` · ${v.amendment_subject}` : ''
      }.`;

  const isResolution =
    String(ref).startsWith('B') ||
    String(ref).startsWith('RC-B') ||
    subjectText.includes('resolution') ||
    title.toLowerCase().startsWith('case of ') ||
    title.toLowerCase().startsWith('condemnation of ');
  const procedureType: ProcedureType = isResolution
    ? 'RSP'
    : isFinalAgreement
    ? 'COD'
    : String(ref).startsWith('A')
    ? 'INI'
    : 'VOTE';

  const events: ProcedureEvent[] = isResolution
    ? [
        {
          institution: 'parliament',
          stage: 'MOTION',
          label: 'Motion for Resolution Tabled',
          detail: `Parliamentary political groups tabled ${ref} for urgent Plenary debate.`,
          status: 'completed',
        },
        {
          date: voteDate,
          institution: 'parliament',
          stage: 'PLENARY_VOTE',
          label: passed ? 'EP Plenary Resolution Adopted' : 'EP Plenary Resolution Rejected',
          detail: voteHeadline,
          status: 'completed',
        },
      ]
    : [
        {
          institution: 'commission',
          stage: 'INITIATIVE',
          label: 'Legislative Initiative / Commission Draft',
          detail: `Registered under reference ${ref}.`,
          status: 'completed',
        },
        {
          institution: 'parliament',
          stage: 'COMMITTEE',
          label: `Committee Scrutiny (${committees[0]?.abbreviation || 'EP Committee'})`,
          detail: `Reviewed and amended by ${leadCommittee}.`,
          status: 'completed',
        },
        ...(isFinalAgreement
          ? [
              {
                institution: 'joint' as const,
                stage: 'TRILOGUE',
                label: 'Parliament–Council Provisional Agreement (Trilogue)',
                detail: 'Negotiators reached inter-institutional compromise text prior to final Plenary vote.',
                status: 'completed' as const,
              },
            ]
          : []),
        {
          date: voteDate,
          institution: 'parliament',
          stage: 'PLENARY_VOTE',
          label: passed ? 'EP Plenary Main Vote (Adopted)' : 'EP Plenary Main Vote (Rejected / Returned)',
          detail: voteHeadline,
          status: isCompleted || !passed ? 'completed' : 'current',
          isLoopBack: !passed,
        },
        ...(passed && isCompleted
          ? [
              {
                date: voteDate,
                institution: 'joint' as const,
                stage: 'ADOPTED',
                label: 'Concluded in EU Legislative Cycle',
                detail: 'Approved text concluded Parliament stage and moved to final enactment.',
                status: 'completed' as const,
              },
            ]
          : passed
          ? [
              {
                institution: 'council' as const,
                stage: 'COUNCIL',
                label: 'Next: Council of the EU & Inter-Institutional Finalisation',
                detail: 'Awaiting member-state sign-off or trilogue conclusion.',
                status: 'upcoming' as const,
              },
            ]
          : [
              {
                institution: 'parliament' as const,
                stage: 'RETURNED',
                label: 'Blocked / Returned to Committee for Redrafting',
                detail: `Proposal did not clear Plenary majority and was stalled or returned to ${leadCommittee}.`,
                status: 'current' as const,
                isLoopBack: true,
              },
            ]),
      ];

  const introTs = isNaN(voteTs.getTime())
    ? new Date()
    : new Date(voteTs.getTime() - (isResolution ? 5 : isFinalAgreement ? 240 : 120) * 86_400_000);

  return {
    id: `htv-${v.id || `${page}-${idx}`}`,
    reference: String(ref),
    procedureType,
    shortTitle: title.length > 76 ? `${title.slice(0, 73)}...` : title,
    title,
    policyArea: geo.policyArea,
    summary: `Official European Parliament Plenary main vote (${voteDate}). ${voteHeadline}`,
    citizenImpact: passed
      ? hasRollCall
        ? `Approved in Strasbourg (${totalFor} For vs ${totalAgainst} Against). Shapes EU-wide ${geo.policyArea} rules.`
        : `Approved by European Parliament majority on ${voteDate}, advancing EU rules in ${geo.policyArea}.`
      : hasRollCall
      ? `Rejected in Plenary (${totalAgainst} Against vs ${totalFor} For), blocking or sending the proposal back to committee.`
      : `Rejected by European Parliament on ${voteDate}, blocking or returning the proposal for revision.`,
    proposedBy: isResolution ? 'European Parliament Political Groups' : 'European Commission / EP Committee Initiative',
    leadCommittee,
    voteHeadline,
    progressPercent: isCompleted ? 100 : passed ? 67 : 50,
    introducedDate: introTs.toISOString(),
    lastUpdated: isNaN(voteTs.getTime()) ? new Date().toISOString() : voteTs.toISOString(),
    affectedCountries: countries.length > 0 ? countries : [],
    currentStage: isCompleted ? 'adopted' : passed ? 'council_position' : 'ep_plenary_1st',
    officialUrl: `https://howtheyvote.eu/votes/${v.id}`,
    events,
    stages: [
      { key: 'commission_proposal', label: 'Proposal / Initiative', institution: 'commission', status: 'completed', note: 'Submitted for EU legislative consideration.' },
      { key: 'ep_committee', label: 'EP Committee Report', institution: 'parliament', status: 'completed', note: `Reviewed in ${leadCommittee}.` },
      { key: 'ep_plenary_1st', label: 'EP Plenary Vote', institution: 'parliament', date: voteDate, status: isCompleted || passed ? 'completed' : 'current', note: voteHeadline },
      { key: 'council_position', label: 'Council Position', institution: 'council', status: isCompleted ? 'completed' : passed ? 'current' : 'upcoming', note: 'Member states negotiate national positions in the Council of the EU.' },
      { key: 'trilogue_2nd', label: 'Trilogue', institution: 'joint', status: isCompleted ? 'completed' : 'upcoming', note: 'Inter-institutional compromise between Parliament, Council & Commission.' },
      { key: 'adopted', label: 'Final EU Law', institution: 'joint', date: isCompleted ? voteDate : undefined, status: isCompleted ? 'completed' : 'upcoming', note: isCompleted ? 'Adopted & concluded in the EU legislative cycle.' : 'Awaiting final institutional sign-off.' },
    ],
    voteResult: hasRollCall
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
}

async function fetchVotePage(page: number): Promise<LegislativeProcedure[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const url = `${HOWTHEYVOTE_BASE}?page_size=12&page=${page}&is_main=true&sort_by=timestamp&sort_order=desc`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EUforEveryone-MIS233/4.0',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json: any = await res.json();
    if (typeof json?.total === 'number' && json.total > 500) {
      latestLawsTotalCount = json.total;
    }
    const results: any[] = Array.isArray(json?.results) ? json.results : [];
    const detailStats = await Promise.all(
      results.slice(0, 3).map((v: any) =>
        v?.id ? fetchVoteDetailRaw(String(v.id)).then((d) => d?.stats || null) : Promise.resolve(null)
      )
    );
    return results.map((v: any, idx: number) => mapHowTheyVoteItem(v, idx < 3 ? detailStats[idx] : null, idx, page));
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
      source: `HowTheyVote.eu Roll-Call Votes (${latestLawsTotalCount.toLocaleString()} live laws)`,
      institution: 'votes',
      url: HOWTHEYVOTE_BASE,
      status: procedures.length > 0 ? 'live' : 'fallback',
      itemCount: procedures.length,
      lastChecked: checkedAt,
    },
  };
}

/**
 * Federated Full Historical Laws Archive across ALL 2,577+ main European Parliament votes (2019–2026)!
 * Supports native keyword search (q=), 30-by-30 pagination, true Oldest-First page inversion, and Term offset.
 */
export async function searchHowTheyVoteArchive(opts: {
  query?: string;
  page?: number;
  pageSize?: number;
  sort?: 'desc' | 'asc';
  term?: string;
}): Promise<{ totalMatching: number; totalPages: number; hasMore: boolean; items: LegislativeProcedure[] }> {
  const page = Math.max(1, opts.page || 1);
  const pageSize = Math.min(40, Math.max(10, opts.pageSize || 30));
  const sort: 'desc' | 'asc' = opts.sort === 'asc' ? 'asc' : 'desc';
  const q = (opts.query || '').trim();

  const fetchRaw = async (pNum: number, pSize: number) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const qs = new URLSearchParams({
      page_size: String(pSize),
      page: String(Math.max(1, pNum)),
      is_main: 'true',
    });
    if (q) qs.set('q', q);
    const res = await fetch(`${HOWTHEYVOTE_BASE}?${qs.toString()}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EUforEveryone-MIS233/4.0',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return { total: 0, results: [] as any[] };
    const json: any = await res.json();
    const total = Number(json?.total ?? 0);
    if (!q && total > 500) latestLawsTotalCount = total;
    return {
      total,
      results: Array.isArray(json?.results) ? json.results : [],
    };
  };

  try {
    // 9th Term (2019-2024) starts roughly ~35% into the descending HTV archive when unfiltered
    const termPageOffset = !q && opts.term === 'term9' ? Math.round((latestLawsTotalCount * 0.28) / pageSize) : 0;

    let total = 0;
    let rawResults: any[] = [];
    if (sort === 'desc') {
      const r = await fetchRaw(page + termPageOffset, pageSize);
      total = r.total;
      rawResults = r.results;
    } else {
      const probe = await fetchRaw(1, 1);
      total = probe.total;
      if (total > 0) {
        const maxPages = Math.max(1, Math.ceil(total / pageSize));
        const inverted = Math.max(1, maxPages - page + 1);
        const r = await fetchRaw(inverted, pageSize);
        rawResults = r.results.reverse();
      }
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const items = rawResults.map((v: any, idx: number) => mapHowTheyVoteItem(v, null, idx, page));

    items.sort((a, b) =>
      sort === 'asc'
        ? new Date(a.introducedDate || a.lastUpdated).getTime() - new Date(b.introducedDate || b.lastUpdated).getTime()
        : new Date(b.lastUpdated || b.introducedDate).getTime() - new Date(a.lastUpdated || a.introducedDate).getTime()
    );

    return {
      totalMatching: total,
      totalPages,
      hasMore: page < totalPages,
      items,
    };
  } catch {
    return { totalMatching: 0, totalPages: 1, hasMore: false, items: [] };
  }
}

/**
 * Fetches exact party-by-party roll-call vote breakdown on demand for ANY of the 2,577+ laws!
 */
export async function fetchHowTheyVoteLawDetail(idOrNumeric: string): Promise<LegislativeProcedure | null> {
  const numericId = String(idOrNumeric || '').replace(/^htv-/i, '').trim();
  if (!/^\d+$/.test(numericId)) return null;
  if (detailVoteCache.has(numericId)) {
    return detailVoteCache.get(numericId)!;
  }
  const raw = await fetchVoteDetailRaw(numericId);
  if (!raw || !raw.id) return null;
  const proc = mapHowTheyVoteItem(raw, raw.stats || null, 0, 1);
  detailVoteCache.set(numericId, proc);
  return proc;
}
