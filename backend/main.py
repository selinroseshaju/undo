from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from database import Base, engine, SessionLocal
from services.seed_demo import ensure_demo_users_seeded
from routers import (
    auth,
    profile,
    diagnosis,
    exercises,
    food,
    routine,
    reminders,
    assistant,
    history,
    demo,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        ensure_demo_users_seeded(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="UNDO – Personalized AI Healthcare & Lifestyle Companion Backend",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(diagnosis.router)
app.include_router(exercises.router)
app.include_router(food.router)
app.include_router(routine.router)
app.include_router(reminders.router)
app.include_router(assistant.router)
app.include_router(history.router)
app.include_router(demo.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": settings.app_name,
        "database_backend": "postgresql" if "postgres" in settings.database_url else "sqlite_local",
        "has_env_gemini": bool(settings.gemini_api_key),
        "has_env_openai": bool(settings.openai_api_key),
    }
