"""Configuration settings for the API."""

import os
from functools import lru_cache


class Settings:
    """Application settings."""

    app_name: str = "ModuOps Xchange API"
    app_version: str = "1.0.0"
    debug: bool = os.getenv("DEBUG", "false").lower() == "true"

    # CORS settings
    allowed_origins: list[str] = [
        "https://moduops.com",
        "https://www.moduops.com",
        "https://dev.moduops.com",
        "http://localhost:3000",
    ]

    # Data source - path to cloned xchange repo data
    data_path: str = os.getenv("XCHANGE_DATA_PATH", "data")


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()
