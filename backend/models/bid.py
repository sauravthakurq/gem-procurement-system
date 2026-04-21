"""
GeM Procurement System - Bid Model
Vendor bids on tenders with evaluation scoring.
Compatible with both PostgreSQL and SQLite.
"""

import uuid
from datetime import datetime

from sqlalchemy import String, Integer, Numeric, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.tender import GUID, JSONType


class Bid(Base):
    """Vendor bid on a tender with technical/financial scores and fraud flags."""

    __tablename__ = "bids"

    id: Mapped[str] = mapped_column(
        GUID(), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    bid_number: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    tender_id: Mapped[str] = mapped_column(
        GUID(), ForeignKey("tenders.id"), nullable=False
    )
    vendor_id: Mapped[str | None] = mapped_column(
        GUID(), ForeignKey("vendors.id")
    )
    bid_amount: Mapped[float] = mapped_column(Numeric(15, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    technical_score: Mapped[float | None] = mapped_column(Numeric(5, 2))
    financial_score: Mapped[float | None] = mapped_column(Numeric(5, 2))
    overall_score: Mapped[float | None] = mapped_column(Numeric(5, 2))
    unit_price: Mapped[float | None] = mapped_column(Numeric(15, 2))
    delivery_days: Mapped[int | None] = mapped_column(Integer)
    warranty_months: Mapped[int | None] = mapped_column(Integer)
    documents: Mapped[str] = mapped_column(JSONType(), default="[]")
    evaluation_data: Mapped[str] = mapped_column(JSONType(), default="{}")
    fraud_flags: Mapped[str] = mapped_column(JSONType(), default="[]")
    price_analysis: Mapped[str] = mapped_column(JSONType(), default="{}")
    status: Mapped[str] = mapped_column(String(50), default="submitted")
    evaluated_by: Mapped[str | None] = mapped_column(
        GUID(), ForeignKey("users.id")
    )
    evaluated_at: Mapped[str | None] = mapped_column(String(50))
    created_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )

    def __repr__(self) -> str:
        return f"<Bid {self.bid_number}: ₹{self.bid_amount}>"
