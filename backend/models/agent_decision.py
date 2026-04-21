"""
GeM Procurement System - Agent Decision Model
Records every AI agent decision for traceability.
Compatible with both PostgreSQL and SQLite.
"""

import uuid
from datetime import datetime

from sqlalchemy import String, Integer, Numeric
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.tender import GUID, JSONType


class AgentDecision(Base):
    """Record of an AI agent's decision, including model used and token counts."""

    __tablename__ = "agent_decisions"

    id: Mapped[str] = mapped_column(
        GUID(), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    agent_type: Mapped[str] = mapped_column(String(50), nullable=False)
    reference_id: Mapped[str] = mapped_column(GUID(), nullable=False)
    reference_type: Mapped[str] = mapped_column(String(50), nullable=False)
    decision_data: Mapped[str] = mapped_column(JSONType(), default="{}", nullable=False)
    confidence_score: Mapped[float | None] = mapped_column(Numeric(5, 2))
    ai_model_used: Mapped[str | None] = mapped_column(String(100))
    prompt_tokens: Mapped[int | None] = mapped_column(Integer)
    completion_tokens: Mapped[int | None] = mapped_column(Integer)
    processing_time_ms: Mapped[int | None] = mapped_column(Integer)
    created_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )

    def __repr__(self) -> str:
        return f"<AgentDecision {self.agent_type}: {self.reference_type}/{self.reference_id}>"
