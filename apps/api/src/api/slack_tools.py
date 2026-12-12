from langchain_core.runnables import RunnableConfig
from langchain_core.tools import tool
from langgraph.types import interrupt

from api.slack import (
    fetch_recent_dms,
    find_slack_user,
    search_slack_messages,
    send_slack_message,
    user_name,
)


def _me(config: RunnableConfig) -> str:
    """The logged-in user's Orbit id. Set by the server from the login token, never by the AI."""
    return config["configurable"]["user_id"]


@tool
def recent_slack_dms_tool(config: RunnableConfig, limit: int = 10) -> list[dict]:
    """The user's latest Slack direct messages (sent and received), newest first.
    Each item has: from, with (who the chat is with), from_me (true if the user sent it), text, time.
    Use for "what's new on Slack", "my last Slack message", "did anyone DM me".
    """
    return fetch_recent_dms(_me(config), limit=limit)


@tool
def search_slack_tool(query: str, config: RunnableConfig, limit: int = 10) -> list[dict]:
    """Search the user's Slack messages in DMs and channels, newest first.
    Each item has: from, where ("DM" or "#channel"), text, time.
    `query` uses Slack search syntax: plain words ("report"), "from:@name", "in:#channel", "is:dm".
    Use for questions about a topic or a person ("what did Ali say about the report?").
    """
    return search_slack_messages(_me(config), query, limit=limit)


@tool
def find_slack_user_tool(name: str, config: RunnableConfig) -> list[dict]:
    """Find people in the user's Slack workspace by (part of) their name.
    Returns up to 5 matches, each with: id ("U..."), name, real_name.
    Always use this to get someone's id before sending them a message.
    If several people match, ask the user which one they mean. Never guess.
    """
    return find_slack_user(_me(config), name)


@tool
def send_slack_message_tool(to_user_id: str, text: str, config: RunnableConfig) -> str:
    """Send a Slack direct message AS THE USER to one person.
    `to_user_id` must be an id ("U...") returned by find_slack_user_tool, never invented.
    Write the text in the user's voice, short and natural.
    The user sees the exact message and must approve it before anything is sent.
    """
    if not to_user_id.startswith("U"):
        return "to_user_id must be a person's id from find_slack_user_tool (it starts with U)."

    me = _me(config)
    # The name shown for approval comes from Slack, not from the AI: the user must see
    # who will REALLY receive this, even if the AI got confused.
    recipient = user_name(me, to_user_id)

    decision = interrupt({
        "action": "send_slack_message",
        "params": {"to": to_user_id, "text": text},
        "message": f"I'll send this Slack message to {recipient}:\n\n{text}\n\nSend it?",
    })
    if decision != "approve":
        return "The user did not approve this message. Do not send it."

    result = send_slack_message(me, to_user_id, text)
    return f"Sent to {recipient} at {result['time']}."
