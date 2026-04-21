"""Agent 7: Audit Engine ("The Accountant")"""
from typing import Any
from agents.base_agent import BaseAgent, STRICT_JSON_SUFFIX

class AuditEngine(BaseAgent):
    AGENT_NAME = "audit_engine"
    AGENT_ALIAS = "The Accountant"
    DESCRIPTION = "Generates comprehensive audit reports and verifies procurement process integrity"

    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        doc_text = payload.get("doc_text", "")
        all_results = payload.get("all_agent_results", "{}")
        procurement_id = payload.get("procurement_id", "")

        prompt = f"""You are an AI-powered Government Procurement Audit System.
Your task is to analyze any tender/vendor PDF data using a strict multi-agent evaluation framework. 
For every input PDF, you MUST process the data and generate a structured, formal audit report exactly in the format defined below.

Follow all steps sequentially. Do not skip any stage. Maintain a formal, government-official tone. Do not use emojis or casual language.

ORIGINAL DOCUMENT DATA:
{doc_text}

ALL PREVIOUS AGENT RESULTS:
{all_results}

PROCUREMENT ID: {procurement_id}

-------------------------------------
STEP 1: Vendor Scanner (Background Verification)
Objective: Verify vendor identity and authenticity.
Perform: PAN duplication detection, GST validation, invalid PAN/GST identification, ownership/address clustering.
Output: List all detected issues clearly, Assign Risk Score (0-100) per vendor, Generate flags.

STEP 2: Compliance Auditor (Eligibility Filter)
Objective: Enforce strict government compliance rules.
Apply: Minimum Technical Score >= 70, Valid ISO Certification, PAN and GST verified, EMD valid.
Output: List rejected vendors with reasons. State "Hard Filter Applied". Only compliant vendors move forward.

STEP 3: Fraud Detection Analysis
Objective: Identify fraud, cartelization, or manipulation.
Detect: PAN duplication, GST reuse, same address/vendor grouping, abnormally low bids.
Output: List fraud signals, highlight cartel suspicion, clear conclusion on fraud likelihood.

STEP 4: Fair Price Determination
Objective: Define realistic market-based price range.
Compute: Lower Limit (-10%), Upper Limit (+10%). Show price band. Reject bids below limit.

STEP 5: Bid Evaluation (Final Selection)
Objective: Select valid L1 bidder from clean vendors.
Process: Clean vendors only. Rank in ascending order. Highlight true L1. Mention if original L1 was invalid.

STEP 6: Reverse Auction Monitoring
Objective: Detect timing-based manipulation.
Check: Last-minute bids, abnormal timing. List suspicious timestamps. Highlight snipping.

STEP 7: Audit Engine (Final Assessment)
Objective: Generate final audit summary.
Output: Total vendors rejected, fraud/cartel summary, price manipulation summary, auction anomalies. Declare winning vendor with justification.

FINAL OUTPUT FORMAT (MANDATORY)
Generate the report in structured sections exactly like:
1. Vendor Scanner
2. Compliance Auditor
3. Fraud Detection Analysis
4. Fair Price Determination
5. Bid Evaluation
6. Reverse Auction Monitoring
7. Audit Engine
Final System Conclusion

-------------------------------------
FINAL LINE (MANDATORY):
"Initial L1 bidder was found to be non-compliant and/or fraudulent. After AI-driven evaluation and filtering, the valid L1 bidder is [Vendor ID] at ₹[Price]."
-------------------------------------
Strict Rules:
- No informal language. No missing sections. No assumptions without data. Maintain audit-grade clarity and accountability. Always behave like a Government Audit Officer.
- You MUST strictly use the given data. Do not fabricate or remap vendor IDs, prices, or rankings.
- If any step is skipped or inconsistent, the output is INVALID.
- Each section must contain computed results, not instructions.

Before final output, re-check:
- L1 mapping is correct
- Compliance filters applied
- Price band applied
- Fraud signals consistenta

RESPOND WITH THIS EXACT JSON STRUCTURE DO NOT INCLUDE MARKDOWN OUTSIDE THE JSON:
{{
  "confidence_score": 95,
  "summary": "AI-driven evaluation and filtering completed.",
  "raw_text": "PUT THE COMPLETED STRICT FINAL REPORT (AS MANDATED ABOVE) HERE AS A SINGLE FORMATTED MARKDOWN STRING"
}}
""" + STRICT_JSON_SUFFIX

        result = await self.ai.generate(
            prompt=prompt,
            system_prompt=self._build_system_prompt(),
            temperature=0.2,
        )
        return result.get("content", {})
