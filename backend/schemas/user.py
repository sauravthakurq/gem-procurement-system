"""
GeM Procurement System - User Schemas
Pydantic v2 models for user management and authentication.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, EmailStr


class UserCreate(BaseModel):
    """Schema for creating a new user."""
    employee_id: str = Field(..., min_length=3, max_length=50)
    full_name: str = Field(..., min_length=2, max_length=200)
    email: str = Field(..., description="Valid email address")
    password: str = Field(..., min_length=8, description="Minimum 8 characters")
    role: str = Field(default="viewer", pattern="^(procurement_officer|approving_authority|admin|auditor|viewer)$")
    department: str | None = None
    designation: str | None = None
    phone: str | None = None


class UserLogin(BaseModel):
    """Schema for user login."""
    email: str
    password: str


class TokenResponse(BaseModel):
    """JWT token response."""
    access_token: str
    token_type: str = "bearer"
    expires_in: int = 3600
    user: "UserResponse"


class UserResponse(BaseModel):
    """User response (excludes sensitive fields)."""
    id: UUID
    employee_id: str
    full_name: str
    email: str
    role: str
    department: str | None = None
    designation: str | None = None
    phone: str | None = None
    is_active: bool = True
    created_at: datetime

    model_config = {"from_attributes": True}


# Resolve forward reference
TokenResponse.model_rebuild()
