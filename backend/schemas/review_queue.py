"""
GeM Procurement System - Review Queue & Document Schemas
Pydantic v2 models for the manual review workflow and document uploads.
"""

from typing import Any

from pydantic import BaseModel, Field


# ---- Document Upload ----

class DocumentUploadResponse(BaseModel):
    """Response after uploading a document for OCR processing."""
    document_id: str
    filename: str
    document_type: str | None = None
    extracted_text: str | None = None
    structured_data: dict[str, Any] = {}
    confidence: float = 0.0
    quality_assessment: dict[str, Any] = {}
    reasoning: str | None = None
    needs_manual_review: bool = False
    model_used: str | None = None
    latency_ms: int | None = None


# ---- Review Queue ----

class ReviewQueueItemResponse(BaseModel):
    """A single review queue item for the officer dashboard."""
    id: str
    resource_type: str
    resource_id: str
    document_filename: str
    document_path: str
    document_type: str | None = None
    ai_extracted_text: str | None = None
    ai_structured_data: Any = {}
    ai_confidence: float | None = None
    ai_reasoning: str | None = None
    ai_quality_issues: Any = []
    ai_model_used: str | None = None
    source_agent: str | None = None
    status: str = "pending"
    priority: str = "normal"
    review_decision: str | None = None
    review_notes: str | None = None
    reviewed_at: str | None = None
    created_at: str | None = None

    model_config = {"from_attributes": True}


class ReviewQueueListResponse(BaseModel):
    """Paginated review queue list."""
    items: list[ReviewQueueItemResponse] = []
    total: int = 0
    pending_count: int = 0
    page: int = 1
    per_page: int = 20


class ReviewDecisionRequest(BaseModel):
    """Officer's decision on a review queue item."""
    decision: str = Field(
        ...,
        pattern="^(approved|rejected|reupload_requested)$",
        description="Officer's review decision"
    )
    notes: str | None = Field(None, description="Officer's notes/remarks")
    override_data: dict[str, Any] | None = Field(
        None,
        description="If officer manually corrects extracted data"
    )
