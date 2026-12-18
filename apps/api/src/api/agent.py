from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from langgraph.types import Command

from api.google_oauth import fetch_calendar_events
from api.gmail import fetch_gmail_messages
from api.supervisor_graph import model, supervisor_graph
from api.gmail_agent import gmail_agent
from api.calendar_agent import calendar_agent
from api.slack_agent import slack_agent
from api.supervisor_tools import calendar_thread_id, gmail_thread_id, slack_thread_id
from api.auth import get_current_user_id
from api.rate_limit import rate_limit
from api.tracing import trace_config

router = APIRouter()

# /chat and /confirm each call Gemini; they share one budget per user.
chat_limit = rate_limit(max_calls=20, per_seconds=60)



def supervisor_config(user_id: str) -> dict:
    # One conversation per user, and user_id travels with it so tools can read it.
    # trace_config adds Langfuse tracing (dev only); the session groups one user's chat.
    return {
        "configurable": {"thread_id": f"supervisor:{user_id}", "user_id": user_id},
        **trace_config("chat", user_id=user_id, session_id=f"chat:{user_id}"),
    }


def extract_text(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            block.get("text", "") for block in content if isinstance(block, dict)
        )
    return str(content)


@router.get("/briefing")
def get_briefing(user_id: str = Depends(get_current_user_id)):
    events = fetch_calendar_events(user_id)
    messages = fetch_gmail_messages(user_id)

    prompt = (
        "Here are my upcoming calendar events and recent emails.\n\n"
        f"Calendar events:\n{events}\n\n"
        f"Recent emails:\n{messages}\n\n"
        "Summarize what needs my attention today in a short, clear briefing."
    )

    response = model.invoke(prompt, config=trace_config("briefing", user_id=user_id))

    return {"briefing": extract_text(response.content)}


class ChatRequest(BaseModel):
    message: str


class ConfirmRequest(BaseModel):
    approved: bool


def extract_result(result: dict) -> dict:
    if "__interrupt__" in result:
        payload = result["__interrupt__"][0].value
        return {
            "action": payload["action"],
            "params": payload["params"],
            "message": payload["message"],
        }

    final_message = result["messages"][-1].content
    return {"action": None, "message": extract_text(final_message)}


def reset_conversation(user_id: str):
    """Wipe the saved state of the supervisor and all sub-agents.

    Used after a crash. A run that fails partway (e.g. Gemini 429 right after an
    email was sent) leaves the graphs looking "paused". If we kept that state,
    the next Confirm click would replay the run and send the email again.
    """
    supervisor_graph.checkpointer.delete_thread(f"supervisor:{user_id}")
    gmail_agent.checkpointer.delete_thread(gmail_thread_id(user_id))
    calendar_agent.checkpointer.delete_thread(calendar_thread_id(user_id))
    slack_agent.checkpointer.delete_thread(slack_thread_id(user_id))


def error_response(error: Exception, user_id: str) -> dict:
    # The reset talks to the database. If the database is the thing that failed,
    # the reset fails too; don't let that turn our friendly reply into a raw 500.
    try:
        reset_conversation(user_id)
    except Exception as reset_error:
        print(f"reset_conversation failed: {reset_error!r}")
    if isinstance(error, HTTPException) and error.status_code == 401:
        # An app's access expired (or was never connected): say which, and how to fix it.
        return {"action": None, "error": True, "message": str(error.detail)}
    if "RESOURCE_EXHAUSTED" in str(error) or "429" in str(error):
        reason = "the Gemini API quota is used up for now"
    else:
        reason = f"{type(error).__name__}"
    return {
        "action": None,
        "error": True,
        "message": (
            f"Something went wrong ({reason}). I've reset the conversation. "
            "If you just confirmed an email, check your Sent folder before trying again."
        ),
    }


def has_pending_approval(config: dict) -> bool:
    state = supervisor_graph.get_state(config)
    return any(task.interrupts for task in state.tasks)


def chat_history(state) -> list[dict]:
    """The saved conversation as the chat UI shows it: only what the user typed and
    the assistant's text answers. Tool calls and tool results are internal steps."""
    messages = []
    for m in state.values.get("messages", []):
        if m.type == "human":
            messages.append({"role": "user", "content": extract_text(m.content)})
        elif m.type == "ai" and not getattr(m, "tool_calls", None):
            text = extract_text(m.content)
            if text.strip():
                messages.append({"role": "assistant", "content": text})

    # An action still waiting for Confirm/Cancel: show it again, with its buttons.
    pending = [i for task in state.tasks for i in task.interrupts]
    if pending:
        payload = pending[0].value
        messages.append({
            "role": "assistant",
            "content": payload["message"],
            "action": payload["action"],
            "params": payload["params"],
        })
    return messages


@router.get("/history")
def get_history(user_id: str = Depends(get_current_user_id)):
    """The user's saved chat, so it survives a page reload. No AI call, so no rate limit."""
    state = supervisor_graph.get_state({"configurable": {"thread_id": f"supervisor:{user_id}"}})
    return {"messages": chat_history(state)}


@router.delete("/history")
def clear_history(user_id: str = Depends(get_current_user_id)):
    """"New chat": forget the conversation (and any action waiting for Confirm)."""
    reset_conversation(user_id)
    return {"cleared": True}


@router.post("/chat")
def chat(request: ChatRequest, user_id: str = Depends(chat_limit)):
    config = supervisor_config(user_id)

    try:
        # If an action is still waiting for Confirm/Cancel, the paused tool call has
        # no result yet. Adding a new message on top would break the chat history,
        # so treat a new message as "Cancel" for the pending action first.
        if has_pending_approval(config):
            supervisor_graph.invoke(Command(resume="reject"), config=config)

        result = supervisor_graph.invoke(
            {
                "messages": [
                    {"role": "user", "content": request.message}
                ]
            },
            config=config,
        )
        return extract_result(result)
    except Exception as error:
        return error_response(error, user_id)


@router.post("/confirm")
def confirm(request: ConfirmRequest, user_id: str = Depends(chat_limit)):
    config = supervisor_config(user_id)
    decision = "approve" if request.approved else "reject"

    # Nothing waiting for approval (e.g. a double click, or state was reset):
    # do nothing instead of replaying an old run.
    if not has_pending_approval(config):
        return {"action": None, "message": "There's nothing waiting for confirmation."}

    try:
        result = supervisor_graph.invoke(Command(resume=decision), config=config)
        return extract_result(result)
    except Exception as error:
        return error_response(error, user_id)
