from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Vetri Tamil Nadu & Makkal Arangam API"
    api_prefix: str = "/api/v1"
    debug: bool = True
    database_url: str = f"sqlite:///{Path(__file__).resolve().parents[2] / 'data' / 'vetri_tn.db'}"
    jwt_secret: str = "vetri-tn-local-dev-secret-change-in-prod"
    kyc_salt: str = "vetri-tn-kyc-salt-2026"
    token_ttl_hours: int = 24
    allow_demo_role_switch: bool = True
    ai_provider: str = "deterministic"  # deterministic | gemini | openai | ollama
    gemini_api_key: str | None = None
    ai_monthly_token_cap: int = 5_000_000
    archive_after_days: int = 365
    tier1_signatures: int = 10_000
    tier2_signatures: int = 500_000


settings = Settings()
