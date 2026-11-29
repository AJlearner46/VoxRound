from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    groq_api_key: str = ""
    gemini_api_key: str = ""
    ollama_base_url: str = "http://localhost:11434/v1"
    cors_origins: str = "http://localhost:3000"
    db_path: str = "mockloop.db"

    # ---- auth (secrets come from the environment only) ----
    jwt_secret: str = ""                 # REQUIRED: `python -c "import secrets;print(secrets.token_urlsafe(48))"`
    access_ttl_minutes: int = 15
    refresh_ttl_days: int = 30
    refresh_grace_seconds: int = 5       # a just-rotated token reused within this window is rejected, not treated as theft
    cookie_secure: bool = True           # Chrome accepts Secure cookies on http://localhost; set false only for Safari dev
    cookie_samesite: str = "lax"
    frontend_url: str = "http://localhost:3000"
    rate_limit_enabled: bool = True

    # ---- credits ----
    signup_credits: int = 30


settings = Settings()
