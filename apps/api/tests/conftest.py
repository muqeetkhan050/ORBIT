# conftest.py is a special pytest file: everything defined here (called "fixtures")
# is automatically available to every test file in this folder.

import os

# Tests must never send traces to Langfuse, even when your local .env has the keys.
# Set before importing the app; load_dotenv doesn't overwrite variables already set.
os.environ["LANGFUSE_TRACING_ENABLED"] = "false"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from api.auth import get_current_user_id
from api.main import app

# A fake user id that can't clash with a real Supabase user id (those are UUIDs).
TEST_USER = "test-user-ci"
OTHER_USER = "test-user-other"


@pytest.fixture
def client():
    """A client that calls the API in-process: no server, no network, no port."""
    return TestClient(app)


@pytest.fixture
def login_as():
    """Pretend to be logged in as a given user, without a real Supabase token.

    FastAPI's dependency_overrides swaps one dependency for another: every endpoint
    that asks for get_current_user_id gets our fake user id instead. This is why we
    wrote auth as a dependency (Depends) in the first place: it can be replaced in tests.
    """

    def _login(user_id: str):
        app.dependency_overrides[get_current_user_id] = lambda: user_id

    yield _login
    # Runs after the test, even if it failed: put the real auth back for the next test.
    app.dependency_overrides.clear()
