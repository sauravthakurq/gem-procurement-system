"""Agent 1: Tender Drafter ("The Spec Writer")"""
from typing import Any
from agents.base_agent import BaseAgent, STRICT_JSON_SUFFIX

class TenderDrafter(BaseAgent):
    AGENT_NAME = "tender_drafter"
    AGENT_ALIAS = "The Spec Writer"
    DESCRIPTION = "Drafts complete tender specifications with GeM-compliant technical and commercial terms"

    async def execute(self, payload: dict[str, Any]) -> dict[str, Any]:
        category = payload.get("category", "")
        description = payload.get("description", "")
        requirements = payload.get("requirements", "")

        prompt = f"""Generate a complete GeM-compliant tender specification for:
Category: {category}
Description: {description}
Requirements: {requirements[:2000]}

Return JSON:
{{
  "title": "Formal tender title",
  "technical_specifications": [{{"parameter": "...", "requirement": "...", "is_mandatory": true}}],
  "commercial_terms": {{"payment_terms": "...", "delivery_period_days": 30, "warranty_months": 12}},
  "evaluation_criteria": {{"technical_weightage": 60, "financial_weightage": 40, "minimum_technical_score": 70}},
  "eligibility_criteria": ["..."],
  "compliance_notes": ["..."],
  "estimated_market_price_range": {{"min": 0, "max": 0}},
  "confidence": 85,
  "reasoning": "Step-by-step explanation of specification choices"
}}""" + STRICT_JSON_SUFFIX

        result = await self.ai.generate(
            prompt=prompt,
            system_prompt=self._build_system_prompt() + " You are 'The Spec Writer' - expert in drafting procurement specifications.",
            temperature=0.3,
        )
        return result.get("content", {})
