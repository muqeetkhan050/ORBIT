"""In-memory cache for the Today dashboard.

Its own module so the connect callbacks (gmail.py, google_oauth.py) can clear it.
They can't import today.py: today.py already imports them, so that would be a
circular import.
"""

CACHE_SECONDS = 30 * 60

# user_id -> (time built, response)
cache: dict[str, tuple[float, dict]] = {}


def clear(user_id: str) -> None:
    """Forget this user's saved brief, so the next visit builds a fresh one."""
    cache.pop(user_id, None)
