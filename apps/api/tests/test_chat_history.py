"""Chat history: no real Gemini or database graph, a fake saved state instead."""

from types import SimpleNamespace

from langchain_core.messages import AIMessage, HumanMessage, ToolMessage

from api import agent
from tests.conftest import TEST_USER


def saved_state(messages, interrupts=()):
    task = SimpleNamespace(interrupts=[SimpleNamespace(value=v) for v in interrupts])
    return SimpleNamespace(values={"messages": messages}, tasks=[task] if interrupts else [])


class FakeGraph:
    def __init__(self, state):
        self.state, self.asked_for = state, None

    def get_state(self, config):
        self.asked_for = config["configurable"]["thread_id"]
        return self.state


CONVERSATION = [
    HumanMessage("What's on my calendar?"),
    AIMessage("", tool_calls=[{"name": "calendar_agent_tool", "args": {"request": "x"}, "id": "1"}]),
    ToolMessage("Standup at 9", tool_call_id="1"),
    AIMessage([{"type": "text", "text": "You have **Standup** at 9."}]),  # Gemini's list format
]


def test_shows_only_what_the_user_and_assistant_said(monkeypatch, client, login_as):
    graph = FakeGraph(saved_state(CONVERSATION))
    monkeypatch.setattr(agent, "supervisor_graph", graph)
    login_as(TEST_USER)

    response = client.get("/api/v1/agent/history")

    assert response.json()["messages"] == [
        {"role": "user", "content": "What's on my calendar?"},
        {"role": "assistant", "content": "You have **Standup** at 9."},
    ]
    assert graph.asked_for == f"supervisor:{TEST_USER}"  # only this user's chat


def test_action_waiting_for_confirm_comes_back_with_its_buttons(monkeypatch, client, login_as):
    waiting = {"action": "send_email", "params": {"to": "a@b.c"}, "message": "Send this email?"}
    monkeypatch.setattr(agent, "supervisor_graph", FakeGraph(saved_state([HumanMessage("email a")], [waiting])))
    login_as(TEST_USER)

    last = client.get("/api/v1/agent/history").json()["messages"][-1]

    assert last == {"role": "assistant", "content": "Send this email?", "action": "send_email", "params": {"to": "a@b.c"}}


def test_new_chat_resets_the_conversation(monkeypatch, client, login_as):
    reset = []
    monkeypatch.setattr(agent, "reset_conversation", reset.append)
    login_as(TEST_USER)

    assert client.delete("/api/v1/agent/history").status_code == 200
    assert reset == [TEST_USER]


def test_history_needs_login(client):
    assert client.get("/api/v1/agent/history").status_code == 401
