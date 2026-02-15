
import asyncio
import sys
import os
import httpx

# Manual path setup to import app modules
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.ingestion.open_alex import OpenAlexConnector

async def debug_open_alex():
    print("🕵️ Debugging OpenAlex Connection...")
    connector = OpenAlexConnector()
    
    # 1. Test basic connectivity
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get("https://api.openalex.org")
            print(f"✅ Basic Connectivity Check: {resp.status_code}")
    except Exception as e:
        print(f"❌ Basic Connectivity Failed: {e}")
        return

    # 2. Test Fetch Papers
    try:
        print("   Attempting to fetch papers...")
        papers = await connector.fetch_papers(query="machine learning", limit=5)
        print(f"✅ Fetch Success! Got {len(papers)} papers.")
        for p in papers:
             print(f"   - {p['title']}")
    except Exception as e:
        print(f"❌ Fetch Failed: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(debug_open_alex())
