"""Pytest fixtures for the ModuOps Xchange API test suite.

Points the data loader at a small sample dataset (via XCHANGE_DATA_PATH) that
mirrors the real nested region directory structure, and clears the
lru_cache-backed loader between tests to avoid cross-test leakage.
"""

import os
from pathlib import Path

import pytest

# Sample data lives alongside this file under tests/data/.
SAMPLE_DATA_PATH = Path(__file__).parent / "data"

# Set the env var before importing the app so data_loader.get_data_path()
# resolves to the sample dataset. (get_data_path prefers a bundled
# src/api/data dir, which does not exist in the test environment, so this
# env var takes effect.)
os.environ["XCHANGE_DATA_PATH"] = str(SAMPLE_DATA_PATH)

from fastapi.testclient import TestClient  # noqa: E402

from api import data_loader  # noqa: E402
from api.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def _clear_module_cache():
    """Clear the loader's lru_cache before and after every test.

    load_all_modules() is memoized with @lru_cache, so without this the first
    test's loaded modules would leak into all following tests.
    """
    data_loader.clear_cache()
    yield
    data_loader.clear_cache()


@pytest.fixture
def client() -> TestClient:
    """FastAPI TestClient bound to the app using the sample dataset."""
    return TestClient(app)
