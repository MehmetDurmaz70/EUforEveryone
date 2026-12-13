import { EuNewsItem, LegislativeProcedure, MepMember } from '../types';
import { POLITICAL_GROUPS } from './institutions';

export const FALLBACK_PROCEDURES: LegislativeProcedure[] = [
  {
    id: 'proc-ai-act',
    reference: '2021/0106(COD)',
    shortTitle: 'EU Artificial Intelligence Act',
    title: 'Regulation laying down harmonised rules on artificial intelligence (Artificial Intelligence Act)',
    policyArea: 'Digital & AI',
    summary:
      'World\'s first comprehensive risk-based legal framework for AI systems. Prohibits unacceptable-risk AI practices, imposes strict transparency and safety obligations on high-risk and general-purpose AI models, and establishes the European AI Office.',
    affectedCountries: ['DEU', 'FRA', 'NLD', 'IRL', 'USA', 'CHN'],
    currentStage: 'adopted',
    officialUrl: 'https://oeil.secure.europarl.europa.eu/oeil/popups/ficheprocedure.do?reference=2021/0106(COD)',
    stages: [
      { key: 'commission_proposal', label: 'Commission Proposal', institution: 'commission', date: '2021-04-21', status: 'completed', note: 'European Commission published COM(2021)0206 proposing risk tiers for AI.' },
      { key: 'ep_committee', label: 'EP Joint Committees (IMCO/LIBE)', institution: 'parliament', date: '2023-05-11', status: 'completed', note: 'IMCO and LIBE added foundation model rules and biometric surveillance bans.' },
      { key: 'ep_plenary_1st', label: 'EP Plenary 1st Reading', institution: 'parliament', date: '2024-03-13', status: 'completed', note: 'Adopted by overwhelming majority: 523 For, 46 Against, 49 Abstentions.' },
      { key: 'council_position', label: 'Council Final Approval', institution: 'council', date: '2024-05-21', status: 'completed', note: 'Unanimously endorsed by all 27 member states in the Council of the EU.' },
      { key: 'trilogue_2nd', label: 'Trilogue Agreement', institution: 'joint', date: '2023-12-08', status: 'completed', note: 'Historic 36-hour inter-institutional trilogue deal between Parliament, Council & Commission.' },
      { key: 'adopted', label: 'Official Journal (Law)', institution: 'joint', date: '2024-07-12', status: 'completed', note: 'Published as Regulation (EU) 2024/1689; phased implementation through 2026.' },
    ],
    voteResult: {
      date: '2024-03-13',
      totalFor: 523,
      totalAgainst: 46,
      totalAbstain: 49,
      passed: true,
      source: 'European Parliament Plenary / HowTheyVote.eu',
      byGroup: [
        { group: 'EPP', color: '#3399FF', forVotes: 158, againstVotes: 4, abstentions: 8 },
        { group: 'S&D', color: '#E63946', forVotes: 131, againstVotes: 1, abstentions: 2 },
        { group: 'Renew', color: '#F4C430', forVotes: 91, againstVotes: 2, abstentions: 5 },
        { group: 'Greens/EFA', color: '#2ECC71', forVotes: 66, againstVotes: 1, abstentions: 3 },
        { group: 'ECR', color: '#2B6CB0', forVotes: 39, againstVotes: 11, abstentions: 14 },
        { group: 'PfE', color: '#1D3557', forVotes: 12, againstVotes: 21, abstentions: 9 },
        { group: 'The Left', color: '#9B2226', forVotes: 26, againstVotes: 6, abstentions: 8 },
      ],
    },
  },
  {
    id: 'proc-cbam',
    reference: '2021/0214(COD)',
    shortTitle: 'Carbon Border Adjustment Mechanism (CBAM)',
    title: 'Establishing a Carbon Border Adjustment Mechanism for carbon-intensive imports',
    policyArea: 'Climate & Energy',
    summary:
      'Imposes a carbon price on imports of steel, cement, aluminium, fertilisers, electricity, and hydrogen into the EU single market to prevent carbon leakage and align trade partners including Türkiye, China, and India with EU ETS.',
    affectedCountries: ['TUR', 'CHN', 'IND', 'DEU', 'NLD', 'POL', 'USA'],
    currentStage: 'adopted',
    officialUrl: 'https://oeil.secure.europarl.europa.eu/oeil/popups/ficheprocedure.do?reference=2021/0214(COD)',
    stages: [
      { key: 'commission_proposal', label: 'Commission Proposal', institution: 'commission', date: '2021-07-14', status: 'completed', note: 'Proposed under Fit for 55 package to equalize carbon cost on imports.' },
      { key: 'ep_committee', label: 'ENVI Committee Report', institution: 'parliament', date: '2022-05-17', status: 'completed', note: 'Parliament ENVI committee expanded scope to hydrogen and indirect emissions.' },
      { key: 'ep_plenary_1st', label: 'EP Plenary Vote', institution: 'parliament', date: '2023-04-18', status: 'completed', note: 'Approved in Plenary with 487 For, 81 Against, 75 Abstentions.' },
      { key: 'council_position', label: 'Council Adoption', institution: 'council', date: '2023-04-25', status: 'completed', note: 'Adopted by Council via Qualified Majority Voting (QMV).' },
      { key: 'trilogue_2nd', label: 'Trilogue Deal', institution: 'joint', date: '2022-12-13', status: 'completed', note: 'Agreed transitional reporting (2023–2025) and full financial phase from 2026.' },
      { key: 'adopted', label: 'Definitive Phase Active', institution: 'joint', date: '2026-01-01', status: 'completed', note: 'Full CBAM certificate pricing entered into force across EU borders.' },
    ],
    voteResult: {
      date: '2023-04-18',
      totalFor: 487,
      totalAgainst: 81,
      totalAbstain: 75,
      passed: true,
      source: 'European Parliament Plenary / HowTheyVote.eu',
      byGroup: [
        { group: 'EPP', color: '#3399FF', forVotes: 149, againstVotes: 12, abstentions: 14 },
        { group: 'S&D', color: '#E63946', forVotes: 132, againstVotes: 2, abstentions: 4 },
        { group: 'Renew', color: '#F4C430', forVotes: 94, againstVotes: 3, abstentions: 3 },
        { group: 'Greens/EFA', color: '#2ECC71', forVotes: 68, againstVotes: 0, abstentions: 2 },
        { group: 'ECR', color: '#2B6CB0', forVotes: 18, againstVotes: 28, abstentions: 19 },
        { group: 'PfE', color: '#1D3557', forVotes: 4, againstVotes: 31, abstentions: 22 },
        { group: 'The Left', color: '#9B2226', forVotes: 22, againstVotes: 5, abstentions: 11 },
      ],
    },
  },
  {
    id: 'proc-edip',
    reference: '2024/0061(COD)',
    shortTitle: 'European Defence Industry Programme (EDIP)',
    title: 'Establishing the European Defence Industry Programme and measures for defence supply readiness',
    policyArea: 'Foreign Policy & Security',
    summary:
      'Channeling €1.5 billion in initial EU funding to boost joint European defence procurement, industrial capacity, and integration of Ukrainian defence supply chains.',
    affectedCountries: ['UKR', 'FRA', 'DEU', 'POL', 'ITA', 'SWE', 'EST'],
    currentStage: 'trilogue_2nd',
    officialUrl: 'https://oeil.secure.europarl.europa.eu/oeil/popups/ficheprocedure.do?reference=2024/0061(COD)',
    stages: [
      { key: 'commission_proposal', label: 'Commission Proposal', institution: 'commission', date: '2024-03-05', status: 'completed', note: 'Proposed alongside the first European Defence Industrial Strategy (EDIS).' },
      { key: 'ep_committee', label: 'SEDE / ITRE Joint Committees', institution: 'parliament', date: '2025-04-24', status: 'completed', note: 'Amended EU-origin component threshold and Ukraine Support Instrument.' },
      { key: 'ep_plenary_1st', label: 'EP Plenary Mandate', institution: 'parliament', date: '2025-06-11', status: 'completed', note: 'Negotiating mandate backed by centrist and conservative pro-defence coalition.' },
      { key: 'council_position', label: 'Council General Approach', institution: 'council', date: '2025-06-19', status: 'completed', note: 'Member states agreed on joint procurement rules and third-country eligibility.' },
      { key: 'trilogue_2nd', label: 'Inter-Institutional Trilogue', institution: 'joint', date: '2025-11-18', status: 'current', note: 'Active trilogue reconciling EU-content thresholds (65% vs 70%) with third-country partners.' },
      { key: 'adopted', label: 'Final Adoption & Entry', institution: 'joint', status: 'upcoming', note: 'Expected formal sign-off following trilogue conclusion.' },
    ],
    voteResult: {
      date: '2025-06-11',
      totalFor: 438,
      totalAgainst: 159,
      totalAbstain: 54,
      passed: true,
      source: 'European Parliament Plenary / HowTheyVote.eu',
      byGroup: [
        { group: 'EPP', color: '#3399FF', forVotes: 174, againstVotes: 3, abstentions: 6 },
        { group: 'S&D', color: '#E63946', forVotes: 109, againstVotes: 12, abstentions: 11 },
        { group: 'Renew', color: '#F4C430', forVotes: 71, againstVotes: 2, abstentions: 3 },
        { group: 'ECR', color: '#2B6CB0', forVotes: 58, againstVotes: 8, abstentions: 9 },
        { group: 'Greens/EFA', color: '#2ECC71', forVotes: 21, againstVotes: 18, abstentions: 12 },
        { group: 'PfE', color: '#1D3557', forVotes: 4, againstVotes: 69, abstentions: 8 },
        { group: 'The Left', color: '#9B2226', forVotes: 1, againstVotes: 41, abstentions: 3 },
        { group: 'ESN', color: '#6C757D', forVotes: 0, againstVotes: 23, abstentions: 2 },
      ],
    },
  },
  {
    id: 'proc-digital-euro',
    reference: '2023/0212(COD)',
    shortTitle: 'Digital Euro Legal Framework',
    title: 'Establishment of the digital euro as a public central bank digital currency',
    policyArea: 'Monetary Policy',
    summary:
      'Establishes the legal basis for a retail Digital Euro issued by the ECB alongside physical euro banknotes, guaranteeing offline privacy, legal tender status, and holding limits to protect commercial bank deposits.',
    affectedCountries: ['DEU', 'FRA', 'NLD', 'ITA', 'ESP', 'AUT', 'BEL'],
    currentStage: 'council_position',
    officialUrl: 'https://oeil.secure.europarl.europa.eu/oeil/popups/ficheprocedure.do?reference=2023/0212(COD)',
    stages: [
      { key: 'commission_proposal', label: 'Commission Proposal', institution: 'commission', date: '2023-06-28', status: 'completed', note: 'Single Currency Package submitted by European Commission; ECB formal opinion issued.' },
      { key: 'ep_committee', label: 'ECON Committee Deliberation', institution: 'parliament', date: '2025-03-19', status: 'completed', note: 'ECON scrutinized privacy safeguards, holding caps, and offline payment resilience.' },
      { key: 'ep_plenary_1st', label: 'EP Plenary Position', institution: 'parliament', date: '2025-09-16', status: 'completed', note: 'Plenary voted in favour of strong offline privacy and zero-fee basic access.' },
      { key: 'council_position', label: 'ECOFIN Council Negotiation', institution: 'council', date: '2026-03-12', status: 'current', note: 'Eurozone finance ministers finalizing holding limit calibration with ECB input.' },
      { key: 'trilogue_2nd', label: 'Trilogue Negotiations', institution: 'joint', status: 'upcoming', note: 'Pending Council General Approach to launch tripartite talks.' },
      { key: 'adopted', label: 'ECB Issuance Decision', institution: 'ecb', status: 'upcoming', note: 'ECB Governing Council makes final issuance decision only after EU law adoption.' },
    ],
    voteResult: {
      date: '2025-09-16',
      totalFor: 392,
      totalAgainst: 218,
      totalAbstain: 61,
      passed: true,
      source: 'European Parliament Plenary / HowTheyVote.eu',
      byGroup: [
        { group: 'EPP', color: '#3399FF', forVotes: 132, againstVotes: 29, abstentions: 21 },
        { group: 'S&D', color: '#E63946', forVotes: 124, againstVotes: 4, abstentions: 6 },
        { group: 'Renew', color: '#F4C430', forVotes: 66, againstVotes: 5, abstentions: 5 },
        { group: 'Greens/EFA', color: '#2ECC71', forVotes: 45, againstVotes: 3, abstentions: 4 },
        { group: 'The Left', color: '#9B2226', forVotes: 19, againstVotes: 14, abstentions: 10 },
        { group: 'ECR', color: '#2B6CB0', forVotes: 6, againstVotes: 59, abstentions: 10 },
        { group: 'PfE', color: '#1D3557', forVotes: 0, againstVotes: 80, abstentions: 3 },
        { group: 'ESN', color: '#6C757D', forVotes: 0, againstVotes: 24, abstentions: 2 },
      ],
    },
  },
  {
    id: 'proc-clean-industrial',
    reference: '2025/0045(COD)',
    shortTitle: 'Clean Industrial Competitiveness & Omnibus Act',
    title: 'Simplification of sustainability reporting and clean-tech industrial investment incentives',
    policyArea: 'Economy & Trade',
    summary:
      'Streamlines CSRD and CSDDD reporting burdens for European SMEs while accelerating grid permitting and clean-tech manufacturing subsidies across the EU Single Market.',
    affectedCountries: ['DEU', 'FRA', 'NLD', 'ITA', 'ESP', 'POL', 'SWE'],
    currentStage: 'ep_plenary_1st',
    officialUrl: 'https://oeil.secure.europarl.europa.eu/oeil/popups/ficheprocedure.do?reference=2025/0045(COD)',
    stages: [
      { key: 'commission_proposal', label: 'Commission Proposal', institution: 'commission', date: '2025-02-26', status: 'completed', note: 'Launched under the Competitiveness Compass & Clean Industrial Deal.' },
      { key: 'ep_committee', label: 'JURI / ECON / ITRE Committees', institution: 'parliament', date: '2025-10-14', status: 'completed', note: 'Intense debate between EPP/ECR deregulation push and S&D/Greens green safeguards.' },
      { key: 'ep_plenary_1st', label: 'EP Plenary 1st Reading', institution: 'parliament', date: '2026-04-08', status: 'current', note: 'Key roll-call amendments being voted in Strasbourg Plenary.' },
      { key: 'council_position', label: 'Council General Approach', institution: 'council', status: 'upcoming', note: 'Competitiveness Council preparing member-state compromise text.' },
      { key: 'trilogue_2nd', label: 'Inter-Institutional Trilogue', institution: 'joint', status: 'upcoming', note: 'Scheduled following Council position.' },
      { key: 'adopted', label: 'Adopted Legislation', institution: 'joint', status: 'upcoming', note: 'Target entry into force late 2026.' },
    ],
    voteResult: {
      date: '2026-04-08',
      totalFor: 374,
      totalAgainst: 268,
      totalAbstain: 37,
      passed: true,
      source: 'European Parliament Plenary / HowTheyVote.eu',
      byGroup: [
        { group: 'EPP', color: '#3399FF', forVotes: 181, againstVotes: 2, abstentions: 3 },
        { group: 'ECR', color: '#2B6CB0', forVotes: 72, againstVotes: 1, abstentions: 4 },
        { group: 'PfE', color: '#1D3557', forVotes: 64, againstVotes: 8, abstentions: 9 },
        { group: 'Renew', color: '#F4C430', forVotes: 48, againstVotes: 19, abstentions: 8 },
        { group: 'S&D', color: '#E63946', forVotes: 7, againstVotes: 121, abstentions: 7 },
        { group: 'Greens/EFA', color: '#2ECC71', forVotes: 0, againstVotes: 51, abstentions: 2 },
        { group: 'The Left', color: '#9B2226', forVotes: 0, againstVotes: 44, abstentions: 2 },
        { group: 'ESN', color: '#6C757D', forVotes: 2, againstVotes: 22, abstentions: 2 },
      ],
    },
  },
  {
    id: 'proc-enlargement-growth',
    reference: '2024/0198(COD)',
    shortTitle: 'Enlargement Reform & Neighborhood Growth Facility',
    title: 'Establishing the Reform and Growth Facility for EU Candidate & Neighborhood Partners',
    policyArea: 'Enlargement & Neighborhood',
    summary:
      'Links phased Single Market access, customs modernization, and €6B+ infrastructure grants to rule-of-law and economic governance milestones across candidate states and Türkiye–EU trade dialogue.',
    affectedCountries: ['TUR', 'UKR', 'MDA', 'SRB', 'ALB', 'MNE', 'GEO'],
    currentStage: 'ep_committee',
    officialUrl: 'https://oeil.secure.europarl.europa.eu/oeil/popups/ficheprocedure.do?reference=2024/0198(COD)',
    stages: [
      { key: 'commission_proposal', label: 'Commission Proposal', institution: 'commission', date: '2025-05-14', status: 'completed', note: 'Proposed by DG ENEST to accelerate gradual integration into EU Single Market.' },
      { key: 'ep_committee', label: 'AFET / BUDG Joint Committees', institution: 'parliament', date: '2026-02-20', status: 'current', note: 'AFET rapporteurs reviewing democratic conditionality and customs union benchmarks.' },
      { key: 'ep_plenary_1st', label: 'EP Plenary 1st Reading', institution: 'parliament', status: 'upcoming', note: 'Plenary vote scheduled after AFET committee adoption.' },
      { key: 'council_position', label: 'General Affairs Council', institution: 'council', status: 'upcoming', note: 'Requires consensus on enlargement conditionality framework.' },
      { key: 'trilogue_2nd', label: 'Trilogue', institution: 'joint', status: 'upcoming', note: 'Pending institutional mandates.' },
      { key: 'adopted', label: 'Final Regulation', institution: 'joint', status: 'upcoming', note: 'Targeted for next EU Multiannual Financial Framework cycle.' },
    ],
  },
];

