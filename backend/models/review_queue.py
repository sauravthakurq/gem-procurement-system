"""
GeM Procurement System - Review Queue Model
Items flagged by AI for mandatory human review.
NO silent rejections - every unclear item comes here.
Compatible with both PostgreSQL and SQLite.
"""

import uuid
from datetime import datetime

from sqlalchemy import String, Text, Float, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from database import Base
from models.tender import GUID, JSONType


class ReviewQueueItem(Base):
    """
    An item that AI could not process with high confidence.
    Officer must manually review and approve/reject.
    """

    __tablename__ = "review_queue"

    id: Mapped[str] = mapped_column(
        GUID(), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    # What is being reviewed
    resource_type: Mapped[str] = mapped_column(String(50), nullable=False)
    resource_id: Mapped[str] = mapped_column(GUID(), nullable=False)
    # Document details
    document_filename: Mapped[str] = mapped_column(String(500), nullable=False)
    document_path: Mapped[str] = mapped_column(String(1000), nullable=False)
    document_type: Mapped[str | None] = mapped_column(String(100))
    # AI analysis results
    ai_extracted_text: Mapped[str | None] = mapped_column(Text)
    ai_structured_data: Mapped[str] = mapped_column(JSONType(), default="{}")
    ai_confidence: Mapped[float | None] = mapped_column(Float)
    ai_reasoning: Mapped[str | None] = mapped_column(Text)
    ai_quality_issues: Mapped[str] = mapped_column(JSONType(), default="[]")
    ai_model_used: Mapped[str | None] = mapped_column(String(100))
    # Agent that created this review item
    source_agent: Mapped[str | None] = mapped_column(String(50))
    # Review status
    status: Mapped[str] = mapped_column(String(30), default="pending")
    priority: Mapped[str] = mapped_column(String(20), default="normal")
    # Officer review
    reviewed_by: Mapped[str | None] = mapped_column(GUID(), ForeignKey("users.id"))
    review_decision: Mapped[str | None] = mapped_column(String(50))
    review_notes: Mapped[str | None] = mapped_column(Text)
    reviewed_at: Mapped[str | None] = mapped_column(String(50))
    # Timestamps
    created_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(50), default=lambda: datetime.utcnow().isoformat()
    )

    def __repr__(self) -> str:
        return f"<ReviewQueue {self.status}: {self.document_filename} ({self.ai_confidence})>"
