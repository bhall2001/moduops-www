"""FastAPI application for ModuOps Xchange API."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum

from api.config import settings
from api.routers import modules, search

app = FastAPI(
    title=settings.app_name,
    description="Read-only API for ModuOps Xchange module repository. "
    "Browse and search model railroad modules from contributors worldwide.",
    version=settings.app_version,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    openapi_tags=[
        {"name": "health", "description": "Health check endpoints"},
        {"name": "modules", "description": "Module browsing and retrieval"},
        {"name": "search", "description": "Search across modules"},
    ],
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
)

# Include routers
app.include_router(modules.router)
app.include_router(search.router)


@app.get("/", tags=["health"])
async def root():
    """API root endpoint with basic info."""
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "status": "healthy",
        "docs": "/docs",
        "openapi": "/openapi.json",
    }


@app.get("/health", tags=["health"])
async def health_check():
    """Health check endpoint for monitoring."""
    return {"status": "ok"}


# Lambda handler via Mangum
handler = Mangum(app, lifespan="off")
