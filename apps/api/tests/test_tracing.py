"""Tracing is off unless the Langfuse keys are set, and tests always run with it off."""

from api.tracing import trace_config


def test_off_during_tests():
    assert trace_config("chat", user_id="u1") == {}


def test_off_without_keys(monkeypatch):
    monkeypatch.setenv("LANGFUSE_TRACING_ENABLED", "true")
    monkeypatch.delenv("LANGFUSE_PUBLIC_KEY", raising=False)
    monkeypatch.delenv("LANGFUSE_SECRET_KEY", raising=False)
    assert trace_config("chat", user_id="u1") == {}  # CI and production: nothing is sent


def test_labels_the_run_when_on(monkeypatch):
    monkeypatch.setenv("LANGFUSE_TRACING_ENABLED", "true")
    monkeypatch.setenv("LANGFUSE_PUBLIC_KEY", "pk-lf-test")
    monkeypatch.setenv("LANGFUSE_SECRET_KEY", "sk-lf-test")

    config = trace_config("chat", user_id="u1", session_id="chat:u1")

    assert config["run_name"] == "chat"
    assert config["metadata"] == {
        "langfuse_tags": ["chat"],
        "langfuse_user_id": "u1",
        "langfuse_session_id": "chat:u1",
    }
    assert len(config["callbacks"]) == 1
