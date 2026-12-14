from urllib.parse import urlencode

from datetime import datetime
from zoneinfo import ZoneInfo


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
    USER_TIMEZONE,
)
from api.database import SessionLocal
from api.integration_store import access_expired, delete_integration
from api.models import Integration

router = APIRouter()

SLACK_AUTH_URL = "https://slack.com/oauth/v2/authorize"
SLACK_TOKEN_URL = "https://slack.com/api/oauth.v2.access"
FRONTEND_INTEGRATIONS_URL = f"{FRONTEND_URL}/dashboard/integrations"
PROVIDER = "slack"


SLACK_API = "https://slack.com/api"
# Slack errors that mean "this token is dead": reconnecting is the only fix.
DEAD_TOKEN_ERRORS = {"invalid_auth", "not_authed", "token_revoked", "token_expired", "account_inactive"}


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

    if data.get("error") in DEAD_TOKEN_ERRORS:
        raise access_expired(user_id, PROVIDER, "Slack")
    if not data.get("ok"):
        raise HTTPException(status_code=502, detail=f"Slack error: {data.get('error')}")
    return data


_name_cache: dict[str, str] = {}  # Slack user ID -> name, kept while the server runs


def user_name(user_id: str, slack_user_id: str) -> str:
    """Slack user ID (like U07ABC123) -> a readable name. Cached: names rarely change."""
    if slack_user_id in _name_cache:
        return _name_cache[slack_user_id]

    data = slack_api(user_id, "users.info", user=slack_user_id)
    profile = data["user"]["profile"]
    name = profile.get("display_name") or profile.get("real_name") or slack_user_id

    _name_cache[slack_user_id] = name
    return name

def readable_time(ts: str) -> str:
    moment = datetime.fromtimestamp(float(ts), ZoneInfo(USER_TIMEZONE))
    return moment.strftime("%a %d %b %H:%M")



def my_slack_id(user_id: str) -> str:
    """The Slack user ID ("U...") of whoever this token belongs to: the user themself."""
    return slack_api(user_id, "auth.test")["user_id"]


def fetch_recent_dms(user_id: str, limit: int = 10) -> list[dict]:
    """My latest direct messages (sent and received), newest first.

    Each message says which chat it's in ("with") and whether I sent it ("from_me"),
    so a reader can tell "Ali asked me something" from "I already answered Ali".
    """
    me = my_slack_id(user_id)
    conversations = slack_api(user_id, "conversations.list", types="im", limit=20)["channels"]

    messages = []
    for conversation in conversations:
        try:
            history = slack_api(user_id, "conversations.history", channel=conversation["id"], limit=limit)
        except HTTPException:
            continue  # some DMs (like Slackbot's) can't be read with a user token: skip them
        partner = conversation.get("user")  # in a DM, "user" is the other person
        chat_with = user_name(user_id, partner) if partner else "?"
        for message in history["messages"]:
            sender = message.get("user")
            messages.append({
                "from": user_name(user_id, sender) if sender else message.get("username", "a bot"),
                "with": chat_with,
                "with_id": partner,  # the other person's Slack id, for replying
                "from_me": sender == me,
                "text": message.get("text", ""),
                "time": readable_time(message["ts"]),
                "ts": float(message["ts"]),
            })

    messages.sort(key=lambda m: m["ts"], reverse=True)
    for m in messages:
        del m["ts"]
    return messages[:limit]


def search_slack_messages(user_id: str, query: str, limit: int = 10) -> list[dict]:
    """Search my Slack (DMs and channels) with Slack's search syntax, newest first.

    query examples: "report", "from:@ali", "in:#general deadline", "is:dm".
    One Slack call total, unlike fetch_recent_dms (one call per conversation).
    """
    data = slack_api(
        user_id, "search.messages", query=query, count=limit, sort="timestamp", sort_dir="desc"
    )

    results = []
    for match in data["messages"]["matches"]:
        sender = match.get("user")
        channel = match.get("channel", {})
        is_dm = channel.get("is_im") or channel.get("is_mpim")
        results.append({
            "from": user_name(user_id, sender) if sender else match.get("username", "a bot"),
            "where": "DM" if is_dm else f"#{channel.get('name', '?')}",
            "text": match.get("text", ""),
            "time": readable_time(match["ts"]),
        })
    return results


def find_slack_user(user_id: str, name: str) -> list[dict]:
    """People in my workspace whose name contains `name` (case-insensitive). At most 5.

    Returns candidates, not one guess: if two people match ("Ali K", "Ali R"),
    the agent must ask which one instead of messaging the wrong person.
    """
    members = slack_api(user_id, "users.list", limit=200)["members"]
    wanted = name.strip().lower()

    matches = []
    for member in members:
        # Skip people who can't receive messages: removed accounts, apps, and Slackbot
        # (Slackbot reports is_bot=False, so it needs its own check).
        if member.get("deleted") or member.get("is_bot") or member["id"] == "USLACKBOT":
            continue
        profile = member.get("profile", {})
        names = [member.get("name", ""), profile.get("real_name", ""), profile.get("display_name", "")]
        if any(wanted in n.lower() for n in names if n):
            matches.append({
                "id": member["id"],
                "name": profile.get("display_name") or profile.get("real_name") or member.get("name"),
                "real_name": profile.get("real_name", ""),
            })
    return matches[:5]


def send_slack_message(user_id: str, to: str, text: str) -> dict:
    """Send `text` AS ME to a person (Slack user ID "U…") or a channel ID ("C…").

    This really posts to Slack and can't be undone. Never call it without the user's
    explicit confirmation of the exact recipient and text: the agent layer enforces that.
    """
    channel = to
    if to.startswith("U"):
        # A person: open (or reuse) our DM conversation with them to get its "D…" ID.
        channel = slack_api(user_id, "conversations.open", users=to)["channel"]["id"]

    sent = slack_api(user_id, "chat.postMessage", channel=channel, text=text)
    return {"sent": True, "to": to, "time": readable_time(sent["ts"])}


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


@router.delete("/disconnect")
def disconnect(user_id: str = Depends(get_current_user_id)):
    delete_integration(user_id, PROVIDER)
    return {"connected": False}
