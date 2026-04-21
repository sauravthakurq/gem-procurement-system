"""
GeM Procurement System - Audit Log Endpoints
Query and verify the immutable audit trail.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from schemas.audit import AuditLogResponse, AuditLogFilter
from schemas.common import APIResponse
from services.audit_service import AuditService

router = APIRouter()


@router.get("/", response_model=APIResponse)
async def list_audit_logs(
    page: int = Query(1, ge=1), per_page: int = Query(20, ge=1, le=100),
    action: str | None = None, resource_type: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    """Query the immutable audit log with filters."""
    filters = AuditLogFilter(action=action, resource_type=resource_type)
    audit_svc = AuditService(db)
    entries, total = await audit_svc.query(filters=filters, page=page, per_page=per_page)
    return APIResponse(data={
        "items": [AuditLogResponse.model_validate(e).model_dump(mode="json") for e in entries],
        "total": total, "page": page, "per_page": per_page,
    })


@router.get("/verify", response_model=APIResponse)
async def verify_audit_integrity(
    limit: int = Query(100, ge=10, le=1000),
    db: AsyncSession = Depends(get_db),
):
    """Verify the integrity of the audit log checksum chain."""
    audit_svc = AuditService(db)
    result = await audit_svc.verify_chain(limit=limit)
    return APIResponse(data=result, message=f"Audit chain verified ({result['integrity']})")
