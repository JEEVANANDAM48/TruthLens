from fastapi import APIRouter

from app.api.v1 import analyze, feedback, health, history, jobs, profile, reports

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(analyze.router)
api_router.include_router(jobs.router)
api_router.include_router(reports.router)
api_router.include_router(history.router)
api_router.include_router(feedback.router)
api_router.include_router(profile.router)
