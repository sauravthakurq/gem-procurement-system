"""Agent 4: Fair Price AI ("The Economist")"""
from typing import Any
from agents.base_agent import BaseAgent, STRICT_JSON_SUFFIX

class FairPriceAI(BaseAgent):
    AGENT_NAME = "fair_price_ai"
    AGENT_ALIAS = "The Economist"
    DESCRIPTION = "Analyzes market data to estimate fair prices and detect overpricing"

    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        doc_text = payload.get("doc_text", "")
        vendor_scan = payload.get("vendor_scan_results", "{}")
        fraud_results = payload.get("fraud_results", "{}")

        prompt = f"""You are a Government Fair Price Analyst performing MARKET PRICE EVALUATION.

DOCUMENT DATA:
{doc_text}

VENDOR SCANNER RESULTS:
{vendor_scan}

FRAUD DETECTION RESULTS:
{fraud_results}

YOUR TASK:
1. Extract the estimated/market price from the document (look for "estimated price", "market price", "unit price", etc.)
2. Extract ALL bid amounts from each vendor
3. Calculate the fair price band:
   - Lower Limit = market_price * 0.90 (10% below)
   - Upper Limit = market_price * 1.10 (10% above)
4. Identify bids BELOW lower limit as "Predatory/Dumping" (suspiciously low)
5. Identify bids ABOVE upper limit as "Overpriced"
6. Calculate average bid price from valid bids

RESPOND WITH THIS EXACT JSON STRUCTURE:
{{
  "market_price": 0,
  "market_price_source": "how market price was determined",
  "fair_band": {{
    "lower_limit": 0,
    "upper_limit": 0
  }},
  "vendor_bids": [
    {{
      "vendor_id": "vendor name",
      "bid_amount": 0,
      "status": "within_band/below_band/above_band",
      "deviation_percent": 0,
      "assessment": "Fair/Predatory/Overpriced/Suspicious"
    }}
  ],
  "average_bid": 0,
  "outlier_bids": [],
  "predatory_bids": [],
  "overpriced_bids": [],
  "price_confidence": 85,
  "summary": "Fair price analysis summary with market baseline and vendor bid assessments"
}}

RULES:
- Extract REAL prices from the document in INR (Rs/₹)
- If no explicit market price, use the estimated value or average of bids
- All amounts should be numeric (no currency symbols in values)
- DO NOT return 0 for prices if actual prices exist in the document
""" + STRICT_JSON_SUFFIX

        result = await self.ai.generate(
            prompt=prompt,
            system_prompt=self._build_system_prompt(),
            temperature=0.2,
        )
        return result.get("content", {})
