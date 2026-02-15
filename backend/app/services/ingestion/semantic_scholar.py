"""
Semantic Scholar API connector — fetches academic papers.
"""

import asyncio
import json
from typing import Optional

import httpx
from loguru import logger

from app.config import settings

BASE_URL = "https://api.semanticscholar.org/graph/v1"
FIELDS = "paperId,title,abstract,year,citationCount,authors,venue,fieldsOfStudy,references"


class SemanticScholarConnector:
    """Fetch papers from the Semantic Scholar API with retry and rate-limit handling."""

    def __init__(self):
        self.headers = {}
        if settings.semantic_scholar_api_key:
            self.headers["x-api-key"] = settings.semantic_scholar_api_key

    async def fetch_papers(
        self,
        query: str,
        limit: int = 5000,
        year_start: int = 2020,
        year_end: int = 2026,
        min_citations: int = 0,
        on_progress: Optional[callable] = None,
    ) -> list[dict]:
        """
        Fetch papers from Semantic Scholar.

        Args:
            query: Search query string
            limit: Maximum number of papers to fetch
            year_start: Minimum publication year
            year_end: Maximum publication year
            min_citations: Minimum citation count filter
            on_progress: Optional callback(fetched, total, status_msg) for progress updates
        
        Returns:
            List of paper dictionaries
        """
        papers = []
        offset = 0
        batch_size = 100
        total = limit

        async with httpx.AsyncClient(timeout=10.0) as client:
            logger.info(f"Using Semantic Scholar API Key: {'Yes' if self.headers.get('x-api-key') else 'No (Free Tier)'}")
            
            while len(papers) < limit:
                try:
                    params = {
                        "query": query,
                        "offset": offset,
                        "limit": batch_size,
                        "fields": FIELDS,
                        "year": f"{year_start}-{year_end}",
                    }
                    
                    url = f"{BASE_URL}/paper/search"
                    logger.info(f"Requesting: {url} | Params: query='{query}', offset={offset}")

                    response = await client.get(
                        url,
                        params=params,
                        headers=self.headers,
                    )

                    if response.status_code == 429:
                        wait_time = 5 # Fail fast (fallback to DB) instead of waiting 60s
                        logger.warning(f"⚠️ Rate limited by Semantic Scholar (429). Waiting {wait_time}s...")
                        if on_progress:
                            on_progress(len(papers), total, f"Rate limited (429), waiting {wait_time}s...")
                        await asyncio.sleep(wait_time)
                        continue
                    
                    if response.status_code != 200:
                        logger.error(f"❌ API Error {response.status_code}: {response.text}")
                        response.raise_for_status()

                    data = response.json()

                    total = min(data.get("total", 0), limit)
                    batch = data.get("data", [])
                    
                    logger.info(f"  Got batch of {len(batch)} items. Total available: {data.get('total')}")

                    if not batch:
                        logger.warning("  Batch empty. Stopping fetch.")
                        break

                    # Filter and clean papers
                    for paper in batch:
                        if not paper.get("abstract"):
                            continue  # Skip papers without abstracts
                        if paper.get("citationCount", 0) < min_citations:
                            continue

                        cleaned = {
                            "id": paper["paperId"],
                            "title": paper.get("title", ""),
                            "abstract": paper.get("abstract", ""),
                            "authors": json.dumps(
                                [a.get("name", "") for a in paper.get("authors", [])]
                            ),
                            "year": paper.get("year"),
                            "citation_count": paper.get("citationCount", 0),
                            "venue": paper.get("venue", ""),
                            "url": f"https://www.semanticscholar.org/paper/{paper['paperId']}",
                            "fields_of_study": json.dumps(
                                paper.get("fieldsOfStudy", [])
                            ),
                            "references": json.dumps(
                                [
                                    ref.get("paperId", "")
                                    for ref in paper.get("references", [])
                                    if ref.get("paperId")
                                ]
                            ),
                        }
                        papers.append(cleaned)

                    offset += batch_size

                    if on_progress:
                        on_progress(len(papers), total)

                    logger.info(
                        f"Fetched {len(papers)}/{total} valid papers (offset={offset})"
                    )

                    # Rate-limit: 1 req/sec limit (sleep 1.5s to be extremely safe/polite)
                    await asyncio.sleep(1.5)
                    
                    # Safety break to avoid infinite loops
                    if offset > 10000:
                        logger.warning("Reached 10k offset limit. Stopping.")
                        break

                except httpx.TimeoutException:
                    logger.warning(f"⏰ Timeout at offset {offset}. Retrying in 5s...")
                    await asyncio.sleep(5)
                    continue
                except httpx.HTTPStatusError as e:
                    logger.error(f"HTTP error: {e.response.status_code}")
                    if e.response.status_code >= 500:
                        await asyncio.sleep(10)
                        continue
                    break
                except Exception as e:
                    logger.error(f"Unexpected error fetching papers: {e}")
                    break

        logger.info(f"✅ Fetched total {len(papers)} papers for query: '{query}'")
        return papers[:limit]
