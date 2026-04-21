"""Agent 6: RA Monitor ("The Watchdog")"""
from typing import Any
from agents.base_agent import BaseAgent, STRICT_JSON_SUFFIX

class RAMonitor(BaseAgent):
    AGENT_NAME = "ra_monitor"
    AGENT_ALIAS = "The Watchdog"
    DESCRIPTION = "Real-time reverse auction monitoring for bid manipulation and suspicious patterns"

    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        doc_text = payload.get("doc_text", "")
        vendor_data = payload.get("vendor_scan_results", "{}")

        prompt = f"""You are a Government Reverse Auction Monitor performing TIMING AND MANIPULATION ANALYSIS.

DOCUMENT DATA:
{doc_text}

VENDOR DATA:
{vendor_data}

YOUR TASK:
1. Extract any auction timeline/schedule from the document (start time, end time)
2. Extract any bid timestamps if available
3. Detect LAST-SECOND BIDS (bids placed within last 15 seconds of auction)
4. Detect BID SNIPING patterns (strategic late bidding)
5. Detect abnormal bid timing patterns (all bids at similar times)
6. Check for auto-extension triggers

RESPOND WITH THIS EXACT JSON STRUCTURE:
{{
  "auction_schedule": {{
    "start_time": "extracted or N/A",
    "end_time": "extracted or N/A",
    "duration": "extracted or N/A",
    "auto_extension": "yes/no/not_specified"
  }},
  "anomalies": [
    {{
      "vendor_id": "vendor name",
      "time": "bid timestamp",
      "type": "LAST_SECOND_BID/BID_SNIPING/TIMING_CLUSTER/PATTERN_ANOMALY",
      "description": "what was detected",
      "severity": "low/medium/high"
    }}
  ],
  "bid_timeline": [
    {{
      "vendor_id": "vendor name",
      "bid_time": "timestamp or N/A",
      "assessment": "normal/suspicious"
    }}
  ],
  "auction_health": "normal/suspicious/manipulated",
  "total_anomalies": 0,
  "manipulation_risk": "low/medium/high",
  "summary": "Reverse auction monitoring summary"
}}

RULES:
- Use REAL data from the document
- If no timestamps available, analyze the auction schedule and note "No bid-level timestamps available for analysis"
- Do not fabricate timestamps
- auction_health: normal if no anomalies, suspicious if 1-2 minor, manipulated if major issues
""" + STRICT_JSON_SUFFIX

        result = await self.ai.generate(
            prompt=prompt,
            system_prompt=self._build_system_prompt(),
            temperature=0.1,
        )
        return result.get("content", {})
