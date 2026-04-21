"""
GeM Procurement System - Notification Model
Multi-channel notifications (dashboard, Telegram, WhatsApp).
Compatible with both PostgreSQL and SQLite.
"""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, String, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.tender import GUID, JSONType


class Notification(Base):
    """Notification sent to officers via dashboard, Telegram, or WhatsApp."""

    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(
        GUID(), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str | None] = mapped_column(
        GUID(), ForeignKey("users.id")
    )
    channel: Mapped[str] = mapped_column(String(20), default="dashboard", nullable=False)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    meta_data: Mapped[str] = mapped_column(JSONType(), default="{}")
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    sent_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )
    read_at: Mapped[str | None] = mapped_column(String(50))

    def __repr__(self) -> str:
        return f"<Notification {self.channel}: {str(self.title)[:40]}>"
