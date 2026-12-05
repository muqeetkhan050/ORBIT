from api import today_cache


def test_clear_drops_only_that_user():
    today_cache.cache["user-a"] = (0.0, {"summary": "old"})
    today_cache.cache["user-b"] = (0.0, {"summary": "keep"})

    today_cache.clear("user-a")

    assert "user-a" not in today_cache.cache
    assert "user-b" in today_cache.cache  # other users' dashboards are untouched
    today_cache.cache.clear()


def test_clear_with_nothing_cached_is_fine():
    # Right after a server restart the cache is empty; clearing must not crash.
    today_cache.clear("nobody")
