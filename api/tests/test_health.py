"""Tests for health/root endpoints."""


def test_health_check(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_root(client):
    resp = client.get("/")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "healthy"
    assert body["name"] == "ModuOps Xchange API"
    assert body["docs"] == "/docs"
    assert body["openapi"] == "/openapi.json"
    assert "version" in body
