"""
GeM Procurement System - Immutable Audit Log Model
Append-only audit trail. Every government decision is permanently recorded.
Compatible with both PostgreSQL and SQLite.
"""

import uuid
from datetime import datetime

from sqlalchemy import BigInteger, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.tender import GUID, JSONType


class AuditLog(Base):
    """
    Immutable audit log entry.
    Append-only by design. Each entry includes a SHA-256 checksum chain.
    """

    __tablename__ = "audit_log"

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(
        GUID(), default=lambda: str(uuid.uuid4()), unique=True, nullable=False
    )
    timestamp: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat(), nullable=False
    )
    actor_id: Mapped[str | None] = mapped_column(GUID())
    actor_name: Mapped[str | None] = mapped_column(String(200))
    actor_role: Mapped[str | None] = mapped_column(String(50))
    action: Mapped[str] = mapped_column(String(50), nullable=False)
    resource_type: Mapped[str] = mapped_column(String(50), nullable=False)
    resource_id: Mapped[str] = mapped_column(GUID(), nullable=False)
    agent_type: Mapped[str | None] = mapped_column(String(50))
    details: Mapped[str] = mapped_column(JSONType(), default="{}", nullable=False)
    ip_address: Mapped[str | None] = mapped_column(String(45))
    user_agent: Mapped[str | None] = mapped_column(Text)
    checksum: Mapped[str] = mapped_column(String(64), nullable=False)
    previous_checksum: Mapped[str | None] = mapped_column(String(64))
    created_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<AuditLog #{self.id}: {self.action} on {self.resource_type}/{self.resource_id}>"
