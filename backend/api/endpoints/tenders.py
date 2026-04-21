"""
GeM Procurement System - Tender Endpoints
CRUD operations and AI-powered tender drafting.
"""

import json
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.tender import Tender
from schemas.tender import TenderCreate, TenderUpdate, TenderResponse, TenderDraftRequest
from schemas.common import APIResponse
from services.ai_service import AIService
from services.audit_service import AuditService
from agents.tender_drafter import TenderDrafter

router = APIRouter()


@router.get("/", response_model=APIResponse)
async def list_tenders(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    """List all tenders with pagination and optional status filter."""
    query = select(Tender).order_by(Tender.created_at.desc())
    if status:
        query = query.where(Tender.status == status)

    total = (await db.execute(
        select(func.count()).select_from(query.subquery())
    )).scalar() or 0

    result = await db.execute(query.offset((page - 1) * per_page).limit(per_page))
    tenders = result.scalars().all()

    return APIResponse(
        data={
            "items": [TenderResponse.model_validate(t).model_dump() for t in tenders],
            "total": total, "page": page, "per_page": per_page
        }
    )


@router.post("/", response_model=APIResponse, status_code=201)
async def create_tender(tender_in: TenderCreate, db: AsyncSession = Depends(get_db)):
    """Create a new procurement tender."""
    tender_number = f"GEM/T/{datetime.now(timezone.utc).strftime('%Y%m%d')}/{uuid.uuid4().hex[:8].upper()}"
    
    tender_data = tender_in.model_dump()
    # Convert dict fields to JSON strings for storage
    if "specifications" in tender_data and isinstance(tender_data["specifications"], dict):
        tender_data["specifications"] = json.dumps(tender_data["specifications"])
    
    tender = Tender(
        tender_number=tender_number,
        ai_draft_data=json.dumps({}),
        **tender_data
    )
    db.add(tender)
    await db.flush()

    # Log to audit trail
    audit_svc = AuditService(db)
    await audit_svc.log(
        action="create", resource_type="tender", resource_id=tender.id,
        actor_name="system", details={"tender_number": tender_number}
    )

    return APIResponse(
        data=TenderResponse.model_validate(tender).model_dump(),
        message=f"Tender {tender_number} created successfully"
    )


@router.get("/{tender_id}", response_model=APIResponse)
async def get_tender(tender_id: str, db: AsyncSession = Depends(get_db)):
    """Get a specific tender by ID."""
    result = await db.execute(select(Tender).where(Tender.id == tender_id))
    tender = result.scalar_one_or_none()
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found")
    return APIResponse(data=TenderResponse.model_validate(tender).model_dump())


@router.put("/{tender_id}", response_model=APIResponse)
async def update_tender(tender_id: str, tender_in: TenderUpdate, db: AsyncSession = Depends(get_db)):
    """Update an existing tender."""
    result = await db.execute(select(Tender).where(Tender.id == tender_id))
    tender = result.scalar_one_or_none()
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found")

    update_data = tender_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if key == "specifications" and isinstance(value, dict):
            value = json.dumps(value)
        setattr(tender, key, value)

    audit_svc = AuditService(db)
    await audit_svc.log(
        action="update", resource_type="tender", resource_id=tender.id,
        details={"updated_fields": list(update_data.keys())}
    )
    return APIResponse(data=TenderResponse.model_validate(tender).model_dump(), message="Tender updated")


@router.post("/draft", response_model=APIResponse)
async def draft_tender(request: TenderDraftRequest):
    """Use AI to generate a complete tender specification draft."""
    ai_service = AIService()
    agent = TenderDrafter(ai_service)
    result = await agent.run(request.model_dump())
    await ai_service.close()
    return APIResponse(data=result, message="AI tender draft generated")
