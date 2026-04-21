"""Agent 2: Compliance Auditor ("The CA")"""
from typing import Any
from agents.base_agent import BaseAgent, STRICT_JSON_SUFFIX

class ComplianceAuditor(BaseAgent):
    AGENT_NAME = "compliance_auditor"
    AGENT_ALIAS = "The CA"
    DESCRIPTION = "Verifies compliance with GFR 2017, CVC guidelines, and GeM procurement rules"

    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        tender_data = payload.get("tender_data", "")
        vendor_scan = payload.get("vendor_scan_results", "{}")

        prompt = f"""You are a Government Compliance Auditor performing STRICT ELIGIBILITY FILTERING per GFR 2017 and CVC Guidelines.

DOCUMENT DATA:
{tender_data}

PREVIOUS AGENT (Vendor Scanner) RESULTS:
{vendor_scan}

YOUR TASK - Apply these HARD FILTERS to each vendor:
1. Technical Score must be >= 70 (if mentioned in document)
2. ISO Certification must be VALID (not expired)
3. PAN must be verified and valid
4. GST must be active and valid
5. EMD (Earnest Money Deposit) must be submitted and valid

For EACH vendor found in the document:
- Check all 5 criteria above
- If ANY criteria fails -> REJECT the vendor
- Provide clear rejection reason

RESPOND WITH THIS EXACT JSON STRUCTURE:
{{
  "qualified_vendors": [
    {{
      "vendor_id": "vendor name",
      "tech_score": 0,
      "iso_status": "valid/expired/not_found",
      "pan_status": "verified/invalid/missing",
      "gst_status": "active/inactive/missing",
      "emd_status": "submitted/not_submitted/invalid",
      "compliance_result": "QUALIFIED"
    }}
  ],
  "rejected_vendors": [
    {{
      "vendor_id": "vendor name",
      "rejection_reasons": ["reason 1", "reason 2"],
      "compliance_result": "REJECTED"
    }}
  ],
  "total_qualified": 0,
  "total_rejected": 0,
  "compliance_score": 85,
  "hard_filter_applied": true,
  "summary": "Compliance audit summary - X vendors qualified, Y rejected with reasons"
}}

RULES:
- Use REAL vendor names from the document
- Be strict - any missing/invalid document = REJECT
- Provide specific rejection reasons
- compliance_score = (qualified / total) * 100
""" + STRICT_JSON_SUFFIX

        result = await self.ai.generate(
            prompt=prompt,
            system_prompt=self._build_system_prompt(),
            temperature=0.1,
        )
        return result.get("content", {})
