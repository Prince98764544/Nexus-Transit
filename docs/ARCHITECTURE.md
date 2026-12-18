# System Architecture

This document describes the technical architecture, multi-agent workflow, Model Context Protocol (MCP) tool contract, API layer, and offline resilience strategy behind **Nexus Transit**.

## 1. High-Level Component Topology

```mermaid
flowchart TB
    User["Logistics Operator"] --> UI["React 19 + Vite Dashboard<br/>(src/App.tsx)"]

    subgraph Frontend["Browser Layer"]
        UI --> Geo["Geospatial Map<br/>(D3-Geo / react-simple-maps)"]
        UI --> Charts["Analytics & KPIs<br/>(Recharts)"]
        UI --> PDF["Audit Ledger & PDF Export<br/>(jsPDF + AutoTable)"]
        UI --> MCPUI["MCP Control Plane<br/>(src/components/MCPControlPlane.tsx)"]
        MCPUI --> MCPBridge["NexusMCPBridge<br/>(src/lib/mcp.ts)"]
        UI --> EdgeCache["Local Edge Cache &<br/>Simulation Fallback<br/>(localStorage)"]
    end

    subgraph Backend["Express Server (server.ts)"]
        Health["GET /api/health"]
        SimAPI["POST /api/gemini/simulate"]
        Validator["Input & Image Payload Validation"]
        SimAPI --> Validator
    end

    UI -->|"Health Check"| Health
    UI -->|"Scenario + Optional Image + HITL"| SimAPI

    Validator --> Gemini["Google Gemini API<br/>(models/gemini-4-hydrogen)<br/>Structured JSON + ThinkingLevel"]

    subgraph CloudData["Persistence & Identity"]
        Auth["Firebase Auth<br/>(Google SSO)"]
        FS["Cloud Firestore<br/>(Long Polling Enabled)"]
    end

    UI --> Auth
    UI --> FS
    FS -. "Fallback on unreachable" .-> EdgeCache
    SimAPI -. "Fallback on 429 / 503 / offline" .-> EdgeCache
```

## 2. Multi-Agent Orchestration Sequence (A2O Flow)

When a disruption scenario is submitted, the server-side orchestrator coordinates six specialized agent roles inside a single structured JSON response schema:

```mermaid
sequenceDiagram
    actor Operator
    participant UI as Nexus Dashboard
    participant API as Express (/api/gemini/simulate)
    participant AI as Gemini Orchestrator (6 Agents)
    participant MCP as MCP Bridge (Simulated)
    participant Store as Firestore / localStorage

    Operator->>UI: Submit disruption scenario (+ optional manifest/SAR image)
    UI->>API: POST scenario, image (base64), thinkingLevel, historicalContext
    API->>AI: generateContent (JSON schema + ThinkingLevel)
    Note over AI: 1. SENTIMENT_ANALYSIS (signal & severity)<br/>2. NEXUS_TRANSIT (route solver & waypoints)<br/>3. VISION_CORE (manifest/SAR inspection)<br/>4. RISK_AGENT (demurrage & cost delta)<br/>5. FREIGHT_AGENT (carrier slot alternatives)<br/>6. COMPLIANCE_CRITIC (customs & SAD sealing)
    AI-->>API: Structured logs, agentReports, orchestrationReport, charts, mapData, verification_request
    API-->>UI: Validated JSON payload

    opt HITL Approval Required
        UI-->>Operator: Present verification_request gate
        Operator->>UI: Approve / override action
        UI->>API: Re-submit with hitlResponse
        API->>AI: Finalize orchestration report
        AI-->>API: Sealed compliance output
        API-->>UI: Final JSON payload
    end

    UI->>MCP: Invoke congestion & compliance checks (simulated)
    MCP-->>UI: Tool results appended to telemetry log
    UI->>Store: Persist resolved case (non-blocking write)
    UI-->>Operator: Render map, charts, tabbed reports & PDF export
```

## 3. Agent Responsibilities

