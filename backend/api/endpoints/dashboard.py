"""
GeM Procurement System - Dashboard Endpoints
Overview statistics and real-time metrics.
"""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.tender import Tender
from models.vendor import Vendor
from models.bid import Bid
from models.audit import AuditLog
from schemas.common import APIResponse, DashboardStats

router = APIRouter()


@router.get("/stats", response_model=APIResponse)
async def get_dashboard_stats(db: AsyncSession = Depends(get_db)):
    """Get aggregated dashboard statistics."""
    # Count tenders
    total_tenders = (await db.execute(select(func.count(Tender.id)))).scalar() or 0
    active_tenders = (await db.execute(
        select(func.count(Tender.id)).where(Tender.status.in_(["published", "bidding_open", "evaluation"]))
    )).scalar() or 0

    # Count vendors and bids
    total_vendors = (await db.execute(select(func.count(Vendor.id)))).scalar() or 0
    total_bids = (await db.execute(select(func.count(Bid.id)))).scalar() or 0
    pending_evals = (await db.execute(
        select(func.count(Bid.id)).where(Bid.status == "submitted")
    )).scalar() or 0

    # Fraud alerts
    fraud_alerts = (await db.execute(
        select(func.count(AuditLog.id)).where(AuditLog.action == "flag")
    )).scalar() or 0

    stats = DashboardStats(
        total_tenders=total_tenders,
        active_tenders=active_tenders,
        total_vendors=total_vendors,
        total_bids=total_bids,
        pending_evaluations=pending_evals,
        fraud_alerts=fraud_alerts,
    )

    return APIResponse(data=stats.model_dump(), message="Dashboard stats retrieved")


@router.get("/recent-activity", response_model=APIResponse)
async def get_recent_activity(limit: int = 10, db: AsyncSession = Depends(get_db)):
    """Get recent audit log entries for the activity feed."""
    result = await db.execute(
        select(AuditLog).order_by(AuditLog.id.desc()).limit(limit)
    )
    entries = result.scalars().all()
    return APIResponse(
        data=[{
            "id": str(e.event_id), "action": e.action,
            "resource_type": e.resource_type, "actor_name": e.actor_name,
            "timestamp": e.timestamp,
            "details": e.details if isinstance(e.details, dict) else {},
        } for e in entries],
        message=f"Last {limit} activities retrieved"
    )

import os
@router.get("/system-logs", response_model=APIResponse)
async def get_system_logs(limit: int = 150):
    """Fetch the latest system logs for the Live Console."""
    log_path = "logs/gem_procurement.log"
    logs = []
    if os.path.exists(log_path):
        try:
            with open(log_path, 'r') as f:
                lines = f.readlines()
                # Get last N lines
                recent_lines = lines[-limit:] if len(lines) > limit else lines
                for line in recent_lines:
                    parts = line.strip().split(" | ")
                    if len(parts) >= 4:
                        timestamp, level, module, msg = parts[0], parts[1].strip(), parts[2], " | ".join(parts[3:])
                        logs.append({
                            "timestamp": timestamp,
                            "level": level,
                            "module": module,
                            "message": msg
                        })
                    else:
                        logs.append({
                            "timestamp": "",
                            "level": "INFO", 
                            "module": "System",
                            "message": line.strip()
                        })
        except Exception as e:
            logs.append({"timestamp": "", "level": "ERROR", "module": "FileSystem", "message": f"Could not read log file: {e}"})
    else:
         logs.append({"timestamp": "", "level": "WARN", "module": "FileSystem", "message": "Log file not found."})
         
    # Reverse so newest is first in the UI
    return APIResponse(data=logs[::-1], message="System logs retrieved")
