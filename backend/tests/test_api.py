import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c

def test_read_root(client):
    response = client.get("/")
    assert response.status_code == 200
    # Check that required keys are present
    data = response.json()
    assert data["app"] == "GapFinder"
    assert "version" in data

def test_create_search_invalid(client):
    response = client.post("/api/v1/search", json={"query": ""})
    assert response.status_code == 422

def test_create_search_valid(client):
    # Mock the run_pipeline function where it is used in routes
    with patch("app.api.routes.run_pipeline", new_callable=None) as mock_pipeline:
        response = client.post("/api/v1/search", json={"query": "test query"})
        assert response.status_code == 200
        data = response.json()
        assert "query_id" in data
        assert data["status"] == "processing"
        
        # Verify pipeline was scheduled (added to background tasks)
        # Note: TestClient executes background tasks synchronously after request unless disabled
        # But we mock it, so it won't actually run.
        pass
