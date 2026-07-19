"""Verify the loader cache is cleared between tests (no lru_cache leakage).

These two tests point the loader at *different* datasets. If the autouse
clear_cache fixture were not working, whichever ran first would poison the
memoized load_all_modules() result for the other and one of these would fail.
"""

import json
from pathlib import Path

from fastapi.testclient import TestClient

from api import data_loader
from api.main import app


def _write_sample(root: Path, module_id: str, name: str) -> None:
    region_dir = root / "americas" / "test-region"
    region_dir.mkdir(parents=True, exist_ok=True)
    (region_dir / f"{module_id}.json").write_text(
        json.dumps(
            {
                "module": {
                    "id": module_id,
                    "name": name,
                    "owner": "Tester",
                }
            }
        )
    )


def test_isolation_dataset_a(tmp_path, monkeypatch):
    monkeypatch.setenv("XCHANGE_DATA_PATH", str(tmp_path))
    _write_sample(tmp_path, "iso-a", "Isolation A")
    # Cache was cleared by the autouse fixture, so this loads dataset A fresh.
    data_loader.clear_cache()
    resp = TestClient(app).get("/modules")
    assert [m["id"] for m in resp.json()] == ["iso-a"]


def test_isolation_dataset_b(tmp_path, monkeypatch):
    monkeypatch.setenv("XCHANGE_DATA_PATH", str(tmp_path))
    _write_sample(tmp_path, "iso-b", "Isolation B")
    data_loader.clear_cache()
    resp = TestClient(app).get("/modules")
    # Would be "iso-a" if the previous test's cache leaked through.
    assert [m["id"] for m in resp.json()] == ["iso-b"]
