import pytest
import numpy as np
from app.services.analysis.topic_extractor import TopicExtractor

@pytest.fixture
def extractor():
    return TopicExtractor(min_cluster_size=2, min_samples=1)

@pytest.mark.asyncio
async def test_extract_topics(extractor):
    # Mock data
    embeddings = np.random.rand(10, 384) # 10 papers, 384 dim
    texts = [f"paper abstract {i} machine learning" for i in range(10)]
    paper_data = [{"id": f"{i}", "year": 2023, "citation_count": 5} for i in range(10)]
    
    # We mock UMAP and HDBSCAN to avoid complex clustering in unit test
    # or just run it and check structure if dependencies are installed
    
    # Let's try running it for real since we use sklearn components now
    try:
        topics = await extractor.extract_topics(embeddings, texts, paper_data, n_components=5)
        
        assert isinstance(topics, list)
        if len(topics) > 0:
            t = topics[0]
            assert "label" in t
            assert "paper_count" in t
            assert "keywords" in t
    except ImportError:
        pytest.skip("Sklearn/UMAP not installed")
