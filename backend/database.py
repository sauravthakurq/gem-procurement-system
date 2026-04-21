"""
GeM Procurement System - Database Connection Manager
Supports both PostgreSQL (production) and SQLite (standalone/dev mode).
Async SQLAlchemy engine + session factory.
"""

import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from config import get_settings

settings = get_settings()


def _get_database_url() -> str:
    """
    Determine the database URL.
    
    - If POSTGRES_HOST is reachable, use PostgreSQL
    - Otherwise, fall back to local SQLite for standalone mode
    """
    use_sqlite = settings.use_sqlite
    
    if use_sqlite:
        db_dir = Path(__file__).parent / "db"
        db_dir.mkdir(exist_ok=True)
        db_path = db_dir / "gem_procurement.db"
        return f"sqlite+aiosqlite:///{db_path}"
    
    return settings.database_url


DATABASE_URL = _get_database_url()
IS_SQLITE = DATABASE_URL.startswith("sqlite")

# --- Async Engine ---
engine_kwargs = {
    "echo": settings.app_debug,
}

if not IS_SQLITE:
    engine_kwargs.update({
        "pool_size": 20,
        "max_overflow": 10,
        "pool_pre_ping": True,
        "pool_recycle": 3600,
    })

engine = create_async_engine(DATABASE_URL, **engine_kwargs)

# --- Session Factory ---
async_session_factory = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


# --- Declarative Base ---
class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""
    pass


# --- Dependency Injection ---
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency that yields an async database session."""
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


@asynccontextmanager
async def get_db_context() -> AsyncGenerator[AsyncSession, None]:
    """Context manager for database sessions outside of FastAPI routes."""
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    """Create all tables (for SQLite standalone mode)."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
