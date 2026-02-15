
import asyncio
from scholarly import scholarly

def test_google_scholar():
    print("🧪 Testing Google Scholar (via scholarly)...")
    try:
        search_query = scholarly.search_pubs("machine learning")
        print("   Search query executed. Iterating results...")
        
        # Try to get first 5 results
        for i, pub in enumerate(search_query):
            if i >= 5:
                break
            print(f"   [{i+1}] {pub['bib'].get('title')} ({pub['bib'].get('pub_year', 'N/A')})")
            
        print("✅ Google Scholar appears to be working!")
        
    except Exception as e:
        print(f"❌ Google Scholar Failed: {e}")

if __name__ == "__main__":
    test_google_scholar()
