"""Tests for /search endpoint."""


def _ids(items):
    return [m["id"] for m in items]


def test_search_min_length_guard(client):
    # q has min_length=2 -> single char is rejected.
    resp = client.get("/search", params={"q": "a"})
    assert resp.status_code == 422

    # Missing q entirely is also invalid (required).
    resp = client.get("/search")
    assert resp.status_code == 422

    # Two characters is allowed.
    resp = client.get("/search", params={"q": "ya"})
    assert resp.status_code == 200


def test_search_name_match(client):
    resp = client.get("/search", params={"q": "boston"})
    assert resp.status_code == 200
    # "Boston" matches Boston Yard's name (10) + city (3). Albany's description
    # mentions Boston but description is not a scored field, so it is excluded.
    assert _ids(resp.json()) == ["mod-boston-yard"]


def test_search_owner_match(client):
    # "Smith" matches the owner of both Alice Smith modules; sorted by name.
    resp = client.get("/search", params={"q": "smith"})
    assert _ids(resp.json()) == ["mod-boston-yard", "mod-toronto-terminal"]


def test_search_scoring_order(client):
    # "albany" matches Albany Junction's name (score 10). It also appears as a
    # city (score 3). No other module matches, so it ranks first.
    resp = client.get("/search", params={"q": "albany"})
    assert _ids(resp.json()) == ["mod-albany-junction"]

    # A name hit (10) must outrank an owner-only hit (5). "yard" matches
    # Boston Yard's name; no owner is named "yard", so only Boston returns.
    resp = client.get("/search", params={"q": "yard"})
    assert _ids(resp.json()) == ["mod-boston-yard"]


def test_search_name_beats_owner(client):
    # "jones" -> only Albany (owner Bob Jones, score 5).
    resp = client.get("/search", params={"q": "jones"})
    assert _ids(resp.json()) == ["mod-albany-junction"]


def test_search_with_region_filter(client):
    # "smith" alone returns Boston + Toronto; scope to Canada -> Toronto only.
    resp = client.get(
        "/search",
        params={"q": "smith", "region": "americas/north-america/canada"},
    )
    assert _ids(resp.json()) == ["mod-toronto-terminal"]


def test_search_with_state_filter(client):
    resp = client.get("/search", params={"q": "smith", "state": "ontario"})
    assert _ids(resp.json()) == ["mod-toronto-terminal"]


def test_search_no_match_returns_empty(client):
    resp = client.get("/search", params={"q": "zzzznope"})
    assert resp.status_code == 200
    assert resp.json() == []


def test_search_limit_validation(client):
    # limit has le=100.
    resp = client.get("/search", params={"q": "smith", "limit": 101})
    assert resp.status_code == 422