| Agent Identifier | Role | Primary Output |
| :--- | :--- | :--- |
| `SENTIMENT_ANALYSIS` | Disruption ingestion | Event confirmation, severity index, affected hub summary |
| `NEXUS_TRANSIT` | Geospatial route solver | Origin/destination/detour `[lon, lat]` coordinates and corridor plan |
| `VISION_CORE` | Visual evidence grounding | Manifest ID extraction, container risk flags, vessel backlog notes |
| `RISK_AGENT` | Financial quantifier | Demurrage exposure vs. bypass operating cost deltas |
| `FREIGHT_AGENT` | Capacity & scheduling | Alternate carrier slots and ETA adjustment factors |
| `COMPLIANCE_CRITIC` | Regulatory auditor | Force majeure review, amended B/L notes, customs SAD summary |

## 4. Thinking Levels & Server-Side Model Config

`POST /api/gemini/simulate` runs `gemini-4-hydrogen` via `@google/genai` with `responseMimeType: "application/json"` and configurable `ThinkingLevel`:

| Input Parameter | Mapped Enum | Intended Use |
| :--- | :--- | :--- |
| `HIGH` | `ThinkingLevel.HIGH` | Complex multi-corridor disruptions with compounding constraints |
| `MEDIUM` | `ThinkingLevel.MEDIUM` | Balanced latency and multi-factor risk analysis |
| `LOW` (default) | `ThinkingLevel.LOW` | Rapid scenario triage and low-latency updates |

### Request Validation Guardrails

- `promptMsg`: required string, max 10,000 characters.
- `hitlResponse`: optional string, max 5,000 characters.
- `uploadedBase64`: optional valid base64 string, max 12,000,000 characters.
- `historicalContext`: optional string, truncated to 2,000 characters.
- Status mapping: forwards upstream HTTP `400`, `403`, `404`, `429`, and `503` errors cleanly to the client.

## 5. Model Context Protocol (MCP) Bridge

`src/lib/mcp.ts` exposes a declarative `NexusMCPBridge` interface (currently simulated for browser execution) with two tools:

| Tool Name | Required Inputs | Simulated Output |
| :--- | :--- | :--- |
| `get_maritime_congestion` | `port_id: string` | `congestion_index`, `avg_wait_time`, `bottleneck_cause` |
| `regulatory_compliance_check` | `manifest_id: string`, `destination_country: string` | `compliant`, `certificate_ref`, `warnings[]` |

## 6. Reference Maritime Coordinates

Used by the orchestrator prompt and geospatial view (`[longitude, latitude]`):

| Hub / Chokepoint | Longitude | Latitude |
| :--- | :---: | :---: |
| Suez Canal | `32.3` | `30.6` |
| Rotterdam | `4.4` | `51.9` |
| Hamburg | `9.9` | `53.5` |
| Singapore | `103.8` | `1.3` |
| Shanghai | `121.5` | `31.2` |
| Panama Canal | `-79.9` | `9.1` |
| Los Angeles | `-118.2` | `34.0` |

## 7. Offline-First Resilience Flow

```mermaid
stateDiagram-v2
    [*] --> HealthCheck: App Mount
    HealthCheck --> LiveMode: geminiConfigured = true
    HealthCheck --> EdgeFallback: API unavailable / 429 / no key

    LiveMode --> FirestoreSync: Save resolved case
    LiveMode --> EdgeFallback: Runtime 429 or network failure

    FirestoreSync --> LocalCache: Mirror immediately in localStorage
    FirestoreSync --> LocalCache: Firestore unreachable (long polling timeout)

    EdgeFallback --> LocalCache: Dynamic scenario simulation + local persistence
```

- **Server-side key isolation:** `GEMINI_API_KEY` is read exclusively in `server.ts` and never exposed to the Vite bundle.
- **Firestore stability:** Initialized with `experimentalForceLongPolling: true` and paired with immediate `localStorage` caching and non-blocking writes.
- **Dynamic local simulation:** When live inference is unavailable, the client's fallback engine computes corridor-specific detours, manifests, charts, and compliance ledgers rather than static output.
