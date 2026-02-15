
import asyncio
import sys
import os

# Manual path setup to import app modules
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.ingestion.open_alex import OpenAlexConnector
from app.services.ingestion.semantic_scholar import SemanticScholarConnector

async def test_open_alex():
    print("🧪 Testing OpenAlex Connector...")
    connector = OpenAlexConnector()
    try:
        papers = await connector.fetch_papers(query="machine learning", limit=5)
        print(f"✅ OpenAlex Success! Fetched {len(papers)} papers.")
        if papers:
            print(f"   First paper: {papers[0]['title']} ({papers[0]['year']})")
    except Exception as e:
        print(f"❌ OpenAlex Failed: {e}")

async def test_fallback_simulation():
    print("\n🧪 Testing Fallback Simulation (Mocking OpenAlex failure)...")
    # Hack to simulate failure in OpenAlex
    class BrokenConnector:
        async def fetch_papers(self, *args, **kwargs):
            raise Exception("Simulated OpenAlex Down")
            
    try:
        # Simulate the logic in pipeline.py
        try:
            print("   Attempting OpenAlex (Mocked)...")
            broken = BrokenConnector()
            await broken.fetch_papers(query="test", limit=5)
        except Exception as e:
            print(f"   ⚠️ Captured expected failure: {e}")
            print("   Falling back to Semantic Scholar...")
            scholar = SemanticScholarConnector()
            papers = await scholar.fetch_papers(query="machine learning", limit=5)
            print(f"✅ Fallback Success! Fetched {len(papers)} papers from Semantic Scholar.")
            
    except Exception as e:
        print(f"❌ Fallback Logic Failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_open_alex())
    asyncio.run(test_fallback_simulation())
