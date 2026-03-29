from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Google Service Account
    google_service_account_key_path: str = "/app/secrets/service-account-key.json"
    google_delegated_account: str = "ujj.nath@mykaarma.com"

    # Anthropic
    anthropic_api_key: str

    # Database
    database_url: str = "postgresql://execapp:localdevpass@postgres:5432/exec_calendar"

    # Spring Boot API URL
    spring_api_url: str = "http://spring-api:8080"

    # Calendar sync config
    calendar_sync_interval_minutes: int = 30
    calendar_sync_months_ahead: int = 3

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()
