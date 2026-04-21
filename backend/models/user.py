"""
GeM Procurement System - User Model
Government officers and system administrators.
Compatible with both PostgreSQL and SQLite.
"""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, String, BigInteger
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.tender import GUID


class User(Base):
    """Government procurement officer / system user."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        GUID(), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    employee_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(50), default="viewer")
    department: Mapped[str | None] = mapped_column(String(200))
    designation: Mapped[str | None] = mapped_column(String(200))
    phone: Mapped[str | None] = mapped_column(String(20))
    telegram_chat_id: Mapped[int | None] = mapped_column(BigInteger)
    whatsapp_number: Mapped[str | None] = mapped_column(String(20))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )

    def __repr__(self) -> str:
        return f"<User {self.employee_id}: {self.full_name}>"
