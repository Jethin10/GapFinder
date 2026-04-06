from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def test_read_root(client):
    response = client.get("/")
    assert response.status_code == 200
    content_type = response.headers["content-type"]
    if "application/json" in content_type:
        data = response.json()
        assert data["app"] == settings.app_name
        assert "version" in data
    else:
        assert "text/html" in content_type


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_create_search_invalid(client):
    response = client.post("/api/v1/search", json={"query": ""})
    assert response.status_code == 422


def test_create_search_valid(client):
    with patch("app.api.routes.run_pipeline", new_callable=None):
        response = client.post("/api/v1/search", json={"query": "test query"})
        assert response.status_code == 200
        data = response.json()
        assert "query_id" in data
        assert data["status"] == "processing"
