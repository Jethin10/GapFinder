"""
Google Scholar connector using the 'scholarly' library.
WARNING: This uses web scraping and is subject to rate limits/blocking.
"""

import asyncio
import json
from typing import Optional
from loguru import logger
from scholarly import scholarly, ProxyGenerator

class GoogleScholarConnector:
    """Fetch papers from Google Scholar."""

    def __init__(self):
        # Optional: Setup proxy here if needed in future
        pass

    def _fetch_sync(
        self,
        query: str,
        limit: int = 20,
        year_start: int = 2020,
        year_end: int = 2026,
    ) -> list[dict]:
        """Synchronous fetch function (to be run in thread)."""
        papers = []
        try:
            # scholarly doesn't support year range in search_pubs directly easily without advanced setup,
            # but we can add years to the query string as a cheat or check bib info
            # For now, just search and filter
            
            # Construct a better query with year hints if possible, 
            # but scholarly is simple. Let's just search.
            search_query = scholarly.search_pubs(query)
            
            count = 0
            for pub in search_query:
                if count >= limit:
                    break
                
                # Basic filtering by year
                pub_year = pub['bib'].get('pub_year')
                if pub_year:
                    try:
                        year_int = int(pub_year)
                        if year_int < year_start or year_int > year_end:
                            continue
                    except:
                        pass # if year parsing fails, include it anyway or skip? Include for now.

                # Extract data
                # bib dict keys: title, author, pub_year, venue, abstract, url
                bib = pub.get('bib', {})
                
                authors_list = bib.get('author', [])
                if isinstance(authors_list, str):
                    authors_list = [authors_list] # sometimes it's a string

                cleaned = {
                    "id": pub.get('pub_url', f"gs_{hash(bib.get('title'))}"), # no stable ID in GS
                    "title": bib.get('title', 'Unknown Title'),
                    "abstract": bib.get('abstract', 'No abstract available.'),
                    "authors": json.dumps(authors_list),
                    "year": int(bib.get('pub_year', 0)) if bib.get('pub_year') and str(bib.get('pub_year')).isdigit() else None,
                    "citation_count": pub.get('num_citations', 0),
                    "venue": bib.get('venue', 'Google Scholar'),
                    "url": pub.get('pub_url', ''),
                    "fields_of_study": json.dumps([]), # GS doesn't give this easily
                    "references": json.dumps([]),     # scraped GS doesn't give refs easily
                }
                
                papers.append(cleaned)
                count += 1
                
        except Exception as e:
            logger.error(f"Scholarly error: {e}")
            raise e

        return papers

    async def fetch_papers(
        self,
        query: str,
        limit: int = 20, # Keep limit low to avoid blocks
        year_start: int = 2020,
        year_end: int = 2026,
        min_citations: int = 0,
        on_progress: Optional[callable] = None,
    ) -> list[dict]:
        """
        Fetch papers from Google Scholar (Async wrapper).
        """
        logger.info(f"Requesting Google Scholar for: '{query}' (limit={limit})")
        
        # Run synchronous code in thread
        papers = await asyncio.to_thread(
            self._fetch_sync, 
            query, 
            limit, 
            year_start, 
            year_end
        )
        
        # Post-filter by min_citations
        papers = [p for p in papers if p.get("citation_count", 0) >= min_citations]
        
        logger.info(f"✅ Google Scholar Fetched {len(papers)} papers")
        
        if on_progress:
            on_progress(len(papers), len(papers)) # We don't know total easily
            
        return papers
