"""
OpenAlex API connector — fetches academic papers with high rate limits.
"""

import asyncio
import json
import urllib.parse
from typing import Optional

import httpx
from loguru import logger

from app.config import settings

BASE_URL = "https://api.openalex.org/works"


class OpenAlexConnector:
    """Fetch papers from OpenAlex API."""

    def __init__(self):
        self.headers = {
            "User-Agent": f"GapFinder/1.0 ({settings.openalex_email or 'mailto:team@gapfinder.app'})"
        }
        if settings.openalex_email:
            self.headers["From"] = settings.openalex_email

    async def fetch_papers(
        self,
        query: str,
        limit: int = 100,
        year_start: int = 2020,
        year_end: int = 2026,
        min_citations: int = 0,
        on_progress: Optional[callable] = None,
    ) -> list[dict]:
        """
        Fetch papers from OpenAlex.

        Args:
            query: Search query string
            limit: Maximum number of papers to fetch
            year_start: Minimum publication year
            year_end: Maximum publication year
            min_citations: Minimum citation count filter
            on_progress: Optional callback(fetched, total)
        """
        papers = []
        cursor = "*"
        per_page = 200  # Max per page for OpenAlex
        total_found = 0

        # Construct filters
        # 1. Fulltext search
        # 2. Year range
        # 3. Citation count
        # 4. English language (optional but good)
        
        # OpenAlex uses comma-separated filters
        filters = [
            f"from_publication_date:{year_start}-01-01",
            f"to_publication_date:{year_end}-12-31",
            f"cited_by_count:>{min_citations}",
            "has_abstract:true",
             "type:article" # Focus on articles
        ]
        
        filter_str = ",".join(filters)

        async with httpx.AsyncClient(timeout=30.0) as client:
            while len(papers) < limit:
                try:
                    params = {
                        "search": query,
                        "filter": filter_str,
                        "per-page": per_page,
                        "cursor": cursor,
                        # Select only needed fields to save bandwidth
                        "select": "id,title,publication_year,cited_by_count,primary_location,authorships,abstract_inverted_index,referenced_works,concepts"
                    }

                    url = BASE_URL
                    logger.info(f"Requesting OpenAlex: {url} | Query: '{query}'")

                    response = await client.get(url, params=params, headers=self.headers)
                    
                    if response.status_code == 429:
                         # Rare for OpenAlex but good to handle
                        logger.warning("⚠️ Rate limited by OpenAlex. Waiting 5s...")
                        await asyncio.sleep(5)
                        continue

                    response.raise_for_status()
                    data = response.json()

                    meta = data.get("meta", {})
                    results = data.get("results", [])
                    total_found = meta.get("count", 0)
                    next_cursor = meta.get("next_cursor")

                    if not results:
                        break

                    for work in results:
                        if len(papers) >= limit:
                            break
                        
                        # Reconstruct abstract from inverted index
                        abstract = self._reconstruct_abstract(work.get("abstract_inverted_index"))
                        if not abstract:
                            continue

                        # Extract authors
                        authors = [
                            a.get("author", {}).get("display_name", "")
                            for a in work.get("authorships", [])
                        ]
                        
                        # Extract venue
                        venue = work.get("primary_location", {}).get("source", {}).get("display_name", "")

                        # Extract fields of study (concepts)
                        concepts = [
                            c.get("display_name", "") 
                            for c in work.get("concepts", []) 
                            if c.get("score", 0) > 0.5
                        ]

                        cleaned = {
                            "id": work["id"].replace("https://openalex.org/", ""),
                            "title": work.get("title", ""),
                            "abstract": abstract,
                            "authors": json.dumps(authors),
                            "year": work.get("publication_year"),
                            "citation_count": work.get("cited_by_count", 0),
                            "venue": venue,
                            "url": work.get("id"),
                            "fields_of_study": json.dumps(concepts),
                            "references": json.dumps(
                                [ref.replace("https://openalex.org/", "") for ref in work.get("referenced_works", [])]
                            ),
                        }
                        papers.append(cleaned)

                    if on_progress:
                        on_progress(len(papers), total_found)

                    cursor = next_cursor
                    if not cursor:
                        break

                    # Polite pool allows 10 requests/second, so this is safe
                    await asyncio.sleep(0.2) 

                except httpx.HTTPStatusError as e:
                    logger.error(f"❌ OpenAlex HTTP Error: {e.response.status_code} - {e.response.text}")
                    raise e
                except httpx.RequestError as e:
                    logger.error(f"❌ OpenAlex Network Error: {e}")
                    raise e
                except Exception as e:
                    logger.error(f"❌ OpenAlex Unexpected Error: {e}")
                    raise e # Re-raise to trigger fallback in pipeline

        logger.info(f"✅ OpenAlex Fetched {len(papers)} papers for query: '{query}'")
        return papers[:limit]

    def _reconstruct_abstract(self, inverted_index: dict) -> str:
        """Reconstruct abstract from OpenAlex inverted index."""
        if not inverted_index:
            return ""
        
        # Create a list of (index, word) tuples
        word_index = []
        for word, indices in inverted_index.items():
            for index in indices:
                word_index.append((index, word))
        
        # Sort by index and join
        word_index.sort(key=lambda x: x[0])
        return " ".join([w[1] for w in word_index])
