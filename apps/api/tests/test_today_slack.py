"""Slack in the Today brief: no real Slack, Google or Gemini calls."""

from fastapi import HTTPException

from api import slack, today
from tests.conftest import TEST_USER

ME, ALI = "U_ME", "U_ALI"


def fake_slack_api(user_id, method, **params):
    """Pretends to be Slack: one DM chat with Ali, where Ali asked and the user answered."""
    if method == "auth.test":
        return {"user_id": ME}
    if method == "conversations.list":
        return {"channels": [{"id": "D1", "user": ALI}]}
    if method == "conversations.history":
        return {"messages": [
            {"user": ME, "text": "Sending it tonight", "ts": "1700000100"},
            {"user": ALI, "text": "Can you send the report?", "ts": "1700000000"},
        ]}
    raise AssertionError(f"unexpected Slack call {method}")


def test_dms_say_which_chat_and_who_sent_them(monkeypatch):
    monkeypatch.setattr(slack, "slack_api", fake_slack_api)
    monkeypatch.setattr(slack, "user_name", lambda user_id, slack_id: {ME: "Me", ALI: "Ali"}[slack_id])

    dms = slack.fetch_recent_dms(TEST_USER)

    assert [(m["from"], m["with"], m["from_me"]) for m in dms] == [
        ("Me", "Ali", True),  # newest first: the user's reply
        ("Ali", "Ali", False),
    ]
    assert "ts" not in dms[0]  # only used for sorting


def test_format_slack_marks_the_users_own_messages():
    text = today.format_slack([
        {"time": "Mon 10:00", "with": "Ali", "from": "Muqeet", "from_me": True, "text": "done"},
        {"time": "Mon 09:00", "with": "Ali", "from": "Ali", "from_me": False, "text": "report?"},
    ])
    assert "from: the user | done" in text
    assert "from: Ali | report?" in text


def test_slack_not_connected_means_none(monkeypatch):
    def not_connected(user_id, limit):
        raise HTTPException(status_code=401, detail="Slack not connected")

    monkeypatch.setattr(today, "fetch_recent_dms", not_connected)
    assert today.gather_slack(TEST_USER) is None


def test_slack_down_does_not_break_the_brief(monkeypatch):
    def slack_down(user_id, limit):
        raise HTTPException(status_code=502, detail="Slack error: ratelimited")

    monkeypatch.setattr(today, "fetch_recent_dms", slack_down)
    assert today.gather_slack(TEST_USER) is None  # brief still builds from Gmail/Calendar


def test_slack_priority_needs_no_email_id():
    p = today.Priority(title="Ali needs the report", why="He asked", action="Reply", urgency="high", source="slack")
    assert p.email_id is None
