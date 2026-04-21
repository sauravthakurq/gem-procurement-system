"""
GeM Procurement System - Tender Schemas
Pydantic v2 models for tender CRUD and AI drafting.
"""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class TenderDraftRequest(BaseModel):
    """Request for AI-powered tender specification drafting."""
    category: str = Field(..., min_length=2, description="Product/service category")
    sub_category: str | None = Field(None, description="Sub-category")
    description: str = Field(..., min_length=10, description="Brief requirement description")
    estimated_value: float | None = Field(None, ge=0, description="Estimated value in INR")
    quantity: int | None = Field(None, ge=1, description="Required quantity")
    unit: str | None = Field(None, description="Unit of measurement")
    delivery_location: str | None = Field(None, description="Delivery address")
    special_requirements: str | None = Field(None, description="Any special requirements")


class TenderCreate(BaseModel):
    """Schema for creating a new tender."""
    title: str = Field(..., min_length=5, max_length=500)
    description: str | None = None
    category: str | None = None
    sub_category: str | None = None
    estimated_value: float | None = Field(None, ge=0)
    currency: str = "INR"
    quantity: int | None = Field(None, ge=1)
    unit: str | None = None
    specifications: dict[str, Any] = Field(default_factory=dict)
    terms_conditions: str | None = None
    delivery_location: str | None = None
    delivery_days: int | None = Field(None, ge=1)
    bid_start_date: str | None = None
    bid_end_date: str | None = None


class TenderUpdate(BaseModel):
    """Schema for updating a tender (all fields optional)."""
    title: str | None = Field(None, min_length=5, max_length=500)
    description: str | None = None
    category: str | None = None
    sub_category: str | None = None
    estimated_value: float | None = Field(None, ge=0)
    quantity: int | None = Field(None, ge=1)
    unit: str | None = None
    specifications: dict[str, Any] | None = None
    terms_conditions: str | None = None
    delivery_location: str | None = None
    delivery_days: int | None = Field(None, ge=1)
    bid_start_date: str | None = None
    bid_end_date: str | None = None
    status: str | None = None


class TenderResponse(BaseModel):
    """Tender response with all fields."""
    id: str
    tender_number: str
    title: str
    description: str | None = None
    category: str | None = None
    sub_category: str | None = None
    estimated_value: float | None = None
    currency: str = "INR"
    quantity: int | None = None
    unit: str | None = None
    specifications: Any = {}
    terms_conditions: str | None = None
    delivery_location: str | None = None
    delivery_days: int | None = None
    bid_start_date: str | None = None
    bid_end_date: str | None = None
    status: str = "draft"
    compliance_score: float | None = None
    ai_draft_data: Any = {}
    created_at: str | None = None
    updated_at: str | None = None

    model_config = {"from_attributes": True}


class TenderListResponse(BaseModel):
    """Paginated list of tenders."""
    items: list[TenderResponse] = []
    total: int = 0
    page: int = 1
    per_page: int = 20
