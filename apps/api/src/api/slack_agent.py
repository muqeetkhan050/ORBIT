from langgraph.prebuilt import create_react_agent

from api.llm import model
from api.memory import checkpointer
from api.slack_tools import (
    find_slack_user_tool,
    recent_slack_dms_tool,
    search_slack_tool,
    send_slack_message_tool,
)

SLACK_AGENT = '''You are the user's Slack assistant.
- For "what's new", "my last message", "did anyone DM me": use recent_slack_dms_tool.
- For a topic or a person ("what did Ali say about the report"): use search_slack_tool.
- When summarising, say who wrote it and when. Keep it short.
- To send a message: first call find_slack_user_tool with the person's name.
  If several people match, ask the user which one. If nobody matches, say so.
  Never invent a user id.
- Then call send_slack_message_tool right away. Don't ask for confirmation in text:
  the tool itself shows the user the message with a Confirm button before sending.'''

slack_agent = create_react_agent(
    model,
    tools=[recent_slack_dms_tool, search_slack_tool, find_slack_user_tool, send_slack_message_tool],
    prompt=SLACK_AGENT,
    checkpointer=checkpointer,
)
