"""Tests for /modules endpoints."""

US_FREEMO = "americas/north-america/united-states/free-mo"
CANADA = "americas/north-america/canada"


def _ids(items):
    return [m["id"] for m in items]


def test_list_modules_all(client):
    resp = client.get("/modules")
    assert resp.status_code == 200
    items = resp.json()
    # Three loadable modules; assets/ and the no-"module"-key file are skipped.
    assert len(items) == 3
    # Sorted by name.
    assert _ids(items) == [
        "mod-albany-junction",
        "mod-boston-yard",
        "mod-toronto-terminal",
    ]


def test_list_modules_list_item_shape(client):
    items = client.get("/modules").json()
    boston = next(m for m in items if m["id"] == "mod-boston-yard")
    # snake_case JSON with count fields derived from associated data.
    assert boston["short_name"] == "BOS"
    assert boston["region"] == US_FREEMO
    assert boston["file_path"] == f"{US_FREEMO}/boston-yard.json"
    assert boston["consignee_count"] == 2
    assert boston["spot_count"] == 1
    assert boston["workorder_count"] == 1
    assert boston["cartype_count"] == 1


def test_list_modules_filter_by_region(client):
    items = client.get("/modules", params={"region": CANADA}).json()
    assert _ids(items) == ["mod-toronto-terminal"]

    # Region filter is a prefix match on the full path.
    items = client.get(
        "/modules", params={"region": "americas/north-america/united-states"}
    ).json()
    assert _ids(items) == ["mod-albany-junction", "mod-boston-yard"]


def test_list_modules_filter_by_owner(client):
    # Partial, case-insensitive owner match.
    items = client.get("/modules", params={"owner": "alice"}).json()
    assert _ids(items) == ["mod-boston-yard", "mod-toronto-terminal"]

    items = client.get("/modules", params={"owner": "Jones"}).json()
    assert _ids(items) == ["mod-albany-junction"]


def test_list_modules_filter_by_state(client):
    items = client.get("/modules", params={"state": "new york"}).json()
    assert _ids(items) == ["mod-albany-junction"]

    items = client.get("/modules", params={"state": "ontario"}).json()
    assert _ids(items) == ["mod-toronto-terminal"]


def test_list_modules_pagination(client):
    first = client.get("/modules", params={"limit": 1, "offset": 0}).json()
    assert _ids(first) == ["mod-albany-junction"]

    second = client.get("/modules", params={"limit": 1, "offset": 1}).json()
    assert _ids(second) == ["mod-boston-yard"]

    past_end = client.get("/modules", params={"limit": 10, "offset": 10}).json()
    assert past_end == []


def test_list_modules_limit_validation(client):
    # limit has le=500.
    resp = client.get("/modules", params={"limit": 501})
    assert resp.status_code == 422
    # offset has ge=0.
    resp = client.get("/modules", params={"offset": -1})
    assert resp.status_code == 422


def test_get_module_by_id_200(client):
    resp = client.get("/modules/mod-boston-yard")
    assert resp.status_code == 200
    body = resp.json()
    assert body["module"]["id"] == "mod-boston-yard"
    assert body["module"]["name"] == "Boston Yard"
    assert body["region"] == US_FREEMO
    assert body["file_path"] == f"{US_FREEMO}/boston-yard.json"
    assert len(body["consignee"]) == 2
    assert len(body["spot"]) == 1
    assert len(body["workorder"]) == 1
    assert len(body["carType"]) == 1


def test_get_module_by_id_404(client):
    resp = client.get("/modules/does-not-exist")
    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()


def test_list_regions(client):
    resp = client.get("/modules/regions")
    assert resp.status_code == 200
    regions = {r["path"]: r for r in resp.json()}

    # All levels of the hierarchy are present.
    assert "americas" in regions
    assert "americas/north-america" in regions
    assert "americas/north-america/united-states" in regions
    assert US_FREEMO in regions
    assert CANADA in regions

    # module_count is counted at the exact leaf level only.
    assert regions[US_FREEMO]["module_count"] == 2
    assert regions[CANADA]["module_count"] == 1
    assert regions["americas"]["module_count"] == 0

    # Subregions are tracked.
    assert CANADA in regions["americas/north-america"]["subregions"]
    assert (
        "americas/north-america/united-states"
        in regions["americas/north-america"]["subregions"]
    )
    assert regions[US_FREEMO]["name"] == "free-mo"


def test_get_modules_by_region_200(client):
    resp = client.get(f"/modules/by-region/{US_FREEMO}")
    assert resp.status_code == 200
    assert _ids(resp.json()) == ["mod-albany-junction", "mod-boston-yard"]


def test_get_modules_by_region_prefix(client):
    # A parent region path returns all descendant modules (prefix match).
    resp = client.get("/modules/by-region/americas/north-america")
    assert resp.status_code == 200
    assert _ids(resp.json()) == [
        "mod-albany-junction",
        "mod-boston-yard",
        "mod-toronto-terminal",
    ]


def test_get_modules_by_region_404(client):
    resp = client.get("/modules/by-region/europe/nowhere")
    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()
