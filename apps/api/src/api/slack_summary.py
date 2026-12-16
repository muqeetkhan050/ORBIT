"""The Slack page: "Needs your reply" + recent chats, and sending a reply."""

import time
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from api.auth import get_current_user_id
from api.llm import model
from api.slack import fetch_recent_dms, send_slack_message
from api.tracing import trace_config

router = APIRouter()

CACHE_SECONDS = 10 * 60
_cache: dict[str, tuple[float, dict]] = {}  # user_id -> (time built, response)


class NeedsReply(BaseModel):
    chat: int = Field(description="The chat number from the list, copied exactly")
    asked: str = Field(description="One sentence: what they asked for or are waiting on")
    urgency: Literal["high", "medium", "low"]
    suggested_reply: str = Field(
        description="A short, natural reply the user could send, in their voice. No placeholders like [Name]."
    )


class SlackDigest(BaseModel):
    summary: str = Field(description="1-2 sentences: what's going on in the user's Slack DMs. Plain language.")
    needs_reply: list[NeedsReply] = Field(description="ONLY chats where someone is waiting on the user. Empty if none.")


def group_chats(dms: list[dict]) -> list[dict]:
    """Newest-first DMs -> one entry per chat, newest chat first, messages oldest-first."""
    chats: dict[str, dict] = {}
    for m in dms:
        chat = chats.setdefault(m["with_id"], {"with": m["with"], "with_id": m["with_id"], "messages": []})
        chat["messages"].append(m)
    for chat in chats.values():
        chat["messages"].reverse()
    return list(chats.values())


def format_chats(chats: list[dict]) -> str:
    blocks = []
    for number, chat in enumerate(chats, start=1):
        lines = [f"Chat {number}, with {chat['with']}:"]
        for m in chat["messages"]:
            who = "the user" if m["from_me"] else m["from"]
            lines.append(f"  [{m['time']}] {who}: {m['text']}")
        blocks.append("\n".join(lines))
    return "\n\n".join(blocks)


DIGEST_INSTRUCTIONS = """You help the user keep up with their Slack direct messages.

{chats}

Rules:
- needs_reply: only chats where another person asked the user something, requested something,
  or is clearly waiting on them, and the user hasn't answered that yet.
  Skip greetings, thanks, FYIs and bots.
- suggested_reply: short and natural, as the user would write it. Don't promise things that
  aren't implied by the conversation.
- Never invent facts that are not in the chats above."""


def recent_overview(chats: list[dict]) -> list[dict]:
    """Pure code: one row per chat with its latest message, for the 'Recent chats' list."""
    rows = []
    for chat in chats:
        last = chat["messages"][-1]
        rows.append({"with": chat["with"], "last_from_me": last["from_me"], "text": last["text"], "time": last["time"]})
    return rows


def build_summary(user_id: str) -> dict:
    chats = [c for c in group_chats(fetch_recent_dms(user_id, limit=40)) if c["with_id"]]
    response = {"summary": "", "needs_reply": [], "recent": recent_overview(chats), "ai_error": None}

    if not any(not m["from_me"] for c in chats for m in c["messages"]):
        # Nobody else has written: nothing can need a reply, so don't spend a Gemini call.
        response["summary"] = "No messages from other people in your recent DMs."
        return response

    try:
        digest = model.with_structured_output(SlackDigest).invoke(
            DIGEST_INSTRUCTIONS.format(chats=format_chats(chats)),
            config=trace_config("slack-digest", user_id=user_id),
        )
    except Exception as error:
        print(f"slack digest failed: {error!r}")
        response["ai_error"] = "The AI is busy right now, so 'Needs your reply' isn't available. Try Refresh soon."
        return response

    response["summary"] = digest.summary
    seen = set()
    for item in digest.needs_reply:
        if not 1 <= item.chat <= len(chats) or item.chat in seen:
            continue  # a chat number the AI made up, or a duplicate
        chat = chats[item.chat - 1]
        if chat["messages"][-1]["from_me"]:
            continue  # the user already sent the last message in this chat
        seen.add(item.chat)
        response["needs_reply"].append({
            "with": chat["with"],
            "with_id": chat["with_id"],  # from Slack, never from the AI
            "time": chat["messages"][-1]["time"],
            "asked": item.asked,
            "urgency": item.urgency,
            "suggested_reply": item.suggested_reply,
        })
    return response


@router.get("/summary")
def get_summary(refresh: bool = False, user_id: str = Depends(get_current_user_id)):
    cached = _cache.get(user_id)
    if cached and not refresh and time.time() - cached[0] < CACHE_SECONDS:
        return cached[1]

    response = build_summary(user_id)
    if response["ai_error"] is None:
        _cache[user_id] = (time.time(), response)
    return response


class ReplyRequest(BaseModel):
    to: str = Field(pattern=r"^U[A-Z0-9]+$")
    text: str = Field(min_length=1, max_length=4000)


@router.post("/reply")
def reply(body: ReplyRequest, user_id: str = Depends(get_current_user_id)):
    """Send a DM as the user. Only called when they click Send after seeing the text."""
    result = send_slack_message(user_id, body.to, body.text.strip())
    _cache.pop(user_id, None)  # that chat no longer needs a reply
    return result
