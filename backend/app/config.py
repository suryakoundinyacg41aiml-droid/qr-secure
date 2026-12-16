from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    app_name: str = "QR Secure API"
    app_version: str = "0.3.0"
    api_prefix: str = "/api/v1"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    rate_limit_analyze: str = "30/minute"
    rate_limit_history: str = "30/minute"
    # Must stay True in production: unknown links are never labelled low risk
    # unless at least one threat-intelligence source answered.
    require_intel_for_low_risk: bool = True

    enable_tls_check: bool = True

    feeds_dir: str = str(BASE_DIR / "data" / "feeds")
    feed_auto_update: bool = True
    feed_refresh_hours: int = 6
    abusech_auth_key: str = ""  # optional: enables URLhaus
    urlhaus_export_url: str = "https://urlhaus-api.abuse.ch/v2/files/exports/{key}/urls_recent.txt"
    safe_browsing_api_key: str = ""  # optional: enables Google Safe Browsing

    database_path: str = str(BASE_DIR / "data" / "qrsecure.db")
    history_retention_days: int = 30
    history_max_per_device: int = 200

    model_config = SettingsConfigDict(env_file=".env", env_prefix="QRS_")


settings = Settings()