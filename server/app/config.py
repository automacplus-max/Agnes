from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    agnes_env: str = "development"
    database_url: str = "postgresql+psycopg://agnes:agnes@localhost:5432/agnes"


settings = Settings()
