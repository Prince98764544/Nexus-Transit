# Python Prototypes & Optional Integrations

Standalone Python modules illustrating auxiliary multi-agent and inference patterns for **Nexus Transit**. Neither module is required to run the main React + Express web application.

## Files

| File | Description |
| :--- | :--- |
| `agents.py` | Minimal asynchronous A2A prototype (`RiskAgent`, `ComplianceAgent`, `Orchestrator`) and A2UI `ActionCard` JSON serializer. |
| `nvidia_integration.py` | Role-based NVIDIA NIM API wrapper (`NvidiaServiceManager`) routing requests across `meta/llama-3.1-70b-instruct`, `meta/llama-3.1-8b-instruct`, and `nvidia/nemotron-4-340b-instruct`, with latency/token logging and local sandbox fallback. |

## Usage

Requires **Python 3.10+** (uses only the Python standard library).

```bash
# Run the NVIDIA NIM wrapper in local sandbox mode (or set NVIDIA_API_KEY)
export NVIDIA_API_KEY="nvapi-..."   # optional
python3 python/nvidia_integration.py
```

To test the A2A prototype interactively, uncomment the example call in `python/agents.py` or import `Orchestrator` from a Python shell.
