"""
GeM Procurement System - Audit Service
Manages the immutable, append-only audit log with SHA-256 checksum chaining.
"""

import hashlib
import json
import uuid
from datetime import datetime, timezone
from typing import Any

from loguru import logger
from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession

from models.audit import AuditLog
from schemas.audit import AuditLogFilter


class AuditService:
    """Append-only audit service with tamper-evident checksum chain."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def log(
        self, action: str, resource_type: str, resource_id: uuid.UUID,
        actor_id: uuid.UUID | None = None, actor_name: str | None = None,
        actor_role: str | None = None, agent_type: str | None = None,
        details: dict[str, Any] | None = None, ip_address: str | None = None,
        user_agent: str | None = None,
    ) -> AuditLog:
        """Create an immutable audit log entry with chained checksum."""
        previous_checksum = await self._get_last_checksum()
        entry_data = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "actor_id": str(actor_id) if actor_id else None,
            "action": action, "resource_type": resource_type,
            "resource_id": str(resource_id), "details": details or {},
            "previous_checksum": previous_checksum,
        }
        checksum = hashlib.sha256(
            json.dumps(entry_data, sort_keys=True, default=str).encode()
        ).hexdigest()

        audit_entry = AuditLog(
            event_id=uuid.uuid4(), actor_id=actor_id, actor_name=actor_name,
            actor_role=actor_role, action=action, resource_type=resource_type,
            resource_id=resource_id, agent_type=agent_type, details=details or {},
            ip_address=ip_address, user_agent=user_agent,
            checksum=checksum, previous_checksum=previous_checksum,
        )
        self.db.add(audit_entry)
        await self.db.flush()
        logger.info(f"Audit: {action} on {resource_type}/{resource_id}")
        return audit_entry

    async def query(self, filters: AuditLogFilter | None = None,
                    page: int = 1, per_page: int = 20) -> tuple[list[AuditLog], int]:
        """Query audit log with filters and pagination."""
        query = select(AuditLog).order_by(desc(AuditLog.timestamp))
        if filters:
            if filters.actor_id:
                query = query.where(AuditLog.actor_id == filters.actor_id)
            if filters.action:
                query = query.where(AuditLog.action == filters.action)
            if filters.resource_type:
                query = query.where(AuditLog.resource_type == filters.resource_type)
        count_q = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_q)).scalar() or 0
        result = await self.db.execute(query.offset((page-1)*per_page).limit(per_page))
        return list(result.scalars().all()), total

    async def verify_chain(self, limit: int = 100) -> dict:
        """Verify audit log checksum chain integrity."""
        result = await self.db.execute(
            select(AuditLog).order_by(AuditLog.id.desc()).limit(limit)
        )
        entries = list(result.scalars().all())
        entries.reverse()
        issues = []
        for i, e in enumerate(entries):
            if i > 0 and e.previous_checksum != entries[i-1].checksum:
                issues.append({"entry_id": e.id, "issue": "checksum mismatch"})
        return {"verified": len(entries), "integrity": "intact" if not issues else "compromised", "issues": issues}

    async def _get_last_checksum(self) -> str | None:
        result = await self.db.execute(
            select(AuditLog.checksum).order_by(desc(AuditLog.id)).limit(1)
        )
        return result.scalar()
