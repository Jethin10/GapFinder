"""
GapFinder Configuration — loads settings from .env file.
"""

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # ── App ───────────────────────────────────────────────────
    app_name: str = "GapFinder"
    debug: bool = True
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # ── Database ──────────────────────────────────────────────
    database_url: str = "sqlite+aiosqlite:///./gapfinder.db"

    # ── API Keys ──────────────────────────────────────────────
    semantic_scholar_api_key: Optional[str] = None
    openalex_email: Optional[str] = "jethin@example.com" # Replace with user email for polite pool
    github_token: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    bohrium_api_key: Optional[str] = "29f3219c2a4149cb960eb6cee004ea19"
    gemini_api_key: Optional[str] = None

    # ── LLM Config ────────────────────────────────────────────
    llm_provider: str = "gemini"  # "anthropic", "openai", or "gemini"
    llm_model: str = "gemini-1.5-pro"

    # ── Analysis Defaults ─────────────────────────────────────
    default_max_papers: int = 50
    default_max_repos: int = 1000
    default_min_citations: int = 5
    default_year_start: int = 2020
    default_year_end: int = 2026
    embedding_model: str = "all-MiniLM-L6-v2"
    min_cluster_size: int = 10

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "extra": "ignore"}


settings = Settings()
