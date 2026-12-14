import os
from pathlib import Path
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


class AppSettings(BaseModel):
    app_name: str = "UNDO – AI Personalized Healthcare Companion"
    database_url: str = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'undo_health.db').as_posix()}")
    secret_key: str = os.getenv("UNDO_SECRET_KEY", "undo-dev-secret-change-in-production-2026")
    token_expire_minutes: int = int(os.getenv("UNDO_TOKEN_EXPIRE_MINUTES", "10080"))  # 7 days
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    openai_api_key: str = os.getenv("OPENAI_API_KEY", "")
    default_llm_provider: str = os.getenv("UNDO_LLM_PROVIDER", "auto")


settings = AppSettings()
