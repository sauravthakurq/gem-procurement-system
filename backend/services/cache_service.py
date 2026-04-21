"""
GeM Procurement System - Cache Service
Redis-based caching for frequently accessed data.
"""

import json
from typing import Any, Optional

import redis.asyncio as redis
from loguru import logger

from config import get_settings

settings = get_settings()


class CacheService:
    """
    Redis cache service for reducing database load.

    Cached entities:
    - Dashboard statistics (TTL: 60s)
    - Vendor risk profiles (TTL: 300s)
    - Tender listings (TTL: 120s)
    - Agent decision summaries (TTL: 180s)
    - Fair market prices (TTL: 3600s)
    """

    # Default TTLs in seconds
    TTL_SHORT = 60       # Dashboard stats
    TTL_MEDIUM = 300     # Vendor profiles
    TTL_LONG = 3600      # Market prices
    TTL_LISTING = 120    # List pages

    def __init__(self):
        self._redis: Optional[redis.Redis] = None

    async def connect(self) -> None:
        """Establish Redis connection."""
        try:
            self._redis = redis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True,
            )
            await self._redis.ping()
            logger.info("Redis cache connected successfully")
        except Exception as e:
            logger.error(f"Redis connection failed: {e}")
            self._redis = None

    async def disconnect(self) -> None:
        """Close Redis connection."""
        if self._redis:
            await self._redis.close()
            logger.info("Redis cache disconnected")

    async def get(self, key: str) -> Any | None:
        """Get a cached value by key."""
        if not self._redis:
            return None
        try:
            value = await self._redis.get(f"gem:{key}")
            if value:
                return json.loads(value)
            return None
        except Exception as e:
            logger.warning(f"Cache GET failed for {key}: {e}")
            return None

    async def set(self, key: str, value: Any, ttl: int = TTL_MEDIUM) -> bool:
        """Set a cached value with TTL."""
        if not self._redis:
            return False
        try:
            serialized = json.dumps(value, default=str)
            await self._redis.setex(f"gem:{key}", ttl, serialized)
            return True
        except Exception as e:
            logger.warning(f"Cache SET failed for {key}: {e}")
            return False

    async def delete(self, key: str) -> bool:
        """Delete a cached value."""
        if not self._redis:
            return False
        try:
            await self._redis.delete(f"gem:{key}")
            return True
        except Exception as e:
            logger.warning(f"Cache DELETE failed for {key}: {e}")
            return False

    async def invalidate_pattern(self, pattern: str) -> int:
        """Invalidate all keys matching a pattern."""
        if not self._redis:
            return 0
        try:
            keys = []
            async for key in self._redis.scan_iter(f"gem:{pattern}"):
                keys.append(key)
            if keys:
                await self._redis.delete(*keys)
            return len(keys)
        except Exception as e:
            logger.warning(f"Cache pattern invalidation failed: {e}")
            return 0

    async def check_health(self) -> str:
        """Check Redis connection health."""
        if not self._redis:
            return "disconnected"
        try:
            await self._redis.ping()
            return "connected"
        except Exception:
            return "error"

    # ---- Domain-specific cache methods ----

    async def get_dashboard_stats(self) -> dict | None:
        """Get cached dashboard statistics."""
        return await self.get("dashboard:stats")

    async def set_dashboard_stats(self, stats: dict) -> bool:
        """Cache dashboard statistics."""
        return await self.set("dashboard:stats", stats, self.TTL_SHORT)

    async def get_vendor_profile(self, vendor_id: str) -> dict | None:
        """Get cached vendor risk profile."""
        return await self.get(f"vendor:{vendor_id}")

    async def set_vendor_profile(self, vendor_id: str, profile: dict) -> bool:
        """Cache vendor risk profile."""
        return await self.set(f"vendor:{vendor_id}", profile, self.TTL_MEDIUM)

    async def get_fair_price(self, category: str) -> dict | None:
        """Get cached fair market price for a category."""
        return await self.get(f"price:{category}")

    async def set_fair_price(self, category: str, price_data: dict) -> bool:
        """Cache fair market price data."""
        return await self.set(f"price:{category}", price_data, self.TTL_LONG)
