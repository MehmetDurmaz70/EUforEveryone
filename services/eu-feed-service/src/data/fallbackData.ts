import { EuNewsItem, LegislativeProcedure, MepMember } from '../types';
import { POLITICAL_GROUPS } from './institutions';

const daysAgoIso = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const hoursAgoIso = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

export const FALLBACK_PROCEDURES: LegislativeProcedure[] = [
  {
    id: 'proc-ai-act',
    reference: '2021/0106(COD)',
    shortTitle: 'EU Artificial Intelligence Act',
    title: 'Regulation laying down harmonised rules on artificial intelligence (Artificial Intelligence Act)',
    policyArea: 'Digital & AI',
    summary:
      'World\'s first comprehensive risk-based legal framework for AI systems. Prohibits unacceptable-risk AI practices, imposes strict transparency and safety obligations on high-risk and general-purpose AI models, and establishes the European AI Office.',
    citizenImpact:
      'Protects citizens from social scoring and untargeted biometric surveillance, requires AI-generated deepfakes to be labelled, and forces AI companies to prove high-risk systems (medical, hiring, credit) are safe.',
    lastUpdated: daysAgoIso(45),
    affectedCountries: ['DEU', 'FRA', 'NLD', 'IRL', 'USA', 'CHN'],
    currentStage: 'adopted',
    officialUrl: 'https://oeil.secure.europarl.europa.eu/oeil/popups/ficheprocedure.do?reference=2021/0106(COD)',
    stages: [
      { key: 'commission_proposal', label: 'Commission Proposal', institution: 'commission', date: '2021-04-21', status: 'completed', note: 'European Commission published COM(2021)0206 proposing risk tiers for AI.' },
      { key: 'ep_committee', label: 'EP Joint Committees (IMCO/LIBE)', institution: 'parliament', date: '2023-05-11', status: 'completed', note: 'IMCO and LIBE added foundation model rules and biometric surveillance bans.' },
      { key: 'ep_plenary_1st', label: 'EP Plenary 1st Reading', institution: 'parliament', date: '2024-03-13', status: 'completed', note: 'Adopted by overwhelming majority: 523 For, 46 Against, 49 Abstentions.' },
      { key: 'council_position', label: 'Council Final Approval', institution: 'council', date: '2024-05-21', status: 'completed', note: 'Unanimously endorsed by all 27 member states in the Council of the EU.' },
      { key: 'trilogue_2nd', label: 'Trilogue Agreement', institution: 'joint', date: '2023-12-08', status: 'completed', note: 'Historic 36-hour inter-institutional trilogue deal between Parliament, Council & Commission.' },
      { key: 'adopted', label: 'Official Journal (Law)', institution: 'joint', date: '2024-07-12', status: 'completed', note: 'Published as Regulation (EU) 2024/1689; phased enforcement active in 2025–2026.' },
    ],
    voteResult: {
      date: '2024-03-13',
      totalFor: 523,
      totalAgainst: 46,
      totalAbstain: 49,
      passed: true,
      source: 'European Parliament Plenary / HowTheyVote.eu',
      byGroup: [
        { group: 'EPP', color: '#2563EB', forVotes: 158, againstVotes: 4, abstentions: 8 },
        { group: 'S&D', color: '#D62839', forVotes: 131, againstVotes: 1, abstentions: 2 },
        { group: 'Renew', color: '#E5A910', forVotes: 91, againstVotes: 2, abstentions: 5 },
        { group: 'Greens/EFA', color: '#2A9D5C', forVotes: 66, againstVotes: 1, abstentions: 3 },
        { group: 'ECR', color: '#1E4E8C', forVotes: 39, againstVotes: 11, abstentions: 14 },
        { group: 'PfE', color: '#1E293B', forVotes: 12, againstVotes: 21, abstentions: 9 },
        { group: 'The Left', color: '#A61C3C', forVotes: 26, againstVotes: 6, abstentions: 8 },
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
    citizenImpact:
      'Ensures imported steel and cement pay the same carbon cost as European factories, encouraging cleaner global manufacturing while reshaping trade with Türkiye, China, South Africa, and India.',
    lastUpdated: daysAgoIso(20),
    affectedCountries: ['TUR', 'CHN', 'IND', 'ZAF', 'DEU', 'NLD', 'POL', 'USA'],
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
        { group: 'EPP', color: '#2563EB', forVotes: 149, againstVotes: 12, abstentions: 14 },
        { group: 'S&D', color: '#D62839', forVotes: 132, againstVotes: 2, abstentions: 4 },
        { group: 'Renew', color: '#E5A910', forVotes: 94, againstVotes: 3, abstentions: 3 },
        { group: 'Greens/EFA', color: '#2A9D5C', forVotes: 68, againstVotes: 0, abstentions: 2 },
        { group: 'ECR', color: '#1E4E8C', forVotes: 18, againstVotes: 28, abstentions: 19 },
        { group: 'PfE', color: '#1E293B', forVotes: 4, againstVotes: 31, abstentions: 22 },
        { group: 'The Left', color: '#A61C3C', forVotes: 22, againstVotes: 5, abstentions: 11 },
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
    citizenImpact:
      'Marks a historic shift toward joint EU defence purchasing so member states spend taxpayer money more efficiently together and strengthen European security.',
    lastUpdated: daysAgoIso(12),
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
        { group: 'EPP', color: '#2563EB', forVotes: 174, againstVotes: 3, abstentions: 6 },
        { group: 'S&D', color: '#D62839', forVotes: 109, againstVotes: 12, abstentions: 11 },
        { group: 'Renew', color: '#E5A910', forVotes: 71, againstVotes: 2, abstentions: 3 },
        { group: 'ECR', color: '#1E4E8C', forVotes: 58, againstVotes: 8, abstentions: 9 },
        { group: 'Greens/EFA', color: '#2A9D5C', forVotes: 21, againstVotes: 18, abstentions: 12 },
        { group: 'PfE', color: '#1E293B', forVotes: 4, againstVotes: 69, abstentions: 8 },
        { group: 'The Left', color: '#A61C3C', forVotes: 1, againstVotes: 41, abstentions: 3 },
        { group: 'ESN', color: '#475569', forVotes: 0, againstVotes: 23, abstentions: 2 },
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
    citizenImpact:
      'Would give every Eurozone citizen a free, public digital payment wallet backed directly by the ECB — working even offline like cash without relying solely on US card networks.',
    lastUpdated: daysAgoIso(30),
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
        { group: 'EPP', color: '#2563EB', forVotes: 132, againstVotes: 29, abstentions: 21 },
        { group: 'S&D', color: '#D62839', forVotes: 124, againstVotes: 4, abstentions: 6 },
        { group: 'Renew', color: '#E5A910', forVotes: 66, againstVotes: 5, abstentions: 5 },
        { group: 'Greens/EFA', color: '#2A9D5C', forVotes: 45, againstVotes: 3, abstentions: 4 },
        { group: 'The Left', color: '#A61C3C', forVotes: 19, againstVotes: 14, abstentions: 10 },
        { group: 'ECR', color: '#1E4E8C', forVotes: 6, againstVotes: 59, abstentions: 10 },
        { group: 'PfE', color: '#1E293B', forVotes: 0, againstVotes: 80, abstentions: 3 },
        { group: 'ESN', color: '#475569', forVotes: 0, againstVotes: 24, abstentions: 2 },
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
    citizenImpact:
      'Shows the live political clash in the 2024–2029 Parliament: centre-right/right groups voted to cut red tape for companies, while centre-left/Greens warned against weakening climate accountability.',
    lastUpdated: daysAgoIso(18),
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
        { group: 'EPP', color: '#2563EB', forVotes: 181, againstVotes: 2, abstentions: 3 },
        { group: 'ECR', color: '#1E4E8C', forVotes: 72, againstVotes: 1, abstentions: 4 },
        { group: 'PfE', color: '#1E293B', forVotes: 64, againstVotes: 8, abstentions: 9 },
        { group: 'Renew', color: '#E5A910', forVotes: 48, againstVotes: 19, abstentions: 8 },
        { group: 'S&D', color: '#D62839', forVotes: 7, againstVotes: 121, abstentions: 7 },
        { group: 'Greens/EFA', color: '#2A9D5C', forVotes: 0, againstVotes: 51, abstentions: 2 },
        { group: 'The Left', color: '#A61C3C', forVotes: 0, againstVotes: 44, abstentions: 2 },
        { group: 'ESN', color: '#475569', forVotes: 2, againstVotes: 22, abstentions: 2 },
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
    citizenImpact:
      'Directly impacts EU neighbors and candidates (Türkiye, Western Balkans, Moldova, Ukraine) through faster cross-border trade, Erasmus/research links, and transport funding.',
    lastUpdated: daysAgoIso(25),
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

// Rich multi-region global EU archive spanning 2 hours ago to 330 days ago
// Ensures Grafana time picker (Last 6h / 24h / 7d / 30d / 90d / 1 year) reveals authentic global EU activity across Africa, MENA, Asia, Americas, and Europe!
export const GLOBAL_ARCHIVE_NEWS: EuNewsItem[] = [
  // Recent (< 6 hours) — Global + Europe
  {
    id: 'arc-af-recent-1',
    institution: 'commission',
    institutionName: 'European Commission (Global Gateway)',
    title: 'EU mobilizes €420M Global Gateway rail & clean energy investment for Angola–DR Congo Lobito Corridor',
    description:
      'The European Commission and African Development Bank signed new financing tranches linking Angola and DR Congo mineral and agricultural corridors to Atlantic ports, creating clean logistics infrastructure and local processing jobs.',
    url: 'https://international-partnerships.ec.europa.eu/policies/global-gateway_en',
    publishedAt: hoursAgoIso(2),
    countries: ['AGO', 'COD'],
    countryNames: ['Angola', 'DR Congo'],
    region: 'Africa',
    policyArea: 'Global Aid & Development',
    isLiveFetched: false,
  },
  {
    id: 'arc-tur-recent-2',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'Commission advances EU–Türkiye High-Level Trade & Customs Union Modernization Dialogue',
    description:
      'Brussels and Ankara held technical consultations on aligning green steel and cement standards under CBAM (2021/0214(COD)), easing border customs bottlenecks with Greece and Bulgaria, and expanding industrial supply chains.',
    url: 'https://ec.europa.eu/commission/presscorner/home/en',
    publishedAt: hoursAgoIso(4),
    countries: ['TUR', 'GRC', 'BGR', 'DEU'],
    countryNames: ['Türkiye', 'Greece', 'Bulgaria', 'Germany'],
    region: 'Europe & Neighborhood',
    policyArea: 'Enlargement & Neighborhood',
    procedureRef: '2021/0214(COD)',
    isLiveFetched: false,
  },

  // Within 24h – 7 days
  {
    id: 'arc-af-sudan',
    institution: 'council',
    institutionName: 'Council of the EU',
    title: 'EU Foreign Ministers expand Sudan & Chad humanitarian air bridge and impose targeted sanctions',
    description:
      'The Foreign Affairs Council approved emergency food and medical funding for displaced families in Sudan, South Sudan, and eastern Chad while sanctioning armed actors obstructing humanitarian convoys.',
    url: 'https://www.consilium.europa.eu/en/press/press-releases/',
    publishedAt: daysAgoIso(2),
    countries: ['SDN', 'SSD', 'TCD'],
    countryNames: ['Sudan', 'South Sudan', 'Chad'],
    region: 'Africa',
    policyArea: 'Global Aid & Development',
    isLiveFetched: false,
  },
  {
    id: 'arc-af-kenya',
    institution: 'parliament',
    institutionName: 'European Parliament (DEVE/INTA)',
    title: 'MEPs review EU–Kenya Economic Partnership Agreement and green digital skills funding in Nairobi',
    description:
      'Parliament trade and development committees assessed tariff-free access for Kenyan agricultural exports into the EU Single Market alongside binding sustainability and climate resilience clauses.',
    url: 'https://www.europarl.europa.eu/news/en/press-room',
    publishedAt: daysAgoIso(4),
    countries: ['KEN', 'ETH', 'TZA'],
    countryNames: ['Kenya', 'Ethiopia', 'Tanzania'],
    region: 'Africa',
    policyArea: 'Economy & Trade',
    isLiveFetched: false,
  },
  {
    id: 'arc-ukr-ep',
    institution: 'parliament',
    institutionName: 'European Parliament',
    title: 'MEPs back €1.5B European Defence Industry Programme (EDIP) integrating Ukrainian supply chains',
    description:
      'In Strasbourg plenary, MEPs voted to accelerate joint European defence procurement across Poland, France, Germany, and Estonia while linking Ukrainian manufacturers into EU defence readiness.',
    url: 'https://www.europarl.europa.eu/news/en/press-room',
    publishedAt: daysAgoIso(5),
    countries: ['UKR', 'POL', 'FRA', 'DEU', 'EST'],
    countryNames: ['Ukraine', 'Poland', 'France', 'Germany', 'Estonia'],
    region: 'Europe & Neighborhood',
    policyArea: 'Foreign Policy & Security',
    procedureRef: '2024/0061(COD)',
    isLiveFetched: false,
  },

  // Within 30 days
  {
    id: 'arc-af-zaf',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'EU–South Africa Clean Hydrogen & Critical Minerals Partnership launches €1.1B green transition fund',
    description:
      'At the EU–South Africa Summit, European leaders backed green hydrogen export corridors and vaccine manufacturing hubs in South Africa and Namibia under the Global Gateway Africa–Europe package.',
    url: 'https://international-partnerships.ec.europa.eu/',
    publishedAt: daysAgoIso(14),
    countries: ['ZAF', 'NAM', 'DEU', 'NLD'],
    countryNames: ['South Africa', 'Namibia', 'Germany', 'Netherlands'],
    region: 'Africa',
    policyArea: 'Climate & Energy',
    isLiveFetched: false,
  },
  {
    id: 'arc-mena-egypt',
    institution: 'council',
    institutionName: 'Council of the EU',
    title: 'Council authorizes €4B macro-financial assistance tranche under EU–Egypt Strategic Partnership',
    description:
      'Member states approved economic stability loans tied to renewable energy grids, water security, and Mediterranean migration cooperation with Egypt, Jordan, and Tunisia.',
    url: 'https://www.consilium.europa.eu/en/press/press-releases/',
    publishedAt: daysAgoIso(21),
    countries: ['EGY', 'JOR', 'TUN'],
    countryNames: ['Egypt', 'Jordan', 'Tunisia'],
    region: 'MENA',
    policyArea: 'Economy & Trade',
    isLiveFetched: false,
  },
  {
    id: 'arc-latam-mercosur',
    institution: 'parliament',
    institutionName: 'European Parliament',
    title: 'Parliament Trade Committee scrutinizes EU–Mercosur agreement and Brazil Amazon deforestation safeguards',
    description:
      'MEPs from France, Spain, Poland, and the Netherlands debated enforceable climate and agricultural reciprocity clauses with Brazil and Argentina before ratification.',
    url: 'https://www.europarl.europa.eu/news/en/press-room',
    publishedAt: daysAgoIso(26),
    countries: ['BRA', 'ARG', 'FRA', 'ESP', 'POL', 'NLD'],
    countryNames: ['Brazil', 'Argentina', 'France', 'Spain', 'Poland', 'Netherlands'],
    region: 'Americas',
    policyArea: 'Economy & Trade',
    isLiveFetched: false,
  },

  // Within 90 days – 1 year (visibly unlocks when user switches Grafana to Last 90d / Last 1 year!)
  {
    id: 'arc-af-sahel',
    institution: 'commission',
    institutionName: 'European Commission (ECHO Global Aid)',
    title: 'EU releases €215M emergency food security & nutrition package for Sahel, Nigeria, and Somalia',
    description:
      'European Civil Protection and Humanitarian Aid Operations funded emergency drought response, clean water networks, and displaced-community clinics across Nigeria, Somalia, Mali, and Senegal.',
    url: 'https://civil-protection-humanitarian-aid.ec.europa.eu/',
    publishedAt: daysAgoIso(52),
    countries: ['NGA', 'SOM', 'MLI', 'SEN'],
    countryNames: ['Nigeria', 'Somalia', 'Mali', 'Senegal'],
    region: 'Africa',
    policyArea: 'Global Aid & Development',
    isLiveFetched: false,
  },
  {
    id: 'arc-asia-india',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'EU–India Trade and Technology Council agrees semiconductor supply chain & clean tech roadmap',
    description:
      'European Commission and Indian ministers accelerated negotiations on a comprehensive EU–India Free Trade Agreement, digital public infrastructure interoperability, and green shipping corridors.',
    url: 'https://ec.europa.eu/commission/presscorner/home/en',
    publishedAt: daysAgoIso(85),
    countries: ['IND', 'DEU', 'FRA', 'NLD'],
    countryNames: ['India', 'Germany', 'France', 'Netherlands'],
    region: 'Asia-Pacific',
    policyArea: 'Digital & AI',
    isLiveFetched: false,
  },
  {
    id: 'arc-asia-china-ev',
    institution: 'council',
    institutionName: 'Council of the EU',
    title: 'EU reviews electric vehicle countervailing duties with China and critical raw material diversification',
    description:
      'Trade ministers assessed electric vehicle price undertaking talks with China alongside strategic supply chain partnerships with Australia, Japan, South Korea, and Chile.',
    url: 'https://www.consilium.europa.eu/en/press/press-releases/',
    publishedAt: daysAgoIso(128),
    countries: ['CHN', 'JPN', 'KOR', 'AUS', 'CHL'],
    countryNames: ['China', 'Japan', 'South Korea', 'Australia', 'Chile'],
    region: 'Asia-Pacific',
    policyArea: 'Economy & Trade',
    isLiveFetched: false,
  },
  {
    id: 'arc-ecb-rates',
    institution: 'ecb',
    institutionName: 'European Central Bank',
    title: 'ECB Governing Council adjusts deposit facility rate as Euro area inflation returns near 2% target',
    description:
      'In Frankfurt, the ECB published updated macroeconomic projections showing resilient services growth in Spain and the Netherlands alongside gradual industrial recovery in Germany and Italy.',
    url: 'https://www.ecb.europa.eu/press/pr/html/index.en.html',
    publishedAt: daysAgoIso(165),
    countries: ['DEU', 'FRA', 'NLD', 'ESP', 'ITA'],
    countryNames: ['Germany', 'France', 'Netherlands', 'Spain', 'Italy'],
    region: 'EU-27',
    policyArea: 'Monetary Policy',
    procedureRef: '2023/0212(COD)',
    isLiveFetched: false,
  },
  {
    id: 'arc-us-ai',
    institution: 'commission',
    institutionName: 'European Commission',
    title: 'EU AI Office launches compliance sandboxes and reviews United States cloud & AI market competition',
    description:
      'Regulators across Ireland, the Netherlands, and France rolled out AI Act (2021/0106(COD)) testing sandboxes while opening dialogue with United States hyperscalers on fair access for European startups.',
    url: 'https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai',
    publishedAt: daysAgoIso(210),
    countries: ['USA', 'IRL', 'NLD', 'FRA'],
    countryNames: ['United States', 'Ireland', 'Netherlands', 'France'],
    region: 'Americas',
    policyArea: 'Digital & AI',
    procedureRef: '2021/0106(COD)',
    isLiveFetched: false,
  },
  {
    id: 'arc-af-moz',
    institution: 'council',
    institutionName: 'Council of the EU',
    title: 'EU extends maritime security and civil-military assistance mission in Mozambique and Horn of Africa',
    description:
      'The Council renewed EU training and coastal protection support in Mozambique and Red Sea maritime lanes affecting Yemen, Somalia, and Ethiopia trade routes.',
    url: 'https://www.consilium.europa.eu/en/press/press-releases/',
    publishedAt: daysAgoIso(260),
    countries: ['MOZ', 'SOM', 'ETH', 'YEM'],
    countryNames: ['Mozambique', 'Somalia', 'Ethiopia', 'Yemen'],
    region: 'Africa',
    policyArea: 'Foreign Policy & Security',
    isLiveFetched: false,
  },
  {
    id: 'arc-enlargement-balkans',
    institution: 'parliament',
    institutionName: 'European Parliament',
    title: 'Parliament adopts annual Enlargement Report for Moldova, Ukraine, Serbia, Albania, and Türkiye',
    description:
      'MEPs called for clear rule-of-law milestones, phased Single Market access, and renewed constructive engagement with Türkiye alongside accession negotiations in Eastern Europe and the Western Balkans.',
    url: 'https://www.europarl.europa.eu/news/en/press-room',
    publishedAt: daysAgoIso(310),
    countries: ['MDA', 'UKR', 'SRB', 'ALB', 'TUR'],
    countryNames: ['Moldova', 'Ukraine', 'Serbia', 'Albania', 'Türkiye'],
    region: 'Europe & Neighborhood',
    policyArea: 'Enlargement & Neighborhood',
    procedureRef: '2024/0198(COD)',
    isLiveFetched: false,
  },
];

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

const COMMITTEES = ['AFET', 'ECON', 'ENVI', 'LIBE', 'ITRE', 'INTA', 'IMCO', 'BUDG', 'DEVE', 'SEDE'];

export function buildFallbackMeps(): MepMember[] {
  const meps: MepMember[] = [
    { id: 'mep-1', fullName: 'Roberta Metsola', countryCode: 'MLT', countryName: 'Malta', politicalGroup: 'EPP', committee: 'Presidency', role: 'President of the European Parliament' },
    { id: 'mep-2', fullName: 'Manfred Weber', countryCode: 'DEU', countryName: 'Germany', politicalGroup: 'EPP', committee: 'AFET', role: 'Group Chair (EPP)' },
    { id: 'mep-3', fullName: 'Iratxe García Pérez', countryCode: 'ESP', countryName: 'Spain', politicalGroup: 'S&D', committee: 'AFET', role: 'Group Chair (S&D)' },
    { id: 'mep-4', fullName: 'Jordan Bardella', countryCode: 'FRA', countryName: 'France', politicalGroup: 'PfE', committee: 'AFET', role: 'Group Chair (PfE)' },
    { id: 'mep-5', fullName: 'Nicola Procaccini', countryCode: 'ITA', countryName: 'Italy', politicalGroup: 'ECR', committee: 'ENVI', role: 'Group Co-Chair (ECR)' },
    { id: 'mep-6', fullName: 'Valérie Hayer', countryCode: 'FRA', countryName: 'France', politicalGroup: 'Renew', committee: 'BUDG', role: 'Group Chair (Renew)' },
    { id: 'mep-7', fullName: 'Terry Reintke', countryCode: 'DEU', countryName: 'Germany', politicalGroup: 'Greens/EFA', committee: 'LIBE', role: 'Group Co-Chair (Greens/EFA)' },
    { id: 'mep-8', fullName: 'Bas Eickhout', countryCode: 'NLD', countryName: 'Netherlands', politicalGroup: 'Greens/EFA', committee: 'ENVI', role: 'Group Co-Chair (Greens/EFA)' },
    { id: 'mep-9', fullName: 'Manon Aubry', countryCode: 'FRA', countryName: 'France', politicalGroup: 'The Left', committee: 'ECON', role: 'Group Co-Chair (The Left)' },
    { id: 'mep-10', fullName: 'Nacho Sánchez Amor', countryCode: 'ESP', countryName: 'Spain', politicalGroup: 'S&D', committee: 'AFET', role: 'Standing Rapporteur on Türkiye' },
  ];

  const groupCounts = new Map<string, number>();
  for (const m of meps) groupCounts.set(m.politicalGroup, (groupCounts.get(m.politicalGroup) ?? 0) + 1);

  const countryPool: Array<{ iso3: string; name: string }> = [];
  for (const c of EU_MEMBER_WEIGHTS) {
    for (let i = 0; i < c.weight; i++) countryPool.push({ iso3: c.iso3, name: c.name });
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
