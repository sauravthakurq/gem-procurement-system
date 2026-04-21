"""
GeM Procurement System - Audit Log Schemas
Pydantic v2 models for immutable audit trail.
"""

from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class AuditLogCreate(BaseModel):
    """Schema for creating an audit log entry (internal use)."""
    actor_id: str | UUID | None = None
    actor_name: str | None = None
    actor_role: str | None = None
    action: str
    resource_type: str
    resource_id: str | UUID
    agent_type: str | None = None
    details: dict[str, Any] = {}
    ip_address: str | None = None
    user_agent: str | None = None


class AuditLogResponse(BaseModel):
    """Audit log entry response."""
    id: int
    event_id: str | UUID
    timestamp: str | None = None
    actor_id: str | UUID | None = None
    actor_name: str | None = None
    actor_role: str | None = None
    action: str
    resource_type: str
    resource_id: str | UUID
    agent_type: str | None = None
    details: Any = {}
    checksum: str
    previous_checksum: str | None = None
    created_at: str | None = None

    model_config = {"from_attributes": True}


class AuditLogListResponse(BaseModel):
    """Paginated list of audit log entries."""
    items: list[AuditLogResponse] = []
    total: int = 0
    page: int = 1
    per_page: int = 20


class AuditLogFilter(BaseModel):
    """Filter parameters for audit log queries."""
    actor_id: str | None = None
    action: str | None = None
    resource_type: str | None = None
    resource_id: str | None = None
    agent_type: str | None = None
    start_date: str | None = None
    end_date: str | None = None
