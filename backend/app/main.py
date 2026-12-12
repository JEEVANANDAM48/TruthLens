from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.logging import configure_logging
from app.core.rate_limit import RateLimitMiddleware


def create_app() -> FastAPI:
    """Create and configure the TruthLens FastAPI application."""
    settings = get_settings()
    configure_logging()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="TruthLens Digital Trust, Forensics & Threat Verification API",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.cors_origin_regex or None,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    app.add_middleware(
        RateLimitMiddleware,
        max_requests_per_minute=settings.rate_limit_per_minute,
    )

    @app.exception_handler(Exception)
    async def safe_unhandled_exception_handler(
        request: Request,
        exc: Exception,
    ) -> JSONResponse:
        _ = (request, exc)
        return JSONResponse(
            status_code=500,
            content={
                "error": "internal_server_error",
                "detail": "An unexpected internal error occurred.",
            },
        )

    @app.get("/", include_in_schema=False)
    async def root_status() -> dict[str, str]:
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "health": "/api/v1/health",
            "docs": "/docs",
        }

    app.include_router(api_router)
    return app


app = create_app()
