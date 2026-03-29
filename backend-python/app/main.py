from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from loguru import logger
from contextlib import asynccontextmanager

from app.config import get_settings
from app.routes import agent, calendar
from app.calendar_sync import sync_all_executives

settings = get_settings()
scheduler = AsyncIOScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: start background sync scheduler. Shutdown: stop it."""
    logger.info("🚀 Starting Executive Calendar Python Agent")

    # Schedule recurring calendar sync
    scheduler.add_job(
        sync_all_executives,
        "interval",
        minutes=settings.calendar_sync_interval_minutes,
        id="calendar_sync",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(
        f"⏰ Calendar sync scheduled every {settings.calendar_sync_interval_minutes} minutes"
    )

    # Trigger an initial sync on startup (after 10 seconds)
    scheduler.add_job(
        sync_all_executives,
        "date",
        run_date=None,  # Immediate
        id="initial_sync",
        replace_existing=True,
    )

    yield

    scheduler.shutdown()
    logger.info("🛑 Scheduler stopped")


app = FastAPI(
    title="Executive Calendar Agent",
    description="AI-powered calendar sync and natural language query agent for myKaarma executive schedules",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(agent.router)
app.include_router(calendar.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "exec-calendar-python-agent"}


@app.get("/")
async def root():
    return {
        "service": "Executive Calendar Agent",
        "docs":    "/docs",
        "health":  "/health",
    }
