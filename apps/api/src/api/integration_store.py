"""Removing a saved connection (Gmail, Calendar, Slack).

Two reasons to remove one:
1. The user clicks Disconnect.
2. The provider says the saved token is dead (Google "invalid_grant", Slack
   "token_revoked"). Keeping a dead token makes /status say "Connected" while
   every request fails, so the user never sees a Connect button to fix it.
"""

from fastapi import HTTPException

from api.database import SessionLocal
from api.models import Integration
from api.today_cache import clear as clear_today_cache


def delete_integration(user_id: str, provider: str) -> bool:
    """Delete this user's token row for `provider`. True if there was one."""
    db = SessionLocal()
    try:
        deleted = db.query(Integration).filter_by(user_id=user_id, provider=provider).delete()
        db.commit()
    finally:
        db.close()
    clear_today_cache(user_id)  # the dashboard's saved copy still shows the old data
    return deleted > 0


def access_expired(user_id: str, provider: str, app_name: str) -> HTTPException:
    """Forget a dead token and build the error to raise.

    401 = "not connected": callers that already handle "not connected"
    (like the Today page) keep working, and /status now tells the truth.
    """
    delete_integration(user_id, provider)
    return HTTPException(
        status_code=401,
        detail=f"Your {app_name} access expired. Reconnect {app_name} on the Integrations page.",
    )
