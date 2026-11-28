from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="NEXUS_",
        extra="ignore",
    )

    app_name: str = "NEXUS"
    environment: str = "development"
    log_level: str = "INFO"

    # Flagsmith experimentation
    flagsmith_enabled: bool = False
    flagsmith_environment_key: str | None = None
    flagsmith_api_url: str = "http://localhost:8002/api/v1/"
    flagsmith_request_timeout_seconds: int = 10
    flagsmith_events_api_url: str = "http://localhost:8002/api/"

    # Administrative access
    admin_token: str | None = None


settings = Settings()