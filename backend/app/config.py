from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Northstar Credit API"
    app_env: str = "development"
    database_url: str = "sqlite:///./credit_analysis.db"
    cors_origins: str = "http://localhost:5173"
    seed_demo_data: bool = True
    gcp_project_id: str | None = None
    gcs_document_bucket: str | None = None
    pubsub_underwriting_topic: str | None = None

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()