const nowIso = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();

export const FALLBACK_NEWS: EuNewsItem[] = [
  {
    id: 'fb-ec-1',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'Commission launches EU–Türkiye High-Level Trade & Customs Union Modernization Dialogue',
    description:
      'The European Commission proposed structured technical talks with Türkiye to align green transition standards under CBAM, ease digital customs bottlenecks, and strengthen regional supply chain resilience across Southeast Europe.',
    url: 'https://ec.europa.eu/commission/presscorner/home/en',
    publishedAt: nowIso(1),
    countries: ['TUR', 'GRC', 'BGR', 'DEU'],
    countryNames: ['Türkiye', 'Greece', 'Bulgaria', 'Germany'],
    policyArea: 'Enlargement & Neighborhood',
    procedureRef: '2021/0214(COD)',
    isLiveFetched: false,
  },
  {
    id: 'fb-ep-1',
    institution: 'parliament',
    institutionName: 'European Parliament',
    title: 'MEPs back €1.5B European Defence Industry Programme with closer Ukraine industrial links',
    description:
      'In Strasbourg plenary, the European Parliament adopted its negotiating position on EDIP (2024/0061(COD)), calling for joint procurement across Poland, France, Germany, and Estonia while integrating Ukrainian defence manufacturers.',
    url: 'https://www.europarl.europa.eu/news/en/press-room',
    publishedAt: nowIso(2),
    countries: ['UKR', 'POL', 'FRA', 'DEU', 'EST'],
    countryNames: ['Ukraine', 'Poland', 'France', 'Germany', 'Estonia'],
    policyArea: 'Foreign Policy & Security',
    procedureRef: '2024/0061(COD)',
    isLiveFetched: false,
  },
  {
    id: 'fb-co-1',
    institution: 'council',
    institutionName: 'Council of the EU',
    title: 'Council adopts unified negotiating mandate on Ukraine macro-financial support and sanctions enforcement',
    description:
      'EU foreign and finance ministers meeting in Brussels agreed to tighten circumvention controls on Russian dual-use exports and unlock a new disbursement tranche supporting Ukraine energy grid repairs.',
    url: 'https://www.consilium.europa.eu/en/press/press-releases/',
    publishedAt: nowIso(3),
    countries: ['UKR', 'RUS', 'BEL', 'POL'],
    countryNames: ['Ukraine', 'Russia', 'Belgium', 'Poland'],
    policyArea: 'Foreign Policy & Security',
    isLiveFetched: false,
  },
  {
    id: 'fb-ecb-1',
    institution: 'ecb',
    institutionName: 'European Central Bank',
    title: 'ECB Governing Council holds key interest rates steady as Euro area inflation nears 2% target',
    description:
      'From Frankfurt, the European Central Bank highlighted resilient services growth in Spain and the Netherlands alongside subdued manufacturing demand in Germany and Italy, while reaffirming data-dependent monetary policy.',
    url: 'https://www.ecb.europa.eu/press/pr/html/index.en.html',
    publishedAt: nowIso(4),
    countries: ['DEU', 'FRA', 'NLD', 'ESP', 'ITA'],
    countryNames: ['Germany', 'France', 'Netherlands', 'Spain', 'Italy'],
    policyArea: 'Monetary Policy',
    procedureRef: '2023/0212(COD)',
    isLiveFetched: false,
  },
  {
    id: 'fb-ec-2',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'Commission opens AI Act compliance sandbox and investigates transatlantic cloud competition',
    description:
      'Brussels unveiled regulatory sandboxes across the Netherlands, Ireland, and France to help startups comply with the EU AI Act (2021/0106(COD)), while reviewing cloud interoperability commitments by major United States providers.',
    url: 'https://ec.europa.eu/commission/presscorner/home/en',
    publishedAt: nowIso(5),
    countries: ['NLD', 'IRL', 'FRA', 'USA'],
    countryNames: ['Netherlands', 'Ireland', 'France', 'United States'],
    policyArea: 'Digital & AI',
    procedureRef: '2021/0106(COD)',
    isLiveFetched: false,
  },
  {
    id: 'fb-ep-2',
    institution: 'parliament',
    institutionName: 'European Parliament',
    title: 'Parliament AFET Committee assesses EU enlargement milestones for Moldova, Albania, and Türkiye',
    description:
      'Members of the Foreign Affairs Committee debated democratic benchmarks, judicial independence, and customs integration with candidate partners in Eastern Europe and the Mediterranean.',
    url: 'https://www.europarl.europa.eu/news/en/press-room',
    publishedAt: nowIso(6),
    countries: ['MDA', 'ALB', 'TUR', 'SRB'],
    countryNames: ['Moldova', 'Albania', 'Türkiye', 'Serbia'],
    policyArea: 'Enlargement & Neighborhood',
    procedureRef: '2024/0198(COD)',
    isLiveFetched: false,
  },
  {
    id: 'fb-co-2',
    institution: 'council',
    institutionName: 'Council of the EU',
    title: 'EU Competitiveness Council debates Clean Industrial Deal and China electric vehicle tariffs',
    description:
      'Ministers from Germany, France, Italy, and Sweden reviewed industrial decarbonization funding, critical raw material supply diversification away from China, and balanced trade talks with the United States and Brazil.',
    url: 'https://www.consilium.europa.eu/en/press/press-releases/',
    publishedAt: nowIso(8),
    countries: ['CHN', 'USA', 'BRA', 'DEU', 'FRA', 'SWE'],
    countryNames: ['China', 'United States', 'Brazil', 'Germany', 'France', 'Sweden'],
    policyArea: 'Economy & Trade',
    procedureRef: '2025/0045(COD)',
    isLiveFetched: false,
  },
  {
    id: 'fb-ecb-2',
    institution: 'ecb',
    institutionName: 'European Central Bank',
    title: 'ECB publishes Digital Euro offline privacy technical report ahead of ECOFIN discussions',
    description:
      'The European Central Bank presented cryptographic offline payment architecture designed with national central banks in France, Germany, and the Netherlands to safeguard privacy and financial stability.',
    url: 'https://www.ecb.europa.eu/press/pr/html/index.en.html',
    publishedAt: nowIso(10),
    countries: ['DEU', 'FRA', 'NLD', 'BEL'],
    countryNames: ['Germany', 'France', 'Netherlands', 'Belgium'],
    policyArea: 'Monetary Policy',
    procedureRef: '2023/0212(COD)',
    isLiveFetched: false,
  },
  {
    id: 'fb-ec-3',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'Commission approves €3.2B North Sea offshore wind and green hydrogen grid interconnection',
    description:
      'Joint clean energy infrastructure linking the Netherlands, Denmark, Germany, and Norway receives EU state-aid clearance to lower industrial electricity prices and accelerate net-zero targets.',
    url: 'https://ec.europa.eu/commission/presscorner/home/en',
    publishedAt: nowIso(12),
    countries: ['NLD', 'DNK', 'DEU', 'NOR'],
    countryNames: ['Netherlands', 'Denmark', 'Germany', 'Norway'],
    policyArea: 'Climate & Energy',
    isLiveFetched: false,
  },
  {
    id: 'fb-co-3',
    institution: 'council',
    institutionName: 'Council of the EU',
    title: 'European Council calls for humanitarian corridor expansion in Gaza and renewed Mediterranean dialogue',
    description:
      'EU leaders coordinated diplomatic outreach with Egypt, Israel, Palestine, and regional partners to strengthen maritime aid delivery and de-escalation efforts.',
    url: 'https://www.consilium.europa.eu/en/press/press-releases/',
    publishedAt: nowIso(14),
    countries: ['ISR', 'PSE', 'EGY', 'CYP'],
    countryNames: ['Israel', 'Palestine', 'Egypt', 'Cyprus'],
    policyArea: 'Foreign Policy & Security',
    isLiveFetched: false,
  },
  {
    id: 'fb-ep-3',
    institution: 'parliament',
    institutionName: 'European Parliament',
    title: 'Parliament Trade Committee scrutinizes EU–Mercosur sustainability chapter and Brazil deforestation safeguards',
    description:
      'MEPs from France, Spain, Poland, and the Netherlands questioned Commission trade negotiators on agricultural reciprocity and enforceable climate standards with Brazil and Argentina.',
    url: 'https://www.europarl.europa.eu/news/en/press-room',
    publishedAt: nowIso(16),
    countries: ['BRA', 'ARG', 'FRA', 'ESP', 'POL', 'NLD'],
    countryNames: ['Brazil', 'Argentina', 'France', 'Spain', 'Poland', 'Netherlands'],
    policyArea: 'Economy & Trade',
    isLiveFetched: false,
  },
  {
    id: 'fb-ec-4',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'Rule of Law Report: Commission reviews judicial reforms in Hungary, Poland, and Romania',
    description:
      'Annual European Rule of Law Mechanism highlights progress on judicial independence benchmarks in Poland while maintaining conditionality monitoring on public procurement and media pluralism.',
    url: 'https://ec.europa.eu/commission/presscorner/home/en',
    publishedAt: nowIso(18),
    countries: ['HUN', 'POL', 'ROU'],
    countryNames: ['Hungary', 'Poland', 'Romania'],
    policyArea: 'Rule of Law & Democracy',
    isLiveFetched: false,
  },
];

// Realistic 10th European Parliament (720 seats) fallback generator when EP Open Data v2 is offline
const EU_MEMBER_WEIGHTS: Array<{ iso3: string; name: string; weight: number }> = [
  { iso3: 'DEU', name: 'Germany', weight: 96 },
  { iso3: 'FRA', name: 'France', weight: 81 },
  { iso3: 'ITA', name: 'Italy', weight: 76 },
  { iso3: 'ESP', name: 'Spain', weight: 61 },
  { iso3: 'POL', name: 'Poland', weight: 53 },
  { iso3: 'ROU', name: 'Romania', weight: 33 },
  { iso3: 'NLD', name: 'Netherlands', weight: 31 },
  { iso3: 'BEL', name: 'Belgium', weight: 22 },
  { iso3: 'CZE', name: 'Czechia', weight: 21 },
  { iso3: 'GRC', name: 'Greece', weight: 21 },
  { iso3: 'HUN', name: 'Hungary', weight: 21 },
  { iso3: 'PRT', name: 'Portugal', weight: 21 },
  { iso3: 'SWE', name: 'Sweden', weight: 21 },
  { iso3: 'AUT', name: 'Austria', weight: 20 },
  { iso3: 'BGR', name: 'Bulgaria', weight: 17 },
  { iso3: 'DNK', name: 'Denmark', weight: 15 },
  { iso3: 'FIN', name: 'Finland', weight: 15 },
  { iso3: 'SVK', name: 'Slovakia', weight: 15 },
  { iso3: 'IRL', name: 'Ireland', weight: 14 },
  { iso3: 'HRV', name: 'Croatia', weight: 12 },
  { iso3: 'LTU', name: 'Lithuania', weight: 11 },
  { iso3: 'LVA', name: 'Latvia', weight: 9 },
  { iso3: 'SVN', name: 'Slovenia', weight: 9 },
  { iso3: 'EST', name: 'Estonia', weight: 7 },
  { iso3: 'CYP', name: 'Cyprus', weight: 6 },
  { iso3: 'LUX', name: 'Luxembourg', weight: 6 },
  { iso3: 'MLT', name: 'Malta', weight: 6 },
];

const COMMITTEES = ['AFET', 'ECON', 'ENVI', 'LIBE', 'ITRE', 'INTA', 'IMCO', 'BUDG', 'JURI', 'SEDE'];

const NOTABLE_MEPS: MepMember[] = [
  { id: 'mep-1', fullName: 'Roberta Metsola', countryCode: 'MLT', countryName: 'Malta', politicalGroup: 'EPP', committee: 'Presidency', role: 'President of the European Parliament' },
  { id: 'mep-2', fullName: 'Manfred Weber', countryCode: 'DEU', countryName: 'Germany', politicalGroup: 'EPP', committee: 'AFET', role: 'Group Chair (EPP)' },
  { id: 'mep-3', fullName: 'Iratxe García Pérez', countryCode: 'ESP', countryName: 'Spain', politicalGroup: 'S&D', committee: 'AFET', role: 'Group Chair (S&D)' },
  { id: 'mep-4', fullName: 'Jordan Bardella', countryCode: 'FRA', countryName: 'France', politicalGroup: 'PfE', committee: 'AFET', role: 'Group Chair (PfE)' },
  { id: 'mep-5', fullName: 'Nicola Procaccini', countryCode: 'ITA', countryName: 'Italy', politicalGroup: 'ECR', committee: 'ENVI', role: 'Group Co-Chair (ECR)' },
  { id: 'mep-6', fullName: 'Valérie Hayer', countryCode: 'FRA', countryName: 'France', politicalGroup: 'Renew', committee: 'BUDG', role: 'Group Chair (Renew)' },
  { id: 'mep-7', fullName: 'Terry Reintke', countryCode: 'DEU', countryName: 'Germany', politicalGroup: 'Greens/EFA', committee: 'LIBE', role: 'Group Co-Chair (Greens/EFA)' },
  { id: 'mep-8', fullName: 'Bas Eickhout', countryCode: 'NLD', countryName: 'Netherlands', politicalGroup: 'Greens/EFA', committee: 'ENVI', role: 'Group Co-Chair (Greens/EFA)' },
  { id: 'mep-9', fullName: 'Manon Aubry', countryCode: 'FRA', countryName: 'France', politicalGroup: 'The Left', committee: 'ECON', role: 'Group Co-Chair (The Left)' },
  { id: 'mep-10', fullName: 'David McAllister', countryCode: 'DEU', countryName: 'Germany', politicalGroup: 'EPP', committee: 'AFET', role: 'Chair — Foreign Affairs Committee' },
  { id: 'mep-11', fullName: 'Bernd Lange', countryCode: 'DEU', countryName: 'Germany', politicalGroup: 'S&D', committee: 'INTA', role: 'Chair — International Trade Committee' },
  { id: 'mep-12', fullName: 'Aurore Lalucq', countryCode: 'FRA', countryName: 'France', politicalGroup: 'S&D', committee: 'ECON', role: 'Chair — Economic & Monetary Affairs' },
  { id: 'mep-13', fullName: 'Antonio Decaro', countryCode: 'ITA', countryName: 'Italy', politicalGroup: 'S&D', committee: 'ENVI', role: 'Chair — Environment Committee' },
  { id: 'mep-14', fullName: 'Sophie Wilmès', countryCode: 'BEL', countryName: 'Belgium', politicalGroup: 'Renew', committee: 'AFET', role: 'Vice-President of Parliament' },
  { id: 'mep-15', fullName: 'Jeroen Lenaers', countryCode: 'NLD', countryName: 'Netherlands', politicalGroup: 'EPP', committee: 'LIBE', role: 'Member — Civil Liberties' },
  { id: 'mep-16', fullName: 'Nacho Sánchez Amor', countryCode: 'ESP', countryName: 'Spain', politicalGroup: 'S&D', committee: 'AFET', role: 'Standing Rapporteur on Türkiye' },
];

