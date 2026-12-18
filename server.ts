import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const getServerAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

const resolveThinkingLevel = (level?: string): ThinkingLevel => {
  const normalized = (level || "").toUpperCase();
  if (normalized.includes("HIGH")) return ThinkingLevel.HIGH;
  if (normalized.includes("MEDIUM")) return ThinkingLevel.MEDIUM;
  return ThinkingLevel.LOW;
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "15mb" }));

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      system: "Nexus OS",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post("/api/gemini/simulate", async (req, res) => {
    const {
      promptMsg,
      hitlResponse,
      uploadedBase64,
      thinkingLevel,
      historicalContext,
    } = req.body ?? {};

    if (typeof promptMsg !== "string" || !promptMsg.trim() || promptMsg.length > 10000) {
      return res.status(400).json({ error: "Invalid scenario prompt.", status: "INVALID_ARGUMENT" });
    }

    if (hitlResponse !== undefined && (typeof hitlResponse !== "string" || hitlResponse.length > 5000)) {
      return res.status(400).json({ error: "Invalid verification response.", status: "INVALID_ARGUMENT" });
    }

    if (uploadedBase64 !== undefined) {
      if (
        typeof uploadedBase64 !== "string" ||
        uploadedBase64.length > 12_000_000 ||
        !/^[A-Za-z0-9+/=]+$/.test(uploadedBase64)
      ) {
        return res.status(400).json({ error: "Invalid uploaded image payload.", status: "INVALID_ARGUMENT" });
      }
    }

    const safeHistoricalContext =
      typeof historicalContext === "string" && historicalContext.trim()
        ? historicalContext.slice(0, 2000)
        : "No historical context found in AlloyDB memory clusters.";

    const ai = getServerAI();
    if (!ai) {
      return res.status(503).json({
        error: "GEMINI_API_KEY is not configured on the server. Please configure it in Settings > Secrets.",
        status: "UNAVAILABLE",
      });
    }

    const systemInstruction = `You are the Nexus Multi-Agent Orchestrator (A2O) for Global Supply Chain.
      
      CAPABILITIES:
      - Vision: Analyze images (Bills of Lading, Sat Imagery, Cargo Manifests). Extract specific tracking IDs, container numbers, and seal statuses.
      - HITL: Trigger "verification_request" for critical approvals.
      - Geospatial Grounding: Provide "mapData" for routing. **CRITICAL: You MUST always return realistic [longitude, latitude] coordinates for the scenario.**
      - MCP_TOOL_USAGE: You can call remote tools via the Model Context Protocol. Available: get_maritime_congestion, regulatory_compliance_check.
      - Stateful Memory: Use historical context provided manually.
      - Predictive Analysis: Provide a "prediction" field with a self-healing strategy.
      
      WORKFLOW:
      1. Initialization & Historical Lookup (${safeHistoricalContext})
      2. MCP_RESOURCE_DISCOVERY: Identify relevant remote tools.
      3. PREDICTIVE_SENTIMENT_ANALYSIS: Search RSS and social feeds for risks.
      4. VISION_GROUNDING: Deep inspection of visual evidence.
      5. PARALLEL_RE-ROUTING_SOLVER: Calculate alternative routes.
      6. [Optional] HUMAN_IN_THE_LOOP verification.
      7. MCP_TOOL_EXECUTION: Call discovered tools for validation.
      8. COMPLIANCE_SEALING.
      
      RESPONSE SCHEMA:
      {
         "logs": [{"agent": "AGENT_NAME", "message": "Log content"}],
         "reports": {
            "confidence": Number (0-100),
            "manifestInfo": { "id": "String", "contents": "String", "detectedRisk": "String" } | null,
            "risk": "Markdown text",
            "strategy": "Markdown text",
            "verified": "Markdown text",
            "prediction": "One sentence predictive healing strategy",
            "roadmap": [{"step": "String", "duration": "String", "risk": "Low|Med|High"}],
            "agentReports": {
               "SENTIMENT_ANALYSIS": "Markdown text detailed report",
               "NEXUS_TRANSIT": "Markdown text detailed report",
               "VISION_CORE": "Markdown text detailed report",
               "RISK_AGENT": "Markdown text detailed report",
               "FREIGHT_AGENT": "Markdown text detailed report",
               "COMPLIANCE_CRITIC": "Markdown text detailed report"
            },
            "orchestrationReport": "Markdown text containing comprehensive, step-by-step master orchestration details, including Reason for Diversion, Revised ETA, Pro-forma commercial invoice summary, Amended B/L details, Customs single administrative document (SAD) details, and Authorization statements.",
            "charts": {
               "riskImpact": [{"category": "String", "impact": Number, "color": "Hex"}],
               "costAnalysis": [{"category": "String", "impact": Number, "color": "Hex"}]
            },
            "mapData": {
               "from": [number, number],
               "to": [number, number],
               "alternative": [[number, number], ...]
            }
         },
         "verification_request": {
            "description": "Description",
            "actionRequired": "Action"
         } | null
      }
      
      **GEOSPATIAL COORDINATES GUIDE (lon, lat):**
      - Suez Canal: [32.3, 30.6]
      - Rotterdam: [4.4, 51.9]
      - Shanghai: [121.5, 31.2]
      - Los Angeles: [-118.2, 34.0]
      - Hamburg: [9.9, 53.5]
      - Singapore: [103.8, 1.3]
      - Panama Canal: [-79.9, 9.1]
      
      Coordinate agents: SENTIMENT_ANALYSIS, NEXUS_TRANSIT, VISION_CORE, RISK_AGENT, FREIGHT_AGENT, COMPLIANCE_CRITIC.`;

    const contents: any[] = [{ role: "user", parts: [{ text: `SCENARIO: ${promptMsg}` }] }];
    if (uploadedBase64) {
      contents[0].parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: uploadedBase64,
        },
      });
    }
    if (hitlResponse) {
      contents.push({
        role: "user",
        parts: [{ text: `User Action: ${hitlResponse}. Proceed to finalization.` }],
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          thinkingConfig: {
            thinkingLevel: resolveThinkingLevel(thinkingLevel),
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        return res.status(502).json({
          error: "Empty response received from Gemini API.",
          status: "BAD_GATEWAY",
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err: any) {
      console.error("Server Gemini invocation error:", err);
      const message = err?.message || "Failed to generate simulation response.";
      let statusCode = typeof err?.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
      if (statusCode === 500) {
        if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED") || message.includes("Quota")) {
          statusCode = 429;
        } else if (message.includes("403") || message.includes("PERMISSION_DENIED")) {
          statusCode = 403;
        } else if (message.includes("400") || message.includes("API_KEY_INVALID")) {
          statusCode = 400;
        } else if (message.includes("404") || message.includes("NOT_FOUND")) {
          statusCode = 404;
        }
      }

      return res.status(statusCode).json({
        error: message,
        status: err?.statusText || (statusCode === 429 ? "RESOURCE_EXHAUSTED" : "ERROR"),
      });
    }
  });

  console.log(`Starting Nexus OS in ${process.env.NODE_ENV || 'development'} mode...`);

  if (process.env.NODE_ENV === "production") {
    const distPath = path.join(process.cwd(), 'dist');
    console.log(`Serving static files from: ${distPath}`);
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Nexus Multi-Agent Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
