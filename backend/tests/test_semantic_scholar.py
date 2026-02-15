import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from app.services.ingestion.semantic_scholar import SemanticScholarConnector

@pytest.fixture
def connector():
    return SemanticScholarConnector()

@pytest.mark.asyncio
async def test_fetch_papers_success(connector):
    mock_response = {
        "data": [
            {
                "paperId": "123",
                "title": "Test Paper",
                "abstract": "Abstract",
                "year": 2023,
                "citationCount": 10,
                "authors": [{"name": "Author A"}],
                "venue": "Venue A",
                "url": "http://example.com"
            }
        ]
    }

    # Properly mock the async context manager and the get method
    with patch("httpx.AsyncClient") as mock_client:
        mock_instance = mock_client.return_value.__aenter__.return_value
        
        # Configure the get method on the instance
        mock_response_obj = MagicMock()
        mock_response_obj.status_code = 200
        mock_response_obj.json.return_value = mock_response
        
        mock_instance.get.return_value = mock_response_obj

        # We also need to patch the connector's internal client usage if it creates a new one
        # But connector.fetch_papers uses 'async with httpx.AsyncClient() as client:'
        
        papers = await connector.fetch_papers("deep learning", limit=1)
        
        assert len(papers) == 1
        assert papers[0]["title"] == "Test Paper"
        assert papers[0]["id"] == "123"

@pytest.mark.asyncio
async def test_fetch_papers_rate_limit(connector):
    # Mock the client instance and its get method
    with patch("httpx.AsyncClient") as mock_client:
        mock_instance = mock_client.return_value.__aenter__.return_value
        
        # Configure side effects for the get method
        # First call: 429 response
        r1 = MagicMock()
        r1.status_code = 429
        r1.headers = {"Retry-After": "1"}
        
        # Second call: 200 response with empty data
        r2 = MagicMock()
        r2.status_code = 200
        r2.json.return_value = {"data": []}
        
        mock_instance.get.side_effect = [r1, r2]

        # Use a short sleep patch to avoid actual waiting
        with patch("asyncio.sleep", new_callable=AsyncMock):
            papers = await connector.fetch_papers("query", limit=1)
            assert papers == []
            assert mock_instance.get.call_count == 2