export function buildFallbackMeps(): MepMember[] {
  const meps: MepMember[] = [...NOTABLE_MEPS];
  const groupCounts = new Map<string, number>();
  for (const m of meps) {
    groupCounts.set(m.politicalGroup, (groupCounts.get(m.politicalGroup) ?? 0) + 1);
  }

  // Deterministic country pool matching real 720-seat national allocation
  const countryPool: Array<{ iso3: string; name: string }> = [];
  for (const c of EU_MEMBER_WEIGHTS) {
    for (let i = 0; i < c.weight; i++) {
      countryPool.push({ iso3: c.iso3, name: c.name });
    }
  }

  let poolIdx = meps.length;
  for (const group of POLITICAL_GROUPS) {
    const existing = groupCounts.get(group.shortName) ?? 0;
    const needed = Math.max(0, group.seats - existing);
    for (let i = 0; i < needed; i++) {
      const country = countryPool[poolIdx % countryPool.length];
      poolIdx++;
      meps.push({
        id: `mep-${group.shortName.toLowerCase().replace(/[^a-z]/g, '')}-${i + 1}`,
        fullName: `MEP ${country.iso3}-${String(poolIdx).padStart(3, '0')}`,
        countryCode: country.iso3,
        countryName: country.name,
        politicalGroup: group.shortName,
        committee: COMMITTEES[poolIdx % COMMITTEES.length],
        role: 'Member of the European Parliament',
      });
    }
  }

  return meps;
}
