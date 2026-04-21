"""
GeM Procurement System - API Router
Central router that mounts all endpoint modules.
"""

from fastapi import APIRouter

from api.endpoints import tenders, vendors, bids, agents, audit, dashboard, openclaw, documents, stream, settings, chat

api_router = APIRouter(prefix="/api/v1")

# Mount all endpoint routers
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(tenders.router, prefix="/tenders", tags=["Tenders"])
api_router.include_router(vendors.router, prefix="/vendors", tags=["Vendors"])
api_router.include_router(bids.router, prefix="/bids", tags=["Bids"])
api_router.include_router(agents.router, prefix="/agents", tags=["AI Agents"])
api_router.include_router(audit.router, prefix="/audit", tags=["Audit Log"])
api_router.include_router(openclaw.router, prefix="/openclaw", tags=["OpenClaw"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents & OCR"])
api_router.include_router(stream.router, prefix="/documents", tags=["Documents Stream"])
api_router.include_router(settings.router, prefix="/settings", tags=["Settings"])
api_router.include_router(chat.router, prefix="/chat", tags=["GeM AI Chat"])
