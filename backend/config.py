"""Environment-based application settings for local and hosted deployments."""
import logging
import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

ENVIRONMENT = os.getenv("ENVIRONMENT", "development").lower()
SECRET_KEY = os.getenv("SECRET_KEY", "")
if len(SECRET_KEY) < 32:
    if ENVIRONMENT == "production" or os.getenv("RENDER"):
        raise RuntimeError("Set a SECRET_KEY of at least 32 characters in the hosting environment.")
    SECRET_KEY = secrets.token_urlsafe(48)
    logging.getLogger("uvicorn.error").warning(
        "SECRET_KEY is not configured; using a temporary development key."
    )

ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
_raw_database_url = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'explore_india.db').as_posix()}")
# Render may provide postgres://; SQLAlchemy + psycopg 3 expects postgresql+psycopg://.
if _raw_database_url.startswith("postgres://"):
    _raw_database_url = _raw_database_url.replace("postgres://", "postgresql+psycopg://", 1)
elif _raw_database_url.startswith("postgresql://"):
    _raw_database_url = _raw_database_url.replace("postgresql://", "postgresql+psycopg://", 1)
DATABASE_URL = _raw_database_url
CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5500,http://127.0.0.1:5500,https://explore-india.vercel.app",
    ).split(",")
    if origin.strip()
]
