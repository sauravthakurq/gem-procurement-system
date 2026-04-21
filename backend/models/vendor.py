"""
GeM Procurement System - Vendor Model
GeM registered sellers with risk profiling and background check data.
Compatible with both PostgreSQL and SQLite.
"""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, String, Text, Numeric
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.tender import GUID, JSONType


class Vendor(Base):
    """GeM-registered vendor/seller with risk assessment and background data."""

    __tablename__ = "vendors"

    id: Mapped[str] = mapped_column(
        GUID(), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    gem_seller_id: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )
    company_name: Mapped[str] = mapped_column(String(500), nullable=False)
    contact_person: Mapped[str | None] = mapped_column(String(200))
    email: Mapped[str | None] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(20))
    address: Mapped[str | None] = mapped_column(Text)
    city: Mapped[str | None] = mapped_column(String(100))
    state: Mapped[str | None] = mapped_column(String(100))
    pincode: Mapped[str | None] = mapped_column(String(10))
    gstin: Mapped[str | None] = mapped_column(String(20))
    pan_number: Mapped[str | None] = mapped_column(String(20))
    msme_registration: Mapped[str | None] = mapped_column(String(50))
    msme_category: Mapped[str | None] = mapped_column(String(50))
    turnover_last_3_years: Mapped[str] = mapped_column(JSONType(), default="[]")
    registration_date: Mapped[str | None] = mapped_column(String(20))
    categories: Mapped[str] = mapped_column(JSONType(), default="[]")
    risk_level: Mapped[str] = mapped_column(String(50), default="medium")
    risk_score: Mapped[float | None] = mapped_column(Numeric(5, 2))
    background_check: Mapped[str] = mapped_column(JSONType(), default="{}")
    is_blacklisted: Mapped[bool] = mapped_column(Boolean, default=False)
    blacklist_reason: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )

    def __repr__(self) -> str:
        return f"<Vendor {self.gem_seller_id}: {self.company_name}>"
