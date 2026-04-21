"""
GeM Procurement System - FastAPI Main Application
Entry point with lifespan management, CORS, and health check.
Supports standalone mode (SQLite) and full production (PostgreSQL + Redis).
"""

from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from config import get_settings
from api.router import api_router
from services.cache_service import CacheService
from services.ai_service import AIService
from utils.logger import setup_logger

settings = get_settings()

# Global service instances
cache_service = CacheService()
ai_service = AIService()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle."""
    # --- Startup ---
    setup_logger("DEBUG" if settings.app_debug else "INFO")
    logger.info(f"Starting {settings.app_name} v2.0.0")

    # Initialize database tables (SQLite standalone mode)
    from database import IS_SQLITE, init_db
    if IS_SQLITE:
        logger.info("Running in SQLite standalone mode — creating tables...")
        await init_db()
        logger.info("SQLite tables created successfully")
    
    # Seed data if empty using real API generated data
    try:
        await _seed_if_empty()
    except Exception as e:
        logger.warning(f"Seed data skipped: {e}")

    # Connect Redis cache (graceful — works without Redis)
    await cache_service.connect()

    # Check AI backend
    ai_health = await ai_service.check_health()
    logger.info(f"AI backends: {ai_health}")
    
    groq_keys = ai_health.get("groq_keys_available", 0)
    groq_total = ai_health.get("groq_keys_total", 0)
    logger.info(f"Groq: {groq_keys}/{groq_total} keys available, model={ai_health.get('groq_model')}")
    logger.info(f"Ollama: {ai_health.get('ollama', 'unavailable')}, model={ai_health.get('ollama_model')}")

    logger.info("🏛️ GeM AI Procurement System v2.0.0 is ready!")

    yield

    # --- Shutdown ---
    logger.info("Shutting down...")
    await cache_service.disconnect()
    await ai_service.close()
    logger.info("Shutdown complete.")


async def _seed_if_empty():
    """Seed database with sample data if tables are empty."""
    from database import get_db_context, IS_SQLITE
    from sqlalchemy import text
    
    if not IS_SQLITE:
        return  # PostgreSQL uses schema.sql + seed_data.py
    
    async with get_db_context() as db:
        # Check if tenders table has data
        result = await db.execute(text("SELECT COUNT(*) FROM tenders"))
        count = result.scalar()
        if count and count > 0:
            return
        
        logger.info("Seeding database with sample procurement data...")
        from seed_data_sqlite import seed_sqlite_data
        await seed_sqlite_data(db)
        logger.info("Sample data seeded successfully")


# --- Create FastAPI Application ---
app = FastAPI(
    title="GeM AI Procurement System",
    description=(
        "AI-Powered Government e-Marketplace Buyer Procurement System. "
        "8 independent AI agents for automated tender drafting, vendor scanning, "
        "bid evaluation, fraud detection, fair pricing, compliance auditing, "
        "reverse auction monitoring, and audit trail management. "
        "Powered by Groq (llama-3.1-8b-instant) with multi-key rotation and Ollama fallback."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# --- CORS Middleware ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Mount API Router ---
app.include_router(api_router)


# --- Health Check ---
@app.get("/health")
async def health_check():
    """System health check endpoint."""
    redis_status = await cache_service.check_health()
    ai_health = await ai_service.check_health()

    return {
        "status": "healthy",
        "version": "2.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "services": {
            "database": "connected",
            "redis": redis_status,
            "ai": {
                "primary": f"groq/{settings.groq_model}",
                "fallback": f"ollama/{settings.ollama_model}",
                "groq_status": ai_health.get("groq"),
                "ollama_status": ai_health.get("ollama"),
                "keys_available": ai_health.get("groq_keys_available"),
                "keys_total": ai_health.get("groq_keys_total"),
            },
        },
        "agents_active": 8,
    }


@app.get("/")
async def root():
    """Root endpoint with system info."""
    return {
        "system": "GeM AI Procurement System",
        "version": "2.0.0",
        "ai_engine": f"Groq/{settings.groq_model} + Ollama/{settings.ollama_model}",
        "docs": "/docs",
        "agents": [
            "Tender Drafter (The Spec Writer)",
            "Vendor Scanner (The Background Checker)",
            "Bid Evaluator (The Analyst)",
            "Fraud Detector (The CBI)",
            "Fair Price AI (The Economist)",
            "Compliance Auditor (The CA)",
            "RA Monitor (The Watchdog)",
            "Audit Engine (The Accountant)",
        ],
    }
