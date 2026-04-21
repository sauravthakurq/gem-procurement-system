"""
GeM Procurement System - Vendor Schemas
Pydantic v2 models for vendor management and background scanning.
"""

from typing import Any

from pydantic import BaseModel, Field


class VendorCreate(BaseModel):
    """Schema for registering a new vendor."""
    gem_seller_id: str = Field(..., min_length=3)
    company_name: str = Field(..., min_length=2, max_length=500)
    contact_person: str | None = None
    email: str | None = None
    phone: str | None = None
    address: str | None = None
    city: str | None = None
    state: str | None = None
    pincode: str | None = None
    gstin: str | None = None
    pan_number: str | None = None
    msme_registration: str | None = None
    msme_category: str | None = None
    turnover_last_3_years: list[Any] = []
    registration_date: str | None = None
    categories: list[str] = []


class VendorScanRequest(BaseModel):
    """Request to initiate AI background check on a vendor."""
    vendor_id: str
    check_types: list[str] = Field(
        default=["financial", "legal", "compliance", "reputation"],
        description="Types of background checks to perform"
    )
    depth: str = Field(default="standard", pattern="^(basic|standard|deep)$")


class VendorScanResponse(BaseModel):
    """Response from vendor background scan."""
    vendor_id: str
    risk_level: str
    risk_score: float
    findings: dict[str, Any] = {}
    red_flags: list[str] = []
    recommendations: list[str] = []
    scan_timestamp: str | None = None
    ai_model_used: str | None = None


class VendorResponse(BaseModel):
    """Vendor response with all fields."""
    id: str
    gem_seller_id: str
    company_name: str
    contact_person: str | None = None
    email: str | None = None
    phone: str | None = None
    city: str | None = None
    state: str | None = None
    gstin: str | None = None
    pan_number: str | None = None
    msme_registration: str | None = None
    msme_category: str | None = None
    risk_level: str = "medium"
    risk_score: float | None = None
    is_blacklisted: bool = False
    categories: Any = []
    created_at: str | None = None
    updated_at: str | None = None

    model_config = {"from_attributes": True}
