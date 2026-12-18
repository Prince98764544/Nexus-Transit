# Nexus Transit

**Autonomous Multi-Agent Global Logistics Orchestrator**

[![Live Prototype](https://img.shields.io/badge/Live_Prototype-Cloud_Run-2563EB?style=flat-square&logo=googlecloud&logoColor=white)](https://ais-pre-edqqyr5avcbay4snxfzfg4-13463545205.asia-southeast1.run.app)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Gemini](https://img.shields.io/badge/Google_Gemini-Server--Side-8E75B2?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](./LICENSE)

> Selected in the **Top 100** projects at the **Google Cloud Gen AI Academy (APAC Edition, Cohort 1)**.

Nexus Transit is a full-stack, multi-agent supply-chain disruption simulator and rerouting dashboard. Given a maritime disruption scenario (and optional cargo manifest or satellite image), a server-side Google Gemini orchestrator coordinates six specialized agent roles, surfaces human-in-the-loop (HITL) approval gates, renders interactive geospatial detours and analytics charts, validates compliance via a simulated Model Context Protocol (MCP) control plane, and exports signed-style PDF audit ledgers.

**Live Prototype:** https://ais-pre-edqqyr5avcbay4snxfzfg4-13463545205.asia-southeast1.run.app

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [System Architecture](#system-architecture)
- [Multi-Agent Workflow](#multi-agent-workflow)
- [Key Indicators & Charts](#key-indicators--charts)
- [Core Capabilities](#core-capabilities)
- [Repository Structure](#repository-structure)
- [API Endpoints](#api-endpoints)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Documentation](#documentation)
- [Resilience & Security](#resilience--security)
- [License](#license)

---

## Problem Statement

Global maritime corridors—such as the Suez Canal, Panama Canal, Rotterdam, and Hamburg—are sensitive to blockages, strikes, extreme weather, and port congestion. Resolving these incidents manually typically involves:

- **Coordination delays:** ~8.5 hours of fragmented emails, spreadsheets, and customs refilings per disruption.
- **Demurrage & detention exposure:** $15,000–$45,000 per idle vessel per day.
- **Compliance risk:** Rerouting cargo without updated electronic manifests, Bills of Lading, and Single Administrative Documents (SAD).

Nexus Transit automates disruption assessment, alternative routing, financial risk modeling, and compliance drafting inside a single operator dashboard.

---

## System Architecture

```mermaid
flowchart TB
    User["Logistics Operator"] --> UI["React 19 + Vite Dashboard"]

    subgraph Client["Frontend (src/)"]
        UI --> Geo["Geospatial Map<br/>(D3-Geo / react-simple-maps)"]
        UI --> Charts["Risk & Cost Charts<br/>(Recharts)"]
        UI --> PDF["Audit Ledger & PDF Export<br/>(jsPDF + AutoTable)"]
        UI --> MCP["MCP Control Plane<br/>(Simulated Tools)"]
        UI --> Cache["localStorage Cache &<br/>Edge Fallback Engine"]
    end

    subgraph Server["Express Server (server.ts)"]
        Health["GET /api/health"]
        Sim["POST /api/gemini/simulate"]
    end

    UI --> Health
    UI --> Sim
    Sim --> Gemini["Google Gemini API<br/>(gemini-4-hydrogen)<br/>Structured JSON + ThinkingLevel"]

    UI --> Auth["Firebase Auth (Google SSO)"]
    UI --> FS["Cloud Firestore (Long Polling)"]
    FS -. "Unreachable fallback" .-> Cache
    Sim -. "429 / 503 / offline fallback" .-> Cache
```

For full technical details, see [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

---

## Multi-Agent Workflow

```mermaid
sequenceDiagram
    actor Operator
    participant UI as Dashboard
    participant API as Express Server
    participant AI as Gemini (6 Agents)
    participant MCP as MCP Bridge
    participant DB as Firestore / Cache

    Operator->>UI: Enter scenario (+ optional image)
    UI->>API: POST /api/gemini/simulate
    API->>AI: Structured orchestration request
    Note over AI: SENTIMENT_ANALYSIS · NEXUS_TRANSIT · VISION_CORE<br/>RISK_AGENT · FREIGHT_AGENT · COMPLIANCE_CRITIC
    AI-->>API: Logs, reports, charts, mapData, HITL request
    API-->>UI: Validated JSON response

    opt Approval Gate Triggered
        Operator->>UI: Approve or override
        UI->>API: Resume with hitlResponse
        API-->>UI: Finalized orchestration report
    end

    UI->>MCP: Run congestion & compliance checks
    UI->>DB: Save resolved incident (non-blocking)
    UI-->>Operator: Display detour map, charts & PDF export
```

| Agent | Responsibility |
| :--- | :--- |
| `SENTIMENT_ANALYSIS` | Disruption ingestion, severity scoring, bottleneck confirmation |
| `NEXUS_TRANSIT` | Alternative corridor solver & `[lon, lat]` waypoint generation |
| `VISION_CORE` | Multimodal inspection of manifests, Bills of Lading, and satellite imagery |
| `RISK_AGENT` | Financial demurrage exposure vs. bypass cost comparison |
| `FREIGHT_AGENT` | Carrier capacity alternatives and ETA adjustment estimates |
| `COMPLIANCE_CRITIC` | Force majeure review, customs SAD drafting, and manifest validation |

---

## Key Indicators & Charts

> All values below are **simulated benchmark metrics** matching the application's baseline models in `src/App.tsx`. Full methodology and tables are in [`docs/BENCHMARKS.md`](./docs/BENCHMARKS.md).

### Operational Indicators Summary

| Indicator | Manual Baseline | Nexus Transit (Simulated) |
| :--- | :---: | :---: |
| Resolution Time | ~8.5 hours | ~62 seconds (~99.8% reduction) |
| Suez Demurrage Mitigated | $182,000 exposure | Bypassed (+4 day transit delta) |
| Pre-Clearance Compliance | Manual refiling | 100% (simulated MCP validation) |
| ETA Landing Probability | Queue-dependent | 98% target |
| Manifest OCR Confidence | Manual entry | 98.4% baseline |

### Resolution Time Comparison

```mermaid
xychart-beta
    title "Incident Mitigation Time (Minutes, Lower is Better)"
    x-axis ["Manual Coordination", "Nexus Transit"]
    y-axis "Minutes" 0 --> 550
    bar [510, 1]
```

### Demurrage Mitigated by Scenario

```mermaid
xychart-beta
    title "Simulated Demurrage Savings by Scenario (USD Thousands)"
    x-axis ["Hamburg Strike", "Suez Blockage", "Panama Drought", "Shanghai Typhoon"]
    y-axis "USD ($K)" 0 --> 240
    bar [210, 182, 140, 95]
```

### Baseline Risk & Cost Indicators

```mermaid
xychart-beta
    title "Risk Impact Index (0-100)"
    x-axis ["Queue Delay", "Demurrage", "Bypass Fuel", "Customs Tariff"]
    y-axis "Index" 0 --> 100
    bar [90, 75, 40, 20]
```

```mermaid
xychart-beta
    title "Cost Comparison Index"
    x-axis ["Original Route", "Bypass Route", "Demurrage Penalties"]
    y-axis "Relative Cost" 0 --> 140
    bar [120, 85, 60]
```

```mermaid
pie showData
    title Baseline Risk Factor Share (Index Points)
    "Queue Delay" : 90
    "Demurrage" : 75
    "Bypass Fuel" : 40
    "Customs Tariff" : 20
```

---

## Core Capabilities

- **Dynamic Scenario Orchestration:** Supports built-in corridors (Suez, Panama, Hamburg, Shanghai) and arbitrary user-entered disruptions with corridor-specific detours.
- **Multimodal Evidence Inspection:** Accepts base64-encoded manifest, Bill of Lading, or satellite images for structured extraction.
- **Interactive Geospatial Map:** Plots blocked routes, alternative maritime/rail detours, waypoints, and atmospheric hazard overlays.
- **MCP Control Plane:** Inspects tool discovery and simulated execution for `get_maritime_congestion` and `regulatory_compliance_check`.
- **Human-in-the-Loop (HITL) Gates:** Pauses high-risk deviations for explicit operator confirmation before sealing reports.
- **Tabbed Reports & PDF Export:** `Summary Overview`, `Detailed Agent Reports`, and `Master Orchestration Report` with one-click `jsPDF` + `AutoTable` audit export.
- **Resilient Persistence:** Google SSO via Firebase Auth, Cloud Firestore with long polling, and immediate `localStorage` caching.

---

## Repository Structure

```text
.
├── docs/
│   ├── ARCHITECTURE.md         # System diagrams, agent specs, MCP & offline flow
│   └── BENCHMARKS.md           # KPI definitions, scenario matrix & chart schemas
├── python/
│   ├── README.md               # Usage notes for standalone Python modules
│   ├── agents.py               # Async A2A / A2UI prototype
│   └── nvidia_integration.py   # Role-based NVIDIA NIM wrapper with telemetry
├── src/
│   ├── components/
│   │   ├── GeospatialView.tsx  # Interactive D3-Geo / react-simple-maps rerouting map
│   │   └── MCPControlPlane.tsx # MCP tool discovery & event bus UI
│   ├── lib/
│   │   └── mcp.ts              # NexusMCPBridge simulated client
│   ├── App.tsx                 # Main dashboard, simulation engine & PDF exporter
│   ├── firebase.ts             # Firebase Auth & Firestore (long polling) setup
│   ├── index.css               # Tailwind CSS v4 entry
│   └── main.tsx                # React root
├── server.ts                   # Express API server & server-side Gemini integration
├── firestore.rules             # Firestore security rules
├── firebase-blueprint.json     # Firestore data schema blueprint
├── firebase-applet-config.json # Firebase client configuration
├── index.html                  # HTML entry point
├── metadata.json               # App metadata & capabilities
├── package.json                # Dependencies and scripts
├── tsconfig.json               # TypeScript config
├── vite.config.ts              # Vite build config
├── .env.example                # Environment variable template
├── CONTRIBUTING.md             # Contribution guidelines
└── LICENSE                     # MIT License
```

---

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status (`ok`) and `geminiConfigured` flag |
| `POST` | `/api/gemini/simulate` | Runs server-side multi-agent orchestration via Gemini and returns structured JSON |

`POST /api/gemini/simulate` accepts:

```json
{
  "promptMsg": "Suez Canal blockage causing a 14-day queue",
  "thinkingLevel": "MEDIUM",
  "historicalContext": "Optional prior resolution summary",
  "hitlResponse": "Optional operator approval action",
  "uploadedBase64": "Optional base64-encoded JPEG image"
}
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, Motion, Lucide Icons |
| **Visualization** | Recharts, D3-Geo, `react-simple-maps` |
| **Reporting** | `react-markdown`, `jsPDF`, `jspdf-autotable` |
| **Backend & AI** | Node.js, Express 4, `@google/genai` (`gemini-4-hydrogen`), `esbuild` |
| **Protocols** | `@modelcontextprotocol/sdk` (simulated tool bridge), A2O / A2UI concepts |
| **Identity & Data** | Firebase Auth (Google SSO), Cloud Firestore, `localStorage` edge cache |
| **Python Modules** | Python 3.10+ stdlib prototypes (`python/agents.py`, `python/nvidia_integration.py`) |

---

## Getting Started

### Prerequisites

- **Node.js 20+** and `npm`
- **Python 3.10+** *(optional, for `python/` modules)*
- A **Google Gemini API key** *(optional — the app automatically falls back to its local edge simulation engine if omitted)*

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Set GEMINI_API_KEY in .env (optional for offline simulation mode)

# 3. Run the Express + Vite development server on http://localhost:3000
npm run dev
```

### Verification & Production Build

```bash
# Type-check
npm run lint

# Build frontend (dist/) and bundle Express server (dist/server.cjs)
npm run build

# Run production server on port 3000
NODE_ENV=production npm start
```

### Standalone Python Modules

```bash
python3 python/nvidia_integration.py
```

---

## Documentation

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Architecture topology, agent sequence, thinking levels, MCP contract, and coordinates guide.
- [`docs/BENCHMARKS.md`](./docs/BENCHMARKS.md) — Operational indicators, built-in scenario matrix, and chart schemas.
- [`python/README.md`](./python/README.md) — Standalone Python prototype and NVIDIA NIM wrapper notes.
- [`CONTRIBUTING.md`](./CONTRIBUTING.md) — Development workflow and PR checklist.

---

## Resilience & Security

- **Server-side Gemini isolation:** `GEMINI_API_KEY` stays strictly in `server.ts` and is excluded from the client bundle.
- **Request validation:** Server validates prompt lengths, HITL payloads, and base64 image inputs before forwarding to Gemini.
- **Automatic edge fallback:** If the server API key is missing, rate-limited (`429`), or unreachable, the UI activates local dynamic scenario simulation.
- **Firestore resilience:** Uses `experimentalForceLongPolling: true`, non-blocking writes, and immediate `localStorage` mirroring.

---

## License

Released under the [MIT License](./LICENSE).
