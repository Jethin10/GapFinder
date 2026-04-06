"""
Aara FastAPI application entry point.
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from loguru import logger

from app.api.routes import router
from app.config import settings
from app.models.database import init_db


FRONTEND_DIST_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    logger.info("Starting Aara API...")
    await init_db()
    logger.info("Database initialized")
    yield
    logger.info("Shutting down Aara API")


app = FastAPI(
    title=settings.app_name,
    description="AI-powered Research Gap Discovery Engine",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api/v1")


@app.get("/")
async def root():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)

    return {
        "app": settings.app_name,
        "version": "0.1.0",
        "docs": "/docs",
    }


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "app": settings.app_name,
    }


@app.get("/{full_path:path}")
async def serve_frontend(full_path: str):
    if full_path.startswith(("api/", "docs", "openapi.json", "redoc", "health")):
        raise HTTPException(status_code=404, detail="Not found")

    if not FRONTEND_DIST_DIR.exists():
        raise HTTPException(status_code=404, detail="Frontend build not found")

    dist_root = FRONTEND_DIST_DIR.resolve()
    requested_file = (dist_root / full_path).resolve()
    index_file = dist_root / "index.html"

    if requested_file.is_file() and requested_file.is_relative_to(dist_root):
        return FileResponse(requested_file)

    return FileResponse(index_file)
