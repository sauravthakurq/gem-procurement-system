"""
GeM Procurement System - Vendor Endpoints
Vendor management and AI-powered background scanning.
"""

import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.vendor import Vendor
from schemas.vendor import VendorCreate, VendorResponse, VendorScanRequest
from schemas.common import APIResponse
from services.ai_service import AIService
from services.audit_service import AuditService
from agents.vendor_scanner import VendorScanner

router = APIRouter()


@router.get("/", response_model=APIResponse)
async def list_vendors(
    page: int = Query(1, ge=1), per_page: int = Query(20, ge=1, le=100),
    risk_level: str | None = None, db: AsyncSession = Depends(get_db),
):
    """List vendors with optional risk level filter."""
    query = select(Vendor).order_by(Vendor.created_at.desc())
    if risk_level:
        query = query.where(Vendor.risk_level == risk_level)
    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar() or 0
    result = await db.execute(query.offset((page - 1) * per_page).limit(per_page))
    vendors = result.scalars().all()
    return APIResponse(data={
        "items": [VendorResponse.model_validate(v).model_dump() for v in vendors],
        "total": total, "page": page, "per_page": per_page
    })


@router.post("/", response_model=APIResponse, status_code=201)
async def create_vendor(vendor_in: VendorCreate, db: AsyncSession = Depends(get_db)):
    """Register a new vendor."""
    vendor = Vendor(**vendor_in.model_dump())
    db.add(vendor)
    await db.flush()
    audit_svc = AuditService(db)
    await audit_svc.log(action="create", resource_type="vendor", resource_id=vendor.id,
                        details={"company": vendor.company_name})
    return APIResponse(data=VendorResponse.model_validate(vendor).model_dump(), message="Vendor registered")


@router.post("/scan", response_model=APIResponse)
async def scan_vendor(request: VendorScanRequest, db: AsyncSession = Depends(get_db)):
    """Run AI background check on a vendor."""
    result = await db.execute(select(Vendor).where(Vendor.id == request.vendor_id))
    vendor = result.scalar_one_or_none()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")

    ai_service = AIService()
    agent = VendorScanner(ai_service)
    scan_result = await agent.run({
        "vendor_data": VendorResponse.model_validate(vendor).model_dump(),
        "check_types": request.check_types,
    })
    await ai_service.close()

    audit_svc = AuditService(db)
    await audit_svc.log(action="evaluate", resource_type="vendor", resource_id=vendor.id,
                        agent_type="vendor_scanner", details=scan_result)
    return APIResponse(data=scan_result, message="Vendor scan completed")
