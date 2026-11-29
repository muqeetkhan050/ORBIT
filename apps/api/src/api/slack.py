from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import RedirectResponse

from api.auth import create_oauth_state, get_current_user_id, read_oauth_state
from api.config import (
    FRONTEND_URL,
    SLACK_CLIENT_ID,
    SLACK_CLIENT_SECRET,
    SLACK_REDIRECT_URI,
    SLACK_USER_SCOPES,
)
from api.database import SessionLocal
from api.models import Integration

router = APIRouter()

SLACK_AUTH_URL = "https://slack.com/oauth/v2/authorize"
SLACK_TOKEN_URL = "https://slack.com/api/oauth.v2.access"
FRONTEND_INTEGRATIONS_URL = f"{FRONTEND_URL}/dashboard/integrations"
PROVIDER = "slack"


SLACK_API = "https://slack.com/api"


def slack_api(user_id: str, method: str, **params) -> dict:
    integration = load_slack_integration(user_id)
    if integration is None:
        raise HTTPException(status_code=401, detail="Slack not connected")

    response = httpx.post(
        f"{SLACK_API}/{method}",
        headers={"Authorization": f"Bearer {integration.access_token}"},
        data=params,
    )
    data = response.json()

    if not data.get("ok"):
        raise HTTPException(status_code=502, detail=f"Slack error: {data.get('error')}")
    return data


def save_slack_token(user_id: str, access_token: str, team_id: str, team_name: str):
    # One row per (user, provider): update it if it exists, otherwise create it.
    db = SessionLocal()
    try:
        integration = db.query(Integration).filter_by(user_id=user_id, provider=PROVIDER).first()
        if integration:
            integration.access_token = access_token
            integration.team_id = team_id
            integration.team_name = team_name
        else:
            db.add(
                Integration(
                    user_id=user_id,
                    provider=PROVIDER,
                    access_token=access_token,
                    team_id=team_id,
                    team_name=team_name,
                )
            )
        db.commit()
    finally:
        db.close()  # runs even if commit fails, so connections never leak


def load_slack_integration(user_id: str) -> Integration | None:
    db = SessionLocal()
    try:
        return db.query(Integration).filter_by(user_id=user_id, provider=PROVIDER).first()
    finally:
        db.close()


@router.get("/connect")
def connect(user_id: str = Depends(get_current_user_id)):
    params = {
        "client_id": SLACK_CLIENT_ID,
        # user_scope (not scope) = act as the user -> we get a user token (xoxp-...).
        # Slack wants commas, Google wanted spaces.
        "user_scope": ",".join(SLACK_USER_SCOPES),
        "redirect_uri": SLACK_REDIRECT_URI,
        "state": create_oauth_state(user_id, PROVIDER),
    }
    return {"url": f"{SLACK_AUTH_URL}?{urlencode(params)}"}


@router.get("/callback")
def callback(state: str, code: str | None = None, error: str | None = None):
    # User clicked "Cancel" on Slack's page: Slack sends ?error=access_denied, no code.
    if error or not code:
        return RedirectResponse(f"{FRONTEND_INTEGRATIONS_URL}?slack=cancelled")

    user_id = read_oauth_state(state, PROVIDER)

    response = httpx.post(
        SLACK_TOKEN_URL,
        data={
            "client_id": SLACK_CLIENT_ID,
            "client_secret": SLACK_CLIENT_SECRET,
            "code": code,
            "redirect_uri": SLACK_REDIRECT_URI,
        },
    )
    data = response.json()

    # Slack returns HTTP 200 even on failure; the real result is in "ok".
    if not data.get("ok"):
        raise HTTPException(status_code=400, detail=f"Slack error: {data.get('error')}")

    save_slack_token(
        user_id,
        access_token=data["authed_user"]["access_token"],  # the user token lives here
        team_id=data["team"]["id"],
        team_name=data["team"]["name"],
    )
    return RedirectResponse(f"{FRONTEND_INTEGRATIONS_URL}?slack=connected")


@router.get("/status")
def status(user_id: str = Depends(get_current_user_id)):
    integration = load_slack_integration(user_id)
    return {
        "connected": integration is not None,
        "workspace": integration.team_name if integration else None,
    }
