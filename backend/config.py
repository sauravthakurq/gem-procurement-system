"""
GeM Procurement System - Application Configuration
Centralized settings using Pydantic v2 Settings management.
Supports Groq multi-key rotation + Ollama fallback.
"""

from functools import lru_cache
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # --- Application ---
    app_name: str = "GeM Procurement System"
    app_env: str = "development"
    app_debug: bool = True
    app_secret_key: str = "change-this-in-production"
    use_sqlite: bool = True

    # --- PostgreSQL ---
    postgres_host: str = "localhost"
    postgres_port: int = 5432
    postgres_db: str = "gem_procurement"
    postgres_user: str = "gem_admin"
    postgres_password: str = "secure_password_change_me"

    # --- Redis ---
    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_password: str = ""
    redis_db: int = 0

    # --- Groq (Primary AI) ---
    # Multiple API keys separated by commas. Labels separated by commas.
    groq_api_keys: str = ""
    groq_api_key_labels: str = ""
    groq_model: str = "llama-3.1-8b-instant"

    # --- Ollama (Fallback AI) ---
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1:8b"

    # --- Gemini (Legacy — kept for vision) ---
    gemini_api_key: Optional[str] = None
    gemini_model: str = "gemini-2.0-flash"

    # --- Telegram ---
    telegram_bot_token: Optional[str] = None
    telegram_webhook_url: Optional[str] = None

    # --- WhatsApp ---
    whatsapp_api_url: str = "https://graph.facebook.com/v18.0"
    whatsapp_phone_number_id: Optional[str] = None
    whatsapp_access_token: Optional[str] = None
    whatsapp_verify_token: Optional[str] = None

    # --- CORS ---
    cors_origins: str = "http://localhost:3000,http://localhost:8000"

    @property
    def groq_api_keys_list(self) -> list[dict[str, str]]:
        """
        Parse comma-separated Groq API keys and labels into a list of dicts.
        
        Format:
            GROQ_API_KEYS=key1,key2,key3
            GROQ_API_KEY_LABELS=Label1,Label2,Label3
        
        Returns:
            [{"key": "key1", "label": "Label1"}, ...]
        """
        keys = [k.strip() for k in self.groq_api_keys.split(",") if k.strip()]
        labels = [l.strip() for l in self.groq_api_key_labels.split(",") if l.strip()]

        # Pad labels if fewer than keys
        while len(labels) < len(keys):
            labels.append(f"Key_{len(labels) + 1}")

        return [{"key": k, "label": l} for k, l in zip(keys, labels)]

    @property
    def database_url(self) -> str:
        """Construct async PostgreSQL connection URL."""
        return (
            f"postgresql+asyncpg://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @property
    def database_url_sync(self) -> str:
        """Construct sync PostgreSQL connection URL (for Alembic)."""
        return (
            f"postgresql+psycopg2://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @property
    def redis_url(self) -> str:
        """Construct Redis connection URL."""
        password_part = f":{self.redis_password}@" if self.redis_password else ""
        return f"redis://{password_part}{self.redis_host}:{self.redis_port}/{self.redis_db}"

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse CORS origins string into list."""
        return [origin.strip() for origin in self.cors_origins.split(",")]


@lru_cache()
def get_settings() -> Settings:
    """Cached settings singleton to avoid re-reading env on every request."""
    return Settings()
