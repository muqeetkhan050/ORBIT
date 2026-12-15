from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from api.auth import get_current_user_id
from api.config import FRONTEND_URL
from api.database import engine
from api.gmail import router as gmail_router

from api.google_oauth import router as google_oauth_router
from api.agent import router as agent_router
from api.today import router as today_router
from api.tasks import router as tasks_router
from api.slack import router as slack_router
from api.slack_summary import router as slack_summary_router

from api.config import IS_PRODUCTION

app = FastAPI(
    docs_url=None if IS_PRODUCTION else "/docs",
    redoc_url=None if IS_PRODUCTION else "/redoc",
    openapi_url=None if IS_PRODUCTION else "/openapi.json",
)
    


app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    google_oauth_router,
    prefix="/api/v1/integrations/google",
)


@app.get("/")
def health_check():
    return {"status": "ok"}


@app.get("/health")
def health():
    """Deep health check for the hosting platform.

    "/" only proves the Python process is running. This also proves the database
    answers, so a new version that starts but can't reach Postgres counts as
    unhealthy, and the host keeps the old version running instead of switching.
    """
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        # 503 = "service unavailable": the signal hosts use to stop sending traffic here.
        # No error details in the response: they could reveal internals to the public.
        return JSONResponse(status_code=503, content={"status": "error", "database": "unreachable"})
    return {"status": "ok", "database": "ok"}


@app.get("/api/v1/me")
def me(user_id: str = Depends(get_current_user_id)):
    """Returns the logged-in user's id. Used to check that login tokens work."""
    return {"user_id": user_id}


app.include_router(
    gmail_router,
    prefix="/api/v1/integrations/gmail",
)

app.include_router(
    agent_router,
    prefix="/api/v1/agent",
)

app.include_router(
    today_router,
    prefix="/api/v1/today",
)

app.include_router(
    tasks_router,
    prefix="/api/v1/tasks",
)

app.include_router(
    slack_router,
    prefix="/api/v1/integrations/slack",
)

app.include_router(
    slack_summary_router,
    prefix="/api/v1/integrations/slack",
)

