"""Agent 5: Bid Evaluator ("The Analyst")"""
from typing import Any
from agents.base_agent import BaseAgent, STRICT_JSON_SUFFIX

class BidEvaluator(BaseAgent):
    AGENT_NAME = "bid_evaluator"
    AGENT_ALIAS = "The Analyst"
    DESCRIPTION = "Evaluates and ranks bids on technical merit, financial competitiveness, and vendor reliability"

    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        doc_text = payload.get("doc_text", "")
        compliance_results = payload.get("compliance_results", "{}")
        fraud_results = payload.get("fraud_results", "{}")
        fair_price_results = payload.get("fair_price_results", "{}")

        prompt = f"""You are a Government Bid Evaluation Officer performing FINAL BID RANKING AND L1 SELECTION.

DOCUMENT DATA:
{doc_text}

COMPLIANCE AUDIT RESULTS (who passed/failed):
{compliance_results}

FRAUD DETECTION RESULTS (who is flagged):
{fraud_results}

FAIR PRICE ANALYSIS (price bands):
{fair_price_results}

YOUR TASK:
1. REMOVE all vendors rejected by Compliance Auditor
2. REMOVE all vendors flagged as fraudulent by Fraud Detector
3. REMOVE all vendors with predatory/dumping bids (below fair price band)
4. From REMAINING valid vendors, rank by LOWEST BID PRICE (L1 = lowest)
5. Calculate weighted score: Technical (60%) + Financial (40%)
6. Declare the TRUE L1 (lowest valid bidder)

RESPOND WITH THIS EXACT JSON STRUCTURE:
{{
  "final_ranking": [
    {{
      "rank": "L1",
      "vendor_id": "vendor name",
      "bid_price": 0,
      "technical_score": 0,
      "financial_score": 0,
      "weighted_score": 0,
      "status": "SELECTED/QUALIFIED",
      "remarks": "reason for selection"
    }}
  ],
  "disqualified_vendors": [
    {{
      "vendor_id": "vendor name",
      "reason": "specific disqualification reason",
      "disqualified_by": "Compliance/Fraud/FairPrice"
    }}
  ],
  "winner": {{
    "vendor_id": "winning vendor name or 'No valid bidder found.'",
    "price": 0,
    "justification": "why this vendor was selected as L1 or why no winner"
  }},
  "original_l1_valid": true,
  "overall_score": 92,
  "total_valid_bidders": 0,
  "total_disqualified": 0,
  "summary": "Final bid evaluation summary with L1 declaration"
}}

RULES:
- Use REAL vendor names and prices from the document
- HARD RULE: Only consider vendors that: Passed Compliance = QUALIFIED, Not flagged as fraud (high severity), Within fair price band.
- HARD RULE: If a vendor is disqualified in ANY previous stage, it MUST NOT appear in final ranking.
- Contradiction blocker: If Total Valid Bidders = 0 -> DO NOT select winner. Output: "No valid bidder found." in winner.
- Final L1 validation: Ensure L1 is the lowest price among ONLY valid vendors after all filters.
- If original L1 was disqualified, clearly state this
- price must be actual number from document, NEVER 0

You MUST strictly use the given data. Do not fabricate or remap vendor IDs, prices, or rankings.
If any step is skipped or inconsistent, the output is INVALID.
Each section must contain computed results, not instructions.

Before final output, re-check:
- L1 mapping is correct
- Compliance filters applied
- Price band applied
- Fraud signals consistent
""" + STRICT_JSON_SUFFIX

        result = await self.ai.generate(
            prompt=prompt,
            system_prompt=self._build_system_prompt(),
            temperature=0.2,
        )
        return result.get("content", {})
