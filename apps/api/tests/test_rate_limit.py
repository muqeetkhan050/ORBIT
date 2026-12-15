"""Rate limiting: no real Gemini calls, and a fake clock so tests don't sleep."""

import pytest

from api import agent, rate_limit as rate_limit_module
from api.rate_limit import rate_limit
from tests.conftest import OTHER_USER, TEST_USER


class FakeClock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


@pytest.fixture
def clock(monkeypatch):
    fake = FakeClock()
    monkeypatch.setattr(rate_limit_module.time, "monotonic", fake)
    return fake


def test_blocks_after_the_limit_and_says_how_long_to_wait(clock):
    check = rate_limit(max_calls=3, per_seconds=60)
    for _ in range(3):
        check(TEST_USER)

    with pytest.raises(Exception) as blocked:
        check(TEST_USER)
    assert blocked.value.status_code == 429
    assert blocked.value.headers["Retry-After"] == "61"


def test_allows_again_once_old_calls_leave_the_window(clock):
    check = rate_limit(max_calls=2, per_seconds=60)
    check(TEST_USER)
    check(TEST_USER)

    clock.now += 61
    assert check(TEST_USER) == TEST_USER


def test_each_user_has_their_own_budget(clock):
    check = rate_limit(max_calls=1, per_seconds=60)
    check(TEST_USER)
    assert check(OTHER_USER) == OTHER_USER


class FakeGraph:
    def __init__(self):
        self.calls = 0

    def invoke(self, *args, **kwargs):
        self.calls += 1
        return {}


def test_chat_endpoint_returns_429_without_calling_the_ai(monkeypatch, client, login_as, clock):
    graph = FakeGraph()
    monkeypatch.setattr(agent, "supervisor_graph", graph)
    monkeypatch.setattr(agent, "has_pending_approval", lambda config: False)
    monkeypatch.setattr(agent, "extract_result", lambda result: {"message": "hi", "action": None})
    agent.chat_limit.calls.clear()
    login_as(TEST_USER)

    for _ in range(20):
        assert client.post("/api/v1/agent/chat", json={"message": "hi"}).status_code == 200
    response = client.post("/api/v1/agent/chat", json={"message": "hi"})

    assert response.status_code == 429
    assert "too fast" in response.json()["detail"]
    assert graph.calls == 20  # the 21st never reached the AI
    agent.chat_limit.calls.clear()
