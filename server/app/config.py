from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    agnes_env: str = "development"
    database_url: str = "postgresql+psycopg://agnes:agnes@localhost:5432/agnes"
    jwt_secret: str = "development-only-change-this-secret-before-deploying"
    access_token_days: int = 14
    registration_key: str = ""
    model_base_url: str = ""
    model_api_key: str = ""
    model_name: str = ""


settings = Settings()
