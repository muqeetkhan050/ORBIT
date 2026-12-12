"""Dead tokens and Disconnect: no real Google/Slack/database calls.

monkeypatch swaps a function for a fake one during a single test, so we can
pretend Google said "invalid_grant" and record what our code did about it.
"""

import httpx
import pytest
from fastapi import HTTPException

from api import agent, gmail, google_oauth, integration_store, slack
from tests.conftest import TEST_USER


@pytest.fixture
def deleted(monkeypatch):
    """Records (user_id, provider) every time a connection would be deleted."""
    calls = []
    monkeypatch.setattr(
        integration_store, "delete_integration", lambda user_id, provider: calls.append((user_id, provider))
    )
    return calls


def fake_post(status_code: int, body: dict):
    request = httpx.Request("POST", "https://example.test")
    return lambda *args, **kwargs: httpx.Response(status_code, json=body, request=request)


@pytest.mark.parametrize("module, provider", [(gmail, "gmail"), (google_oauth, "google_calendar")])
def test_google_invalid_grant_forgets_token_and_asks_to_reconnect(monkeypatch, deleted, module, provider):
    monkeypatch.setattr(module.httpx, "post", fake_post(400, {"error": "invalid_grant"}))

    with pytest.raises(HTTPException) as caught:
        module.refresh_access_token(TEST_USER, {"access_token": "old", "refresh_token": "dead"})

    assert caught.value.status_code == 401  # 401 = "not connected": Today shows Connect, no crash
    assert "Reconnect" in caught.value.detail
    assert deleted == [(TEST_USER, provider)]  # so /status stops saying "Connected"


def test_google_missing_refresh_token_asks_to_reconnect(deleted):
    with pytest.raises(HTTPException) as caught:
        gmail.refresh_access_token(TEST_USER, {"access_token": "old", "refresh_token": None})

    assert caught.value.status_code == 401
    assert deleted == [(TEST_USER, "gmail")]


def test_google_other_errors_keep_the_token(monkeypatch, deleted):
    # e.g. Google is down: the token may be fine, so never delete it for this.
    monkeypatch.setattr(gmail.httpx, "post", fake_post(500, {"error": "backend_error"}))

    with pytest.raises(httpx.HTTPStatusError):
        gmail.refresh_access_token(TEST_USER, {"access_token": "old", "refresh_token": "ok"})

    assert deleted == []


class FakeIntegration:
    access_token = "xoxp-fake"


def test_slack_revoked_token_forgets_it(monkeypatch, deleted):
    monkeypatch.setattr(slack, "load_slack_integration", lambda user_id: FakeIntegration())
    monkeypatch.setattr(slack.httpx, "post", fake_post(200, {"ok": False, "error": "token_revoked"}))

    with pytest.raises(HTTPException) as caught:
        slack.slack_api(TEST_USER, "conversations.list")

    assert caught.value.status_code == 401
    assert deleted == [(TEST_USER, "slack")]


def test_slack_other_errors_keep_the_token(monkeypatch, deleted):
    monkeypatch.setattr(slack, "load_slack_integration", lambda user_id: FakeIntegration())
    monkeypatch.setattr(slack.httpx, "post", fake_post(200, {"ok": False, "error": "channel_not_found"}))

    with pytest.raises(HTTPException) as caught:
        slack.slack_api(TEST_USER, "conversations.history")

    assert caught.value.status_code == 502
    assert deleted == []


@pytest.mark.parametrize(
    "module, path, provider",
    [
        (gmail, "/api/v1/integrations/gmail/disconnect", "gmail"),
        (google_oauth, "/api/v1/integrations/google/disconnect", "google_calendar"),
        (slack, "/api/v1/integrations/slack/disconnect", "slack"),
    ],
)
def test_disconnect_deletes_only_my_connection(monkeypatch, client, login_as, module, path, provider):
    calls = []
    monkeypatch.setattr(module, "delete_integration", lambda user_id, p: calls.append((user_id, p)))
    login_as(TEST_USER)

    response = client.delete(path)

    assert response.status_code == 200
    assert response.json() == {"connected": False}
    assert calls == [(TEST_USER, provider)]  # the logged-in user's, never someone else's


def test_disconnect_needs_login(client):
    assert client.delete("/api/v1/integrations/gmail/disconnect").status_code == 401


def test_chat_says_which_app_to_reconnect(monkeypatch):
    monkeypatch.setattr(agent, "reset_conversation", lambda user_id: None)
    error = HTTPException(status_code=401, detail="Your Gmail access expired. Reconnect Gmail on the Integrations page.")

    reply = agent.error_response(error, TEST_USER)

    assert reply["error"] is True
    assert reply["message"] == error.detail
