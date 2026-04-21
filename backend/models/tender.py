"""
GeM Procurement System - Tender Model
Government procurement tender specifications and metadata.
Compatible with both PostgreSQL and SQLite.
"""

import uuid
import json
from datetime import datetime
from decimal import Decimal

from sqlalchemy import String, Text, Integer, Numeric, DateTime, ForeignKey, func, event
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import TypeDecorator, VARCHAR

from database import Base


# --- Custom Types for SQLite/PostgreSQL compatibility ---

class GUID(TypeDecorator):
    """Platform-independent GUID type. Uses VARCHAR(36) for SQLite."""
    impl = VARCHAR(36)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return str(value)
        return value

    def process_result_value(self, value, dialect):
        if value is not None:
            return uuid.UUID(value)
        return value


class JSONType(TypeDecorator):
    """Platform-independent JSON type. Uses TEXT for SQLite."""
    impl = Text
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return json.dumps(value, default=str)
        return "{}"

    def process_result_value(self, value, dialect):
        if value is not None:
            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return {}
        return {}


class Tender(Base):
    """Procurement tender with specifications, status tracking, and AI-generated draft data."""

    __tablename__ = "tenders"

    id: Mapped[str] = mapped_column(
        GUID(), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    tender_number: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    category: Mapped[str | None] = mapped_column(String(200))
    sub_category: Mapped[str | None] = mapped_column(String(200))
    estimated_value: Mapped[float | None] = mapped_column(Numeric(15, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    quantity: Mapped[int | None] = mapped_column(Integer)
    unit: Mapped[str | None] = mapped_column(String(50))
    specifications: Mapped[str] = mapped_column(JSONType(), default="{}")
    terms_conditions: Mapped[str | None] = mapped_column(Text)
    delivery_location: Mapped[str | None] = mapped_column(String(500))
    delivery_days: Mapped[int | None] = mapped_column(Integer)
    bid_start_date: Mapped[str | None] = mapped_column(String(50))
    bid_end_date: Mapped[str | None] = mapped_column(String(50))
    status: Mapped[str] = mapped_column(String(50), default="draft")
    created_by: Mapped[str | None] = mapped_column(GUID(), ForeignKey("users.id"))
    approved_by: Mapped[str | None] = mapped_column(GUID(), ForeignKey("users.id"))
    ai_draft_data: Mapped[str] = mapped_column(JSONType(), default="{}")
    compliance_score: Mapped[float | None] = mapped_column(Numeric(5, 2))
    created_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )

    def __repr__(self) -> str:
        return f"<Tender {self.tender_number}: {str(self.title)[:50]}>"
