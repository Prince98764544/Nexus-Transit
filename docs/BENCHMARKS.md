# Indicators, Charts & Benchmark Scenarios

> **Note on data provenance:** All figures below are **simulated benchmark metrics** defined in the application's baseline models (`src/App.tsx`) to illustrate disruption mitigation workflows. They are not audited production shipping records.

## 1. Core Operational Indicators

| Indicator | Baseline (Manual Process) | Nexus Transit (Simulated) | Delta / Notes |
| :--- | :---: | :---: | :--- |
| **Incident Resolution Time** | ~8.5 hours (`30,600 s`) | ~62 seconds | ~99.8% reduction in manual coordination time |
| **Suez Queue Demurrage Mitigated** | $182,000 exposure | Bypassed via Cape detour | +4 days transit delta |
| **Customs Pre-Clearance Rate** | Manual refiling required | 100% (simulated MCP checks) | Auto-drafted SAD & amended B/L notes |
| **ETA Landing Probability** | Variable under queue risk | 98% (simulated target) | Accounts for corridor hazards & detours |
| **OCR Manifest Extraction Confidence** | Manual entry | 98.4% (simulated baseline) | Automated tracking/container ID parsing |
| **Baseline Daily Demurrage Rate** | $15,000–$45,000 / day | $28,000 / day model assumption | Used by `RISK_AGENT` in fallback model |

## 2. Resolution Time Comparison

```mermaid
xychart-beta
    title "Incident Mitigation Time (Minutes, Lower is Better)"
    x-axis ["Manual Coordination", "Nexus Transit (Automated)"]
    y-axis "Minutes" 0 --> 550
    bar [510, 1]
```

## 3. Built-In Disruption Scenario Matrix

Values reflect the baseline scenario definitions implemented in `src/App.tsx`:

| Scenario | Manifest ID | Original Corridor | Corrected Corridor | Demurrage Mitigated | Transit Delta | Compliance Status |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| **Suez Canal Blockage** (14-day queue) | `NEX-882-TRK` | Red Sea → Suez Canal → Mediterranean Sea | Indian Ocean → Cape of Good Hope → Atlantic Ocean | **$182,000** | +4 Days | Approved & rerouted (MCP digitally signed) |
| **Panama Canal Drought** (reduced transits) | `NEX-PAN-771` | Pacific Gateway → Panama Locks → Caribbean Sea | Straits of Magellan maritime detour | **$140,000** | +6 Days | Rerouted & signed (pre-cleared) |
| **Hamburg Labor Strike** (terminals frozen) | `NEX-HAM-552` | Rotterdam → Hamburg Sea Gateway | Rotterdam overland intermodal rail → Hamburg | **$210,000** | +12 Hours | Overland rail bill validated (MCP checks) |
| **Shanghai Typhoon** (Category 4 storm) | `NEX-SHA-992` | Shanghai Port → Standard Great Circle | Shanghai Port → Low-latitude avoidance corridor | **$95,000** | +2 Days | Weather deviation compliant (IMO sealed) |

### Demurrage Savings by Scenario

```mermaid
xychart-beta
    title "Simulated Demurrage Mitigated by Scenario (USD Thousands)"
    x-axis ["Hamburg Strike", "Suez Blockage", "Panama Drought", "Shanghai Typhoon"]
    y-axis "USD ($K)" 0 --> 240
    bar [210, 182, 140, 95]
```

## 4. Dashboard Chart Schemas

The React dashboard renders two primary Recharts bar charts returned by the orchestrator (`reports.charts`):

### 4.1 Risk Impact Profile (`reports.charts.riskImpact`)

Baseline index values (`0–100` scale):

```mermaid
xychart-beta
    title "Baseline Risk Impact Index (0-100)"
    x-axis ["Queue Delay", "Demurrage", "Bypass Fuel", "Customs Tariff"]
    y-axis "Impact Index" 0 --> 100
    bar [90, 75, 40, 20]
```

| Category | Baseline Score | UI Color | Definition |
| :--- | :---: | :---: | :--- |
| Queue Delay | `90` | `#EF4444` | Schedule disruption from remaining in port/canal queue |
| Demurrage | `75` | `#F59E0B` | Compound daily holding and detention penalty exposure |
| Bypass Fuel | `40` | `#10B981` | Incremental bunker fuel consumption on detour path |
| Customs Tariff | `20` | `#3B82F6` | Administrative/refiling friction at diversion destination |

### 4.2 Cost Comparison Index (`reports.charts.costAnalysis`)

Baseline comparative cost index:

```mermaid
xychart-beta
    title "Baseline Cost Analysis Index"
    x-axis ["Original Route", "Bypass Route", "Demurrage Penalties"]
    y-axis "Relative Cost Index" 0 --> 140
    bar [120, 85, 60]
```

| Category | Baseline Index | UI Color | Interpretation |
| :--- | :---: | :---: | :--- |
| Original Route Cost | `120` | `#EF4444` | Total expected cost when absorbing disruption queue |
| Bypass Route Cost | `85` | `#10B981` | Optimized rerouted corridor cost including detour delta |
| Demurrage Penalties | `60` | `#F59E0B` | Avoidable penalty component isolated in risk analysis |

## 5. Risk Factor Weighting Snapshot

```mermaid
pie showData
    title Baseline Risk Impact Share (Index Points)
    "Queue Delay" : 90
    "Demurrage" : 75
    "Bypass Fuel" : 40
    "Customs Tariff" : 20
```

## 6. Custom Scenario Handling

For arbitrary user-entered scenarios outside the four preset corridors, the live server orchestrator computes scenario-specific coordinates, charts, risk reports, and manifest details via Gemini. When operating in offline edge fallback mode, `generateMockResponse` dynamically adapts port names, detour waypoints, manifest IDs, and estimated savings based on the prompt input.
