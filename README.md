# EUforEveryone — Global European Union Observatory for Grafana

**MIS 233.01 Advanced Web Development — Final Project (Boğaziçi University)**  
**Author:** Mehmet Durmaz

---

## Story & Motivation

I am genuinely proud of **EUforEveryone**. This project brings together two academic experiences that shaped how I think about institutions and software: the **European Economics and Politics** course I took during the **2026 Utrecht University Summer School**, and **MIS 233 Advanced Web Development** at **Boğaziçi University**.

Studying the European Union in Utrecht showed me how difficult it is for everyday citizens—both inside and outside Europe—to follow what the EU actually does. Decisions are spread across four separate institutions in Brussels, Strasbourg, and Frankfurt, buried in technical press portals, committee codes, and thousands of legislative votes. I built **EUforEveryone** so that anyone anywhere in the world can open a single interactive Grafana workspace and immediately explore EU actions by country, region, parliamentary term, political group, law, and individual MEP.

---

## What It Does

- **Period-Aware Global Map (129 Countries):** Interactive D3-geo + TopoJSON vector map shaded by live archive density across **EU Parliamentary & Commission Terms** (*10th Term 2024–Present* back to *Pre-1999* and *All Archive 1985–2026*). Includes mouse-wheel zoom, zoom-aware institution markers (`EU·4` hub expanding into Brussels, Strasbourg, and Frankfurt), and country drawers separating `Direct Country` reports from `EU-Wide (All 27)` or true non-EU `Regional` briefings.
- **Federated Live EU News Archive (131,706+ Records):** Connects directly to the **European Commission Press Corner API** alongside live 60-second RSS pollers for the **European Parliament**, **Council of the EU**, **ECB**, and **ECHO Global Aid**. Supports 40-per-page chunked pagination, direct page jumping, multi-select **Categories** (12 policy pillars) and **Institutions** (checkbox filters), bilingual synonym search (`Türkiye` ↔ `Turkey`), and persistent local **SQLite** archiving (`sql.js`).
- **Institutions & 719-Seat Interactive Parliament Hemicycle:** Powered by **EP Open Data API v2** and **HowTheyVote.eu**, with official Wikimedia SVG logos, official MEP portraits, verified official biography links for all 33 institutional leaders, decoded 10th-term committee assignments, Strasbourg speeches, individual roll-call votes, and **Party Dissent (Votes Against Own Party)** detection.
- **2,577+ Searchable EU Laws & Roll-Call Votes:** Full paginated legislative archive with variable-length institutional timelines (including committee referrals and loop-backs), verified OEIL links, and on-demand party-by-party vote breakdowns.
- **Client-Side AI (Zero External API Keys):** Runs 100% in the browser inside the Grafana panel bundle—**TextRank** (12-iteration PageRank over sentence graphs) vs. **TF-IDF** corpus-salience extractive summarization, plus automated **MEP AI Citizen Insights** synthesized from each member's committees, voting loyalty, dissent, and plenary speeches.
- **EU 101 Guide:** Plain-English introduction to how EU institutions, political groups, and the Ordinary Legislative Procedure work for first-time visitors.

---

## Architecture

```text
eu-pulse/
├── docker-compose.yml                         # Single-command stack: eu-feed-service (:4000) + Grafana 11 (:3000)
├── provisioning/
│   ├── datasources/eupulse.yaml               # Auto-provisions custom EU Pulse Live Data source (eupulse-live-ds)
│   └── dashboards/eu-pulse-overview.json      # Auto-provisions EUforEveryone home dashboard
├── services/eu-feed-service/                  # Node.js + TypeScript aggregator, SQLite store, REST API & WebSocket server
└── plugins/
    ├── mehmet-eupulse-datasource/             # Custom Grafana Data Source Plugin (REST + RxJS WebSocket + Query Editor)
    ├── mehmet-eupulse-map-panel/              # Primary Panel Plugin (Map, News Archive, Institutions, Laws & EU 101)
    └── mehmet-eupulse-timeline-panel/         # Second Standalone Panel Plugin (Chronological EU News Wire)
```

- **Data Pipeline:** `eu-feed-service` fetches live official open data (Commission, Parliament, Council, ECB, ECHO, HowTheyVote—no paid API keys), extracts multi-region geography and policy areas from full article text, persists documents in a Docker-mounted SQLite database (`./data/euforcitizens.db`), and streams real-time snapshots over **WebSocket (`ws://localhost:4000/ws`)** into Grafana via RxJS `Observable`.
- **Single-Command Docker Setup:** Running `docker compose up --build` builds the TypeScript feed service, mounts the compiled Grafana plugins, auto-provisions the custom data source and home dashboard, and opens ready to explore with zero manual configuration.

---

## Quick Start

### 1. Run with Docker Compose (Recommended)
```bash
docker compose up --build
```
Then open **http://localhost:3000** — the **EUforEveryone — Global European Union Observatory** dashboard loads automatically as the home page (feed health API: `http://localhost:4000/api/health`).

### 2. Local Plugin Build & Automated Tests (Optional)
```bash
# Build plugins
cd plugins/mehmet-eupulse-datasource && npm install && npm run build && cd ../..
cd plugins/mehmet-eupulse-map-panel && npm install && npm run build && cd ../..
cd plugins/mehmet-eupulse-timeline-panel && npm install && npm run build && cd ../..

# Run all 13 Jest unit tests across all 4 packages
cd services/eu-feed-service && npm test && cd ../..
cd plugins/mehmet-eupulse-datasource && npm test && cd ../..
cd plugins/mehmet-eupulse-map-panel && npm test && cd ../..
cd plugins/mehmet-eupulse-timeline-panel && npm test && cd ../..
```

---

## Bonus Claim Summary (MIS 233 Rubric)

| Rubric Category | Implementation |
| :--- | :--- |
| **Mandatory Baseline (90%)** | Builds cleanly, loads in Grafana 11, displays `Developed by Mehmet Durmaz — Boğaziçi University · MIS 233` |
| **Documentation & Video (10%)** | Concise README, setup guide, screenshots, and YouTube walkthrough |
| **Datasource Add (+5) & Ops (+5)** | `mehmet-eupulse-datasource` with custom Query Editor (institutions, policy area, country, limit), DataFrame conversion, `testDatasource()`, and graceful error handling |
| **WebSocket (+5)** | Live `ws://localhost:4000/ws` push streaming via RxJS `Observable` |
| **Panel Ops (+15)** | Interactive 129-country vector map, zoom-aware EU pins, 719-seat Parliament Hemicycle, 131k+ paginated multi-filter news archive, 2,577+ law & vote explorer, unified EU Term date picker |
| **Additional Panel (+1)** | Second standalone panel plugin (`mehmet-eupulse-timeline-panel`) |
| **Client-Side AI (+10)** | In-browser TextRank & TF-IDF extractive summarization + individual MEP AI Citizen Insight & party-dissent analysis |
| **Good Code (+3) & Tests (+1)** | Modular TypeScript across 4 packages + 13 passing Jest unit tests across 5 suites |
| **GitHub (+1), Docs (+1), YouTube (+1)** | Public repo with incremental commit history, structured documentation, and YouTube demo |

---

## Demo & Screenshots

- **Public GitHub Repository:** https://github.com/MehmetDurmaz70/EUforCitizens
- **YouTube Demo Video:** *(Add unlisted YouTube link here before final submission)*
