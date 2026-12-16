from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "QR Secure API"
    app_version: str = "0.2.0"
    api_prefix: str = "/api/v1"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    rate_limit_analyze: str = "30/minute"
    # Must stay True in production: unknown links are never labelled low risk
    # unless at least one threat-intelligence source answered.
    require_intel_for_low_risk: bool = True

    model_config = SettingsConfigDict(env_file=".env", env_prefix="QRS_")


settings = Settings()