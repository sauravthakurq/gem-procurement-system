"""
GeM Procurement System - Bid Schemas
Pydantic v2 models for bid submission and evaluation.
"""

from typing import Any

from pydantic import BaseModel, Field


class BidCreate(BaseModel):
    """Schema for submitting a new bid."""
    tender_id: str
    vendor_id: str
    bid_amount: float = Field(..., gt=0)
    currency: str = "INR"
    unit_price: float | None = Field(None, gt=0)
    delivery_days: int | None = Field(None, ge=1)
    warranty_months: int | None = Field(None, ge=0)
    documents: list[dict[str, Any]] = []


class BidEvaluationRequest(BaseModel):
    """Request for AI-powered bid evaluation."""
    bid_id: str
    evaluation_criteria: dict[str, float] = Field(
        default={
            "technical_compliance": 0.30,
            "financial_competitiveness": 0.30,
            "past_performance": 0.20,
            "delivery_capability": 0.10,
            "vendor_risk": 0.10,
        },
        description="Weighted evaluation criteria (must sum to 1.0)"
    )
    include_fraud_check: bool = True
    include_price_analysis: bool = True


class BidEvaluationResponse(BaseModel):
    """Response from AI bid evaluation."""
    bid_id: str
    technical_score: float
    financial_score: float
    overall_score: float
    ranking: int
    evaluation_details: dict[str, Any] = {}
    fraud_flags: list[dict[str, Any]] = []
    price_analysis: dict[str, Any] = {}
    recommendation: str
    confidence: float
    ai_model_used: str | None = None


class BidResponse(BaseModel):
    """Bid response with all fields."""
    id: str
    bid_number: str
    tender_id: str
    vendor_id: str | None = None
    bid_amount: float
    currency: str = "INR"
    technical_score: float | None = None
    financial_score: float | None = None
    overall_score: float | None = None
    unit_price: float | None = None
    delivery_days: int | None = None
    warranty_months: int | None = None
    status: str = "submitted"
    fraud_flags: Any = []
    price_analysis: Any = {}
    created_at: str | None = None
    updated_at: str | None = None

    model_config = {"from_attributes": True}
