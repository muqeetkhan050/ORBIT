# Smoke tests: fast checks that the app starts and its most important rules hold.
# "Smoke test" comes from hardware: switch it on and check nothing starts smoking.
#
# Every test is a function whose name starts with test_. pytest finds and runs them,
# and a test fails if any `assert` is false or anything raises an error.

import pytest

from tests.conftest import OTHER_USER, TEST_USER


# --- 1. The app starts and the database answers -------------------------------


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


# --- 2. Security: every private route rejects requests with no login ---------
# If someone adds a new endpoint and forgets Depends(get_current_user_id),
# adding it to this list makes CI catch it before it ships.

PRIVATE_ROUTES = [
    ("GET", "/api/v1/me"),
    ("GET", "/api/v1/tasks"),
    ("POST", "/api/v1/tasks"),
    ("GET", "/api/v1/today"),
    ("POST", "/api/v1/agent/chat"),
    ("GET", "/api/v1/integrations/google/status"),
    ("GET", "/api/v1/integrations/gmail/status"),
    ("GET", "/api/v1/integrations/slack/status"),
    ("GET", "/api/v1/integrations/slack/connect"),
]


# parametrize = run this one test once per item in the list (9 separate tests).
@pytest.mark.parametrize("method,path", PRIVATE_ROUTES)
def test_private_routes_need_login(client, method, path):
    response = client.request(method, path)
    assert response.status_code == 401, f"{method} {path} is reachable without logging in!"


# --- 3. Tasks: the full create -> read -> update -> delete cycle ---------------


def test_tasks_crud(client, login_as):
    login_as(TEST_USER)

    # Create
    created = client.post("/api/v1/tasks", json={"title": "CI test task"})
    assert created.status_code == 201
    task_id = created.json()["id"]

    try:
        # Read: it appears in the list
        titles = [t["title"] for t in client.get("/api/v1/tasks").json()]
        assert "CI test task" in titles

        # Update: mark it done
        updated = client.patch(f"/api/v1/tasks/{task_id}", json={"done": True})
        assert updated.status_code == 200
        assert updated.json()["done"] is True

        # Validation: an empty title is rejected (422 = invalid input)
        assert client.patch(f"/api/v1/tasks/{task_id}", json={"title": ""}).status_code == 422
    finally:
        # Delete, inside `finally` so the test row is removed even if an assert failed.
        assert client.delete(f"/api/v1/tasks/{task_id}").status_code == 204


def test_tasks_are_private_per_user(client, login_as):
    # User A creates a task...
    login_as(TEST_USER)
    task_id = client.post("/api/v1/tasks", json={"title": "A's private task"}).json()["id"]

    try:
        # ...user B must not be able to see, change or delete it.
        login_as(OTHER_USER)
        assert all(t["id"] != task_id for t in client.get("/api/v1/tasks").json())
        assert client.patch(f"/api/v1/tasks/{task_id}", json={"done": True}).status_code == 404
        assert client.delete(f"/api/v1/tasks/{task_id}").status_code == 404
    finally:
        login_as(TEST_USER)
        client.delete(f"/api/v1/tasks/{task_id}")
