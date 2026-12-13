"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    """Runtime settings for the Daily Brew backend API."""

    app_name: str = "Daily Brew Platform API"
    app_version: str = "0.1.0"
    service_name: str = "daily-brew-api"
    environment: str = "development"
    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Data & evaluation paths
    kb_dir: Path = REPO_ROOT / "data" / "kb"
    eval_questions_path: Path = BACKEND_DIR / "evals" / "questions.json"
    eval_results_path: Path = BACKEND_DIR / "evals" / "results" / "latest_eval.json"
    orders_csv_path: Path = REPO_ROOT / "data" / "orders.csv"
    supplied_orders_csv_path: Path = REPO_ROOT / "data" / "supplied" / "orders.csv"
    tickets_csv_path: Path = REPO_ROOT / "data" / "tickets.csv"
    shipment_events_csv_path: Path = REPO_ROOT / "data" / "generated" / "shipment_events.csv"

    # LLM configuration
    llm_provider: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    groq_api_key: str = ""
    groq_model: str = "llama-3.1-8b-instant"
    llm_timeout_seconds: float = 30.0
    llm_temperature: float = 0.2

    # Pricing metadata (optional; used by evaluation script)
    llm_input_price_per_m_usd: float | None = None
    llm_output_price_per_m_usd: float | None = None
    usd_to_inr: float = 85.0
    llm_pricing_source: str = ""
    llm_pricing_date: str = ""

    model_config = SettingsConfigDict(
        env_file=("../.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("llm_input_price_per_m_usd", "llm_output_price_per_m_usd", mode="before")
    @classmethod
    def _empty_string_to_none(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins cleanly."""
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def active_model(self) -> str:
        """Return the model name configured for the selected provider."""
        provider = self.llm_provider.strip().lower()
        if provider == "groq":
            return self.groq_model
        return self.gemini_model

    @property
    def has_valid_api_key(self) -> bool:
        """Check whether the active provider has a non-placeholder API key."""
        provider = self.llm_provider.strip().lower()
        raw_key = self.groq_api_key if provider == "groq" else self.gemini_api_key
        cleaned = raw_key.strip()
        if not cleaned:
            return False
        placeholders = {"your_gemini_api_key_here", "your_groq_api_key_here"}
        return cleaned.lower() not in placeholders


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
