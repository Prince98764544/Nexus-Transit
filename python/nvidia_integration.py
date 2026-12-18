import os
import time
import json
import urllib.request
import urllib.error
from typing import Dict, Any, List, Optional

# =====================================================================
# NVIDIA API Catalog - Model Mappings for Nexus Transit
# =====================================================================
MODEL_MAPPING = {
    # High-reasoning model for structural route optimization & deep compliance
    "technical_route_analysis": "meta/llama-3.1-70b-instruct",
    # Fast, low-latency model for instant notifications & alert generation
    "alert_generation": "meta/llama-3.1-8b-instruct",
    # Alternative structured reasoning model
    "structural_reasoning": "nvidia/nemotron-4-340b-instruct",
}


class NvidiaServiceManager:
    """
    NVIDIA API wrapper for Nexus Transit.
    Handles authentication, dynamic model routing based on agent roles,
    and logs inference telemetry (latency and token consumption) with an
    automatic local sandbox fallback when no API key is configured.
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: str = "https://integrate.api.nvidia.com/v1",
    ):
        self.api_key = api_key or os.environ.get("NVIDIA_API_KEY", "")
        self.base_url = base_url.rstrip("/")
        self.metrics_log: List[Dict[str, Any]] = []

    def get_model_for_role(self, role: str) -> str:
        """Maps agent roles to models in the NVIDIA API Catalog."""
        role_key = role.lower().strip()
        if "route" in role_key or "risk" in role_key or "technical" in role_key:
            return MODEL_MAPPING["technical_route_analysis"]
        elif "alert" in role_key or "freight" in role_key or "fast" in role_key:
            return MODEL_MAPPING["alert_generation"]
        else:
            return MODEL_MAPPING["structural_reasoning"]

    def execute_inference(
        self,
        prompt: str,
        role: str,
        system_instruction: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Executes inference against the NVIDIA API Catalog, dynamically selecting
        the model based on the agent's role and recording performance telemetry.
        """
        model = self.get_model_for_role(role)

        messages = []
        if system_instruction:
            messages.append({"role": "system", "content": system_instruction})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": model,
            "messages": messages,
            "temperature": 0.2,
            "max_tokens": 1024,
            "top_p": 0.7,
        }

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
        }

        start_time = time.perf_counter()
        is_mock = not self.api_key or not self.api_key.startswith("nvapi-")

        if is_mock:
            time.sleep(0.45 if model == MODEL_MAPPING["alert_generation"] else 1.25)
            end_time = time.perf_counter()
            latency_ms = (end_time - start_time) * 1000

            prompt_tokens = len(prompt.split()) + (
                len(system_instruction.split()) if system_instruction else 0
            )
            completion_tokens = (
                150 if model == MODEL_MAPPING["technical_route_analysis"] else 45
            )
            total_tokens = prompt_tokens + completion_tokens

            if model == MODEL_MAPPING["technical_route_analysis"]:
                content = (
                    "[NVIDIA Llama-3.1-70B Route Solver Sandbox Response]\n"
                    "REROUTING COMPLETED: Detected blockage. Calculated secondary maritime route from Rotterdam "
                    "via English Channel, bypassing main North Sea congestion. Estimated delay: +14 hours. Compliance cleared."
                )
            else:
                content = (
                    "[NVIDIA Llama-3.1-8B Alert Sandbox Response]\n"
                    "ALERT: Rotterdam Port congestion level critical. Switch to Route Alternative B-7 immediately."
                )

            response_data = {
                "id": f"nv-chatcmpl-{int(time.time())}",
                "choices": [{"message": {"role": "assistant", "content": content}}],
                "usage": {
                    "prompt_tokens": prompt_tokens,
                    "completion_tokens": completion_tokens,
                    "total_tokens": total_tokens,
                },
            }
        else:
            req = urllib.request.Request(
                f"{self.base_url}/chat/completions",
                data=json.dumps(payload).encode("utf-8"),
                headers=headers,
                method="POST",
            )

            try:
                with urllib.request.urlopen(req, timeout=30) as response:
                    raw_res = response.read().decode("utf-8")
                    response_data = json.loads(raw_res)
            except urllib.error.URLError as e:
                print(
                    f"[NVIDIA ERROR] API connection failed: {e}. Falling back to local sandbox response."
                )
                time.sleep(0.8)
                response_data = {
                    "choices": [
                        {
                            "message": {
                                "role": "assistant",
                                "content": "Sandbox Fallback: NVIDIA API connection failed, returned simulated routing output.",
                            }
                        }
                    ],
                    "usage": {
                        "prompt_tokens": 100,
                        "completion_tokens": 50,
                        "total_tokens": 150,
                    },
                }

            end_time = time.perf_counter()
            latency_ms = (end_time - start_time) * 1000

        usage = response_data.get("usage", {})
        prompt_tokens = usage.get("prompt_tokens", 0)
        completion_tokens = usage.get("completion_tokens", 0)
        total_tokens = usage.get("total_tokens", 0)
        content = response_data["choices"][0]["message"]["content"]

        metric_record = {
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
            "agent_role": role,
            "model_used": model,
            "latency_ms": round(latency_ms, 2),
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": total_tokens,
            "status": "SANDBOX" if is_mock else "SUCCESS",
        }
        self.metrics_log.append(metric_record)

        return {
            "response": content,
            "telemetry": metric_record,
        }

    def print_dashboard_summary(self):
        """Prints a formatted terminal table of recorded inference telemetry."""
        print("\n" + "=" * 86)
        print("                 NVIDIA NIM DISPATCH PERFORMANCE SUMMARY")
        print("=" * 86)
        print(
            f"{'Timestamp':<20} | {'Agent Role':<22} | {'Model':<28} | {'Latency':<9} | {'Tokens':<6}"
        )
        print("-" * 86)
        for log in self.metrics_log:
            latency_str = f"{log['latency_ms']:.1f}ms"
            print(
                f"{log['timestamp']:<20} | {log['agent_role']:<22} | {log['model_used'][:28]:<28} | {latency_str:<9} | {log['total_tokens']:<6}"
            )
        print("=" * 86 + "\n")


if __name__ == "__main__":
    print("Initializing NVIDIA NIM Integration Module for Nexus Transit...")
    manager = NvidiaServiceManager()

    print("\n[Step 1] Dispatching Technical Route Analysis Agent...")
    result_1 = manager.execute_inference(
        prompt="Analyze Rotterdam Port closure due to storm surges. Propose risk metrics and rerouting candidates.",
        role="Technical Route Analysis",
        system_instruction="You are the Nexus Technical Routing core. Provide specific geographical coordinates.",
    )
    print(f"Agent Response: {result_1['response']}")

    print("\n[Step 2] Dispatching Real-time Alert Generation Agent...")
    result_2 = manager.execute_inference(
        prompt="Broadcast urgent notification about the Rotterdam detour to the maritime fleet.",
        role="Real-time Alert Generation",
        system_instruction="Keep notifications under 15 words.",
    )
    print(f"Agent Response: {result_2['response']}")

    manager.print_dashboard_summary()
