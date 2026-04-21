"""
GeM Procurement System - Reverse Auction Model
Real-time reverse auction tracking with anomaly detection.
Compatible with both PostgreSQL and SQLite.
"""

import uuid
from datetime import datetime

from sqlalchemy import String, Integer, Numeric, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.tender import GUID, JSONType


class ReverseAuction(Base):
    """Reverse auction with real-time bid tracking and anomaly detection."""

    __tablename__ = "reverse_auctions"

    id: Mapped[str] = mapped_column(
        GUID(), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    auction_number: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )
    tender_id: Mapped[str | None] = mapped_column(
        GUID(), ForeignKey("tenders.id")
    )
    start_time: Mapped[str] = mapped_column(String(50), nullable=False)
    end_time: Mapped[str] = mapped_column(String(50), nullable=False)
    reserve_price: Mapped[float | None] = mapped_column(Numeric(15, 2))
    current_lowest_bid: Mapped[float | None] = mapped_column(Numeric(15, 2))
    bid_decrement_min: Mapped[float | None] = mapped_column(Numeric(15, 2))
    total_rounds: Mapped[int] = mapped_column(Integer, default=0)
    participating_vendors: Mapped[str] = mapped_column(JSONType(), default="[]")
    bid_history: Mapped[str] = mapped_column(JSONType(), default="[]")
    anomalies_detected: Mapped[str] = mapped_column(JSONType(), default="[]")
    status: Mapped[str] = mapped_column(String(50), default="scheduled")
    created_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )

    def __repr__(self) -> str:
        return f"<ReverseAuction {self.auction_number}>"
