"""Agent 1: Vendor Scanner ("The Background Checker")"""
from typing import Any
from agents.base_agent import BaseAgent, STRICT_JSON_SUFFIX

class VendorScanner(BaseAgent):
    AGENT_NAME = "vendor_scanner"
    AGENT_ALIAS = "The Background Checker"
    DESCRIPTION = "Analyzes vendor profiles for risk factors, compliance issues, and red flags"

    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        vendor_data = payload.get("vendor_data", "")

        prompt = f"""You are a Government Procurement Audit Officer performing VENDOR BACKGROUND VERIFICATION.

DOCUMENT DATA:
{vendor_data}

YOUR TASK:
1. Extract ALL vendor names, PAN numbers, GST numbers, and addresses from the document
2. Check for PAN duplication (same PAN used by multiple vendors)
3. Check for GST mismatch or invalid GST numbers
4. Check for address clustering (multiple vendors at same address = cartel suspicion)
5. Assign a risk_score (0-100) to EACH vendor based on findings
6. Generate flags for each vendor

RESPOND WITH THIS EXACT JSON STRUCTURE:
{{
  "vendors": [
    {{
      "vendor_id": "actual vendor name from document",
      "pan": "PAN found or N/A",
      "gst": "GST found or N/A",
      "risk_score": 0,
      "risk_level": "low/medium/high",
      "flags": ["list of issues found"],
      "status": "clear/flagged/suspicious"
    }}
  ],
  "total_vendors_found": 0,
  "high_risk_count": 0,
  "duplicate_pan_clusters": [],
  "address_clusters": [],
  "overall_risk_score": 0,
  "summary": "Brief summary of vendor background verification findings"
}}

RULES:
- Extract REAL vendor names and data from the document - DO NOT invent vendors
- If no vendors found, return empty vendors array with summary explaining why
- risk_score: 0-20 = low, 21-50 = medium, 51-100 = high
- Flag types: DUPLICATE_PAN, INVALID_GST, GST_MISMATCH, ADDRESS_CLUSTER, MISSING_PAN, MISSING_GST
""" + STRICT_JSON_SUFFIX

        result = await self.ai.generate(
            prompt=prompt,
            system_prompt=self._build_system_prompt(),
            temperature=0.2,
        )
        return result.get("content", {})
