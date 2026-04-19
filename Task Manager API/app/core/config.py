# ============================================================
# app/core/config.py — App-wide settings using Pydantic
# ============================================================
# Pydantic Settings reads values from environment variables
# or a .env file automatically. Great for secrets!
# ============================================================

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # App info
    APP_NAME: str = "Task Manager API"

    # Database — using SQLite for simplicity (file-based, no setup needed)
    DATABASE_URL: str = "sqlite:///./taskmanager.db"

    # JWT Settings
    # SECRET_KEY: used to sign tokens — change this in production!
    SECRET_KEY: str = "supersecretkey-change-this-in-production"
    ALGORITHM: str = "HS256"             # Hashing algorithm for JWT
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30  # Token expires in 30 minutes

    class Config:
        env_file = ".env"  # Reads from .env file if it exists


# Create a single shared instance used across the app
settings = Settings()
