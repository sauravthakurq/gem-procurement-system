"""
GeM Procurement System - Agent Schemas
Pydantic v2 models for AI agent requests and responses.
"""

from datetime import datetime
from decimal import Decimal
from uuid import UUID
from typing import Any

from pydantic import BaseModel, Field


class AgentRequest(BaseModel):
    """Generic request to invoke an AI agent."""
    agent_name: str = Field(
        ...,
        pattern="^(tender_drafter|vendor_scanner|bid_evaluator|fraud_detector|fair_price_ai|compliance_auditor|ra_monitor|audit_engine)$",
        description="Name of the agent to invoke"
    )
    action: str = Field(..., description="Action to perform")
    payload: dict[str, Any] = Field(default_factory=dict, description="Agent-specific payload")
    priority: str = Field(default="normal", pattern="^(low|normal|high|critical)$")


class AgentResponse(BaseModel):
    """Response from an AI agent execution."""
    agent_name: str
    action: str
    success: bool = True
    result: dict[str, Any] = {}
    confidence_score: Decimal | None = None
    ai_model_used: str | None = None
    processing_time_ms: int | None = None
    warnings: list[str] = []
    errors: list[str] = []
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class AgentStatusResponse(BaseModel):
    """Status of all 8 AI agents."""

    class AgentInfo(BaseModel):
        name: str
        alias: str
        status: str = "active"
        last_run: datetime | None = None
        total_decisions: int = 0
        avg_confidence: Decimal | None = None
        description: str = ""

    agents: list[AgentInfo] = []
    total_active: int = 0
    ai_backend: str = "ollama"
    ai_model: str = "llama3.1:8b"
    fallback_available: bool = False
