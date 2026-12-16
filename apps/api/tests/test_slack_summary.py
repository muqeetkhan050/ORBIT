"""The Slack page: no real Slack or Gemini calls.

FakeModel stands in for Gemini: it returns whatever SlackDigest we tell it to,
so we can test what OUR code does with good and bad AI answers.
"""

import pytest

from api import slack_summary
from tests.conftest import TEST_USER


def dm(with_, with_id, from_me, text, time="Mon 09:00"):
    return {"with": with_, "with_id": with_id, "from": "Me" if from_me else with_,
            "from_me": from_me, "text": text, "time": time}


# Newest first, like fetch_recent_dms: Ali was already answered, Sara is waiting.
DMS = [
    dm("Ali", "U1", True, "sending tonight", "Mon 10:00"),
    dm("Sara", "U2", False, "lunch tomorrow?", "Mon 09:30"),
    dm("Ali", "U1", False, "can you send the report?", "Mon 09:00"),
]


class FakeModel:
    def __init__(self, digest=None, error=None):
        self.digest, self.error, self.prompts = digest, error, []

    def with_structured_output(self, schema):
        return self

    def invoke(self, prompt, config=None):
        self.prompts.append(prompt)
        if self.error:
            raise self.error
        return self.digest


def item(chat, asked="?"):
    return slack_summary.NeedsReply(chat=chat, asked=asked, urgency="medium", suggested_reply="Sure!")


@pytest.fixture(autouse=True)
def fresh(monkeypatch):
    slack_summary._cache.clear()
    monkeypatch.setattr(slack_summary, "fetch_recent_dms", lambda user_id, limit: DMS)


def test_groups_chats_newest_first_and_reads_in_order():
    chats = slack_summary.group_chats(DMS)
    assert [c["with"] for c in chats] == ["Ali", "Sara"]
    assert [m["text"] for m in chats[0]["messages"]] == ["can you send the report?", "sending tonight"]


def test_prompt_labels_the_users_own_messages():
    text = slack_summary.format_chats(slack_summary.group_chats(DMS))
    assert "Chat 1, with Ali:" in text
    assert "the user: sending tonight" in text


def test_code_filters_bad_ai_answers(monkeypatch):
    # Gemini picks: Sara (right), Ali (already answered), chat 9 (made up), Sara again (duplicate).
    digest = slack_summary.SlackDigest(summary="s", needs_reply=[item(2, "lunch"), item(1), item(9), item(2)])
    monkeypatch.setattr(slack_summary, "model", FakeModel(digest))

    result = slack_summary.build_summary(TEST_USER)

    assert [(r["with"], r["with_id"]) for r in result["needs_reply"]] == [("Sara", "U2")]
    assert [r["with"] for r in result["recent"]] == ["Ali", "Sara"]


def test_no_ai_call_when_nobody_else_wrote(monkeypatch):
    monkeypatch.setattr(slack_summary, "fetch_recent_dms", lambda user_id, limit: [dm("Ali", "U1", True, "hi")])
    fake = FakeModel()
    monkeypatch.setattr(slack_summary, "model", fake)

    result = slack_summary.build_summary(TEST_USER)

    assert fake.prompts == []  # Gemini was never called
    assert result["needs_reply"] == []


def test_ai_failure_still_shows_recent_chats(monkeypatch):
    monkeypatch.setattr(slack_summary, "model", FakeModel(error=RuntimeError("503 UNAVAILABLE")))

    result = slack_summary.build_summary(TEST_USER)

    assert result["ai_error"]
    assert len(result["recent"]) == 2


def test_summary_is_cached_unless_refresh(monkeypatch, client, login_as):
    fake = FakeModel(slack_summary.SlackDigest(summary="s", needs_reply=[]))
    monkeypatch.setattr(slack_summary, "model", fake)
    login_as(TEST_USER)

    client.get("/api/v1/integrations/slack/summary")
    client.get("/api/v1/integrations/slack/summary")
    assert len(fake.prompts) == 1  # second visit came from the cache
    client.get("/api/v1/integrations/slack/summary?refresh=true")
    assert len(fake.prompts) == 2


def test_reply_sends_to_the_given_person(monkeypatch, client, login_as):
    sent = []
    monkeypatch.setattr(slack_summary, "send_slack_message",
                        lambda user_id, to, text: sent.append((user_id, to, text)) or {"sent": True})
    login_as(TEST_USER)

    response = client.post("/api/v1/integrations/slack/reply", json={"to": "U2", "text": "  Sure!  "})

    assert response.status_code == 200
    assert sent == [(TEST_USER, "U2", "Sure!")]


@pytest.mark.parametrize("body", [
    {"to": "C123", "text": "hi"},     # a channel, not a person
    {"to": "U2; drop", "text": "hi"}, # not an id at all
    {"to": "U2", "text": ""},         # nothing to send
])
def test_reply_rejects_bad_input(monkeypatch, client, login_as, body):
    monkeypatch.setattr(slack_summary, "send_slack_message", lambda *a: pytest.fail("must not send"))
    login_as(TEST_USER)

    assert client.post("/api/v1/integrations/slack/reply", json=body).status_code == 422


def test_reply_needs_login(client):
    assert client.post("/api/v1/integrations/slack/reply", json={"to": "U2", "text": "hi"}).status_code == 401
