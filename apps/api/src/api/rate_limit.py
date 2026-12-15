"""Per-user rate limits, kept in memory.

Memory is fine while there is one API server: a restart only resets the counts.
With several servers, the counts would need a shared store like Redis.
"""

import time
from collections import defaultdict, deque

from fastapi import Depends, HTTPException

from api.auth import get_current_user_id


def rate_limit(max_calls: int, per_seconds: int):
    """Makes a dependency: each user may call the endpoint max_calls times per window."""
    calls: dict[str, deque] = defaultdict(deque)  # user_id -> times of recent calls

    def check(user_id: str = Depends(get_current_user_id)) -> str:
        now = time.monotonic()
        recent = calls[user_id]
        while recent and now - recent[0] > per_seconds:
            recent.popleft()  # forget calls older than the window
        if len(recent) >= max_calls:
            wait = int(per_seconds - (now - recent[0])) + 1
            raise HTTPException(
                status_code=429,
                detail=f"You're sending messages too fast. Try again in {wait} seconds.",
                headers={"Retry-After": str(wait)},
            )
        recent.append(now)
        return user_id

    check.calls = calls  # so tests can reset the counts
    return check
