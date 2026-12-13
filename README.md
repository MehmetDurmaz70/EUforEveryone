# EUforEveryone — Global European Union Observatory, Parliament & Legislation Radar for Grafana

> **MIS 233.01 Advanced Web Development (Boğaziçi University) — Final Project**  
> **Author:** Mehmet Durmaz  
> **Interdisciplinary Motivation:** Blending institutional and legislative knowledge from **European Economics and Politics (Utrecht University)** with real-time web engineering, custom Grafana plugins, persistent SQLite archiving, WebSockets, and client-side AI from **MIS 233 (Boğaziçi University)**.

---

## 1. Why EUforEveryone? (Motivation & Originality)

During my **European Economics and Politics** coursework at **Utrecht University**, one recurring challenge stood out: the European Union is not a single monolithic voice. Four major institutions — the **European Commission** (Brussels), the **European Parliament** (Strasbourg), the **Council of the EU** (Brussels), and the **European Central Bank** (Frankfurt) — publish press releases, draft legislation, debate in committees, and vote from different cities and portals. Yet in practice, their decisions shape not only Europe, but trade, climate, diplomacy, and humanitarian aid worldwide.

**EUforEveryone** unifies these fragmented official EU data streams inside a clean, single-viewport **Grafana** workspace built for anyone worldwide:
- **Interactive Global & Europe Map (with Multi-Region Country Taxonomy):** Effortless mouse-only zoom & pan, real Wikimedia Commons institutional logos on Brussels, Strasbourg, and Frankfurt, multi-region classifications (e.g., Türkiye across *Europe & Neighborhood · Black Sea · Middle East*), and `Direct Country` vs `Regional / EU-Wide` tabs.
- **EU Parliamentary & Commission Mandate Terms (Synced with Grafana's Time Bar):** Filter by real 5-year EU election terms (`10th Term von der Leyen II`, `9th Term von der Leyen I`, `8th Term Juncker`, `7th Term Barroso II`, `6th Term Barroso I`, `5th Term Prodi`, `Pre-1999 Delors & Santer`) — automatically driving Grafana's native time range via `onChangeTimeRange`.
- **131,706+ Federated Live EU News Archive (DW Editorial Layout):** 40-by-40 pagination, instant page jump, 12 live EU policy categories with dynamic scope counts, full-text synonym search (`Türkiye` ↔ `Turkey`), Today's live breaking RSS, and persistent SQLite storage.
- **719-Seat Interactive Parliament Hemicycle & Individual MEP AI Citizen Insight:** Powered by **EP Open Data API v2** + **HowTheyVote.eu**, featuring real Wikimedia party logos, official MEP portraits, decoded committee roles, individual roll-call votes, **Votes Against Own Party (Party Dissent)**, and Strasbourg speeches.
- **2,577+ Searchable Historical EU Laws & Variable-Length Institutional Timelines:** Explore laws across Parliamentary Terms with authentic variable-length timelines (including committee referrals and loop-backs) and on-demand party-by-party roll-call vote breakdowns.

---

## 2. Official Open Data Sources (Free, No API Keys Required)

| Institution / Domain | Official Source | Data Provided |
| :--- | :--- | :--- |
| **European Commission** | `ec.europa.eu/commission/presscorner/api/rss` + **Press Corner Search API (2022–2026)** | Live press releases + multi-year paginated historical archive |
| **European Parliament** | `europarl.europa.eu/rss` + **EP Open Data API v2** (`/meps`, `/meps/{id}`, `/procedures`) + `mepphoto/{id}.jpg` | Live plenary/committee news, 719 official MEP portraits, committee history & legislative files |
| **Council of the EU** | `https://www.consilium.europa.eu/en/rss/pressreleases.ashx` | Ministerial decisions, QMV mandates, summit conclusions |
| **European Central Bank** | `https://www.ecb.europa.eu/rss/press.html` | Monetary policy, interest rates, Digital Euro reports |
| **EU Global Aid (ECHO)** | `https://api.reliefweb.int/v1/reports` (ECHO filter) | Global EU humanitarian & Global Gateway operations across Africa, MENA, Asia & Americas |
| **HowTheyVote.eu** | `https://howtheyvote.eu/api/votes` (paginated 2023–2026) | Real Plenary roll-call votes by political group across 5 years |

> **Resilience & Error Handling:** `eu-feed-service` aggregates all live sources every 3 minutes and publishes health telemetry per source (`LIVE` vs `CACHE`). If an upstream EU portal temporarily times out or rate-limits during offline grading, the service degrades gracefully to curated reference snapshots without breaking Grafana.

---

## 3. Architecture & UX Design Inspiration

Design patterns were inspired by **CFR Global Conflict Tracker** (editorial typography pairing sans/serif/monospace procedure codes, clean region & search filters), **MarineTraffic** (full-bleed interactive map canvas, lightweight hover tooltips, collapsible right-hand inspector drawer, live telemetry pill), and **HowTheyVote.eu** (European Parliament hemicycle & group vote bars).

```text
eu-pulse/
├── docker-compose.yml                         # Runs eu-feed-service + Grafana 11.3 with auto-provisioned dashboard
├── provisioning/
│   ├── datasources/eupulse.yaml               # Auto-provisions custom EU Pulse Live Data source
│   └── dashboards/eu-pulse-overview.json      # Pre-built dashboard with both custom panels
├── services/
│   └── eu-feed-service/                       # Node.js + TypeScript RSS/API aggregator + WebSocket server (:4000)
└── plugins/
    ├── mehmet-eupulse-datasource/             # Custom Grafana Data Source Plugin (REST + WebSocket + Query Editor)
    ├── mehmet-eupulse-map-panel/              # Main Panel Plugin (Map + Left Law Roadmap + Hemicycle + EU 101)
    ├── mehmet-eupulse-timeline-panel/         # 2nd Panel Plugin (Chronological Hour-by-Hour / Day-by-Day EU Wire)
    └── mehmet-eupulse-convergence-panel/      # 3rd Panel Plugin (Plain-English AI Alignment + Live Summarizer Demo)
```

---

## 4. Client-Side AI Research Section (Methodology & Value)

Rather than wrapping a generic external LLM API, all AI computations run **100% client-side in TypeScript** inside the Grafana panel bundle over live Grafana `DataFrame`s:

1. **Research Question — Institutional Convergence vs. Silos:**  
   *Do EU institutions converge semantically on shared geopolitical regions and crises in real time, or do they operate in mandate-driven silos (e.g., ECB focused on Eurozone monetary stability while Commission/Parliament/Council converge on Ukraine, Türkiye/CBAM, and industrial competitiveness)?*
   - **Method:** Each institution's active bulletins are vectorized into TF-IDF document representations in the browser, producing a **4×4 pairwise Cosine Similarity matrix**, an overall **EU Institutional Convergence Index (0–100%)**, and a live regime classification (*High Convergence*, *Moderate Alignment*, or *Institutional Silos*).
2. **Extractive Summarizer Benchmark (`TextRank` vs. `TF-IDF`):**  
   - **TextRank:** Builds a sentence-overlap similarity graph per press release and runs 12 damped PageRank iterations (`d = 0.85`) with lead-sentence weighting.
   - **TF-IDF Salience:** Scores sentences using inverse document frequency across the entire live multi-institution corpus.
   - Users can switch algorithms live in the panel options or drawer and compare per-article latency (ms), extracted keywords, and compression ratio in real time.

---

## 5. Bonus Point Claim Guide (Per Assignment Rubric)

As requested in the assignment (*"If you think you deserve a bonus, please indicate it in the documentation"*), here is the complete mapping of implemented bonus categories:

| Bonus Category | Max Pts | Implemented Evidence in This Repository |
| :--- | :---: | :--- |
| **Mandatory Baseline (Load + Name)** | 90% | Both panel plugins load cleanly in Grafana and prominently display `Developed by Mehmet Durmaz — MIS 233 (Boğaziçi Univ. × Utrecht Univ.)` |
| **Documentation & Demo Video** | 10% | Full README with architecture, setup, research methodology, screenshots, and YouTube demo |
| **Datasource Add** | +5 | Custom Data Source plugin: `plugins/mehmet-eupulse-datasource` |
| **Datasource Ops** | +5 | Query Editor with institution multi-select, policy area dropdown, country ISO3 filter, limit, DataFrame conversion (`eu_news` + custom metadata), `testDatasource()` health check, and error handling |
| **WebSocket** | +5 | RxJS `Observable` live streaming over `ws://localhost:4000/ws` pushing real-time snapshots and live radar pulse tickers into Grafana |
| **Panel Ops** | +15 | D3-geo + TopoJSON vector map with zoom/pan/Europe-World presets, hover tooltips, clickable country briefings, clickable city institution pins, 720-seat interactive Parliament Hemicycle, 6-stage OLP law tracker + vote breakdown, search bar, panel options, and JSON report export |
| **Additional Panel** | +2 | Two extra standalone panel plugins beyond the required one: `mehmet-eupulse-timeline-panel` (Chronological Hour-by-Hour / Day-by-Day News Wire) + `mehmet-eupulse-convergence-panel` (4×4 AI Alignment & Live Summarizer Demo) |
| **AI (Client-Side)** | +10 | Client-side TextRank & TF-IDF extractive summarization + live benchmark + 4×4 Institutional Cosine Similarity Convergence Index + geo/policy extraction |
| **Good Code** | +3 | Strict modular TypeScript across all 4 packages, clean separation of fetchers/AI/UI, zero external paid API keys |
| **Test** | +1 | Automated Jest unit test suites across backend, datasource, AI engine, and convergence math (`npm test`) |
| **GitHub** | +1 | Public GitHub repository with clean incremental phase-by-phase commit history |
| **Documentation** | +1 | Structured README with architecture diagram, methodology, and bonus matrix |
| **YouTube** | +1 | Demo video uploaded to YouTube *(insert link below before final submission)* |
| **VBB (Very Big Bonus)** | Qualitative | Interdisciplinary Utrecht (*European Economics & Politics*) × Boğaziçi (*MIS 233*) origin, original EU multi-institution convergence research question, dual client-side AI algorithm benchmark, and clean engineering workflow |

---

## 6. Quick Start (Run in 1 Minute)

### Prerequisites
- **Docker Desktop** (running)
- **Node.js 20+** & **npm** (only needed if rebuilding plugins locally)

### 1. Build the 3 Grafana Plugins (if `dist/` is not already built)
```bash
cd plugins/mehmet-eupulse-datasource && npm install && npm run build && cd ../..
cd plugins/mehmet-eupulse-map-panel && npm install && npm run build && cd ../..
cd plugins/mehmet-eupulse-convergence-panel && npm install && npm run build && cd ../..
```

### 2. Start EU Feed Service + Grafana via Docker Compose
```bash
docker compose up --build
```

### 3. Open Grafana
- Navigate to **http://localhost:3000**
- Anonymous Admin access is enabled for effortless grading (or log in with `admin` / `admin`).
- The **EU Pulse — Multi-Institution Geopolitical & Legislative Radar** dashboard opens automatically as the home dashboard!
- Check live feed health anytime at **http://localhost:4000/api/health**.

### 4. Run Automated Tests
```bash
cd services/eu-feed-service && npm test && cd ../..
cd plugins/mehmet-eupulse-datasource && npm test && cd ../..
cd plugins/mehmet-eupulse-map-panel && npm test && cd ../..
cd plugins/mehmet-eupulse-convergence-panel && npm test && cd ../..
```

---

## 7. Demo Video & Screenshots

- **YouTube Demo Video:** *(Add your YouTube link here after recording a 90–120s walkthrough showing: Home dashboard with your name → Live WS pulse → Clicking Türkiye/Ukraine on the map & toggling TextRank vs TF-IDF AI summary → Clicking Strasbourg Parliament pin to explore the 720-seat Hemicycle → Opening Laws & Votes to inspect AI Act/CBAM OLP pipeline & roll-call votes → Showing the 4×4 AI Convergence Matrix companion panel.)*
- **Screenshots:** Place Grafana screenshots inside `docs/screenshots/` before uploading to Moodle.
