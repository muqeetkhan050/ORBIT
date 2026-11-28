from urllib.parse import urlencode
import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import RedirectResponse

from api.config import create_oauth_state,get_current_user_id,read_oauth_state

from api.config import (
    FRONTEND_URL,
    SLACK_CLIENT_ID,
    SLACK_CLIENT_SECRET,
    SLACK_REDIRECT_URI,
    SLACK_USER_SCOPES,
)


from api.database import SessionLocal
from api.models import Integration

router=APIRouter()