"""
GeM Procurement System - Common Schemas
Shared Pydantic v2 models for pagination, responses, and health checks.
"""

from datetime import datetime
from typing import Any, Generic, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")


class PaginationParams(BaseModel):
    """Standard pagination parameters."""
    page: int = Field(default=1, ge=1, description="Page number")
    per_page: int = Field(default=20, ge=1, le=100, description="Items per page")
    sort_by: str = Field(default="created_at", description="Sort field")
    sort_order: str = Field(default="desc", pattern="^(asc|desc)$", description="Sort order")


class APIResponse(BaseModel):
    """Standard API response wrapper."""
    success: bool = True
    message: str = "Operation completed successfully"
    data: Any = None
    errors: list[str] | None = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class PaginatedResponse(BaseModel):
    """Paginated list response."""
    items: list[Any] = []
    total: int = 0
    page: int = 1
    per_page: int = 20
    total_pages: int = 0


class HealthResponse(BaseModel):
    """Health check response."""
    status: str = "healthy"
    version: str = "1.0.0"
    database: str = "connected"
    redis: str = "connected"
    ollama: str = "connected"
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class DashboardStats(BaseModel):
    """Dashboard statistics overview."""
    total_tenders: int = 0
    active_tenders: int = 0
    total_vendors: int = 0
    total_bids: int = 0
    pending_evaluations: int = 0
    fraud_alerts: int = 0
    compliance_issues: int = 0
    total_procurement_value: float = 0.0
    active_reverse_auctions: int = 0
    agents_active: int = 8
