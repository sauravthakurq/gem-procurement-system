"""Agent 3: Fraud Detector ("The CBI")"""
from typing import Any
from agents.base_agent import BaseAgent, STRICT_JSON_SUFFIX

class FraudDetector(BaseAgent):
    AGENT_NAME = "fraud_detector"
    AGENT_ALIAS = "The CBI"
    DESCRIPTION = "Identifies bid rigging, cartel behavior, price manipulation, and procurement fraud"

    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        doc_text = payload.get("doc_text", "")
        vendor_scan = payload.get("vendor_scan_results", "{}")
        compliance_results = payload.get("compliance_results", "{}")

        prompt = f"""You are a Government Fraud Detection Officer performing FRAUD AND CARTEL ANALYSIS per CVC Guidelines.

DOCUMENT DATA:
{doc_text}

VENDOR SCANNER RESULTS:
{vendor_scan}

COMPLIANCE RESULTS:
{compliance_results}

YOUR TASK - Detect ALL forms of procurement fraud:
1. PAN DUPLICATION: Same PAN used by multiple vendors (cartel indicator)
2. GST REUSE: Same GST number across vendors
3. ADDRESS CLUSTERING: Multiple vendors registered at same address
4. PRICE ANOMALY: Bids deviating more than 30% from average/market price
5. BID RIGGING: Suspiciously similar bid amounts or patterns
6. SHELL COMPANY: Vendors with minimal footprint bidding on large tenders

RESPOND WITH THIS EXACT JSON STRUCTURE:
{{
  "fraud_flags": [
    {{
      "vendor_id": "vendor name",
      "fraud_type": "PAN_DUPLICATE/GST_REUSE/ADDRESS_CLUSTER/PRICE_ANOMALY/BID_RIGGING/SHELL_COMPANY",
      "confidence": 0,
      "description": "detailed description of the fraud indicator",
      "severity": "low/medium/high/critical",
      "evidence": "specific data points from document"
    }}
  ],
  "cartel_clusters": [
    {{
      "cluster_id": "C1",
      "vendors_involved": ["vendor1", "vendor2"],
      "connection_type": "same PAN/same address/same GST",
      "confidence": 0
    }}
  ],
  "fraud_score": 0,
  "fraud_risk_level": "low/medium/high/critical",
  "total_flags": 0,
  "vendors_to_blacklist": [],
  "summary": "Detailed fraud analysis summary"
}}

RULES:
- Use REAL data from the document
- fraud_score: 0-20=low, 21-50=medium, 51-80=high, 81-100=critical
- If no fraud detected, return empty arrays with fraud_score=0 and summary explaining clean status
- Be thorough but do not fabricate fraud where none exists
""" + STRICT_JSON_SUFFIX

        result = await self.ai.generate(
            prompt=prompt,
            system_prompt=self._build_system_prompt(),
            temperature=0.1,
        )
        return result.get("content", {})
