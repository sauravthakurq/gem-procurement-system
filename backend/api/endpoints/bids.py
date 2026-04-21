"""
GeM Procurement System - Bid Endpoints
Bid submission, evaluation, and fraud detection.
"""

import json
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.bid import Bid
from models.tender import Tender
from schemas.bid import BidCreate, BidResponse, BidEvaluationRequest
from schemas.common import APIResponse
from services.ai_service import AIService
from services.audit_service import AuditService
from agents.bid_evaluator import BidEvaluator
from agents.fraud_detector import FraudDetector
from agents.fair_price_ai import FairPriceAI

router = APIRouter()


@router.get("/", response_model=APIResponse)
async def list_bids(
    page: int = Query(1, ge=1), per_page: int = Query(20, ge=1, le=100),
    tender_id: str | None = None, db: AsyncSession = Depends(get_db),
):
    """List bids with optional tender filter."""
    query = select(Bid).order_by(Bid.created_at.desc())
    if tender_id:
        query = query.where(Bid.tender_id == tender_id)
    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar() or 0
    result = await db.execute(query.offset((page - 1) * per_page).limit(per_page))
    bids = result.scalars().all()
    return APIResponse(data={
        "items": [BidResponse.model_validate(b).model_dump() for b in bids],
        "total": total, "page": page, "per_page": per_page
    })


@router.post("/", response_model=APIResponse, status_code=201)
async def submit_bid(bid_in: BidCreate, db: AsyncSession = Depends(get_db)):
    """Submit a new bid on a tender."""
    bid_number = f"GEM/B/{datetime.now(timezone.utc).strftime('%Y%m%d')}/{uuid.uuid4().hex[:8].upper()}"
    bid_data = bid_in.model_dump()
    # JSON-encode list/dict fields
    for field in ["documents"]:
        if field in bid_data and isinstance(bid_data[field], (list, dict)):
            bid_data[field] = json.dumps(bid_data[field])
    
    bid = Bid(
        bid_number=bid_number,
        evaluation_data=json.dumps({}),
        fraud_flags=json.dumps([]),
        price_analysis=json.dumps({}),
        **bid_data,
    )
    db.add(bid)
    await db.flush()
    audit_svc = AuditService(db)
    await audit_svc.log(action="create", resource_type="bid", resource_id=bid.id,
                        details={"bid_number": bid_number, "amount": str(bid.bid_amount)})
    return APIResponse(data=BidResponse.model_validate(bid).model_dump(), message=f"Bid {bid_number} submitted")


@router.post("/evaluate", response_model=APIResponse)
async def evaluate_bid(request: BidEvaluationRequest, db: AsyncSession = Depends(get_db)):
    """Run AI-powered bid evaluation with fraud check and price analysis."""
    result = await db.execute(select(Bid).where(Bid.id == request.bid_id))
    bid = result.scalar_one_or_none()
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found")

    ai_service = AIService()
    bid_data = BidResponse.model_validate(bid).model_dump()

    # Run bid evaluation
    evaluator = BidEvaluator(ai_service)
    eval_result = await evaluator.run({"bid_data": bid_data, "evaluation_criteria": request.evaluation_criteria})

    # Optional fraud check
    fraud_result = None
    if request.include_fraud_check:
        fraud = FraudDetector(ai_service)
        fraud_result = await fraud.run({"bids": [bid_data]})

    # Optional price analysis
    price_result = None
    if request.include_price_analysis:
        price = FairPriceAI(ai_service)
        price_result = await price.run({"bid_amounts": [str(bid.bid_amount)]})

    await ai_service.close()

    combined = {"evaluation": eval_result, "fraud_check": fraud_result, "price_analysis": price_result}

    audit_svc = AuditService(db)
    await audit_svc.log(action="evaluate", resource_type="bid", resource_id=bid.id,
                        agent_type="bid_evaluator", details=combined)
    return APIResponse(data=combined, message="Bid evaluation completed")
