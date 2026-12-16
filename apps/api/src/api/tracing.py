

import os

import api.config  # noqa: F401  (loads .env into os.environ before we read it)


def tracing_on() -> bool:
    keys_set = bool(os.environ.get("LANGFUSE_PUBLIC_KEY") and os.environ.get("LANGFUSE_SECRET_KEY"))
    return keys_set and os.environ.get("LANGFUSE_TRACING_ENABLED", "true").lower() != "false"


def trace_config(name: str, user_id: str | None = None, session_id: str | None = None) -> dict:

    if not tracing_on():
        return {}

    from langfuse.langchain import CallbackHandler  # imported only when tracing is used

    metadata: dict = {"langfuse_tags": [name]}
    if user_id:
        metadata["langfuse_user_id"] = user_id
    if session_id:
        metadata["langfuse_session_id"] = session_id
    return {"callbacks": [CallbackHandler()], "metadata": metadata, "run_name": name}
