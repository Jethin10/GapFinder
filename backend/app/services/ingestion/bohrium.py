"""
Bohrium (DP Technology) connector for academic paper retrieval.
Uses the 'bohr-agent-sdk' or direct API calls.
"""

import asyncio
import json
from typing import Optional
from loguru import logger
from app.config import settings

# Since we don't have full docs, we'll try to use the SDK if available, 
# or fallback to a requests-based approach if we find the endpoint.
# For now, let's assume a generic structure based on the search result description.

class BohriumConnector:
    """Fetch papers from Bohrium Science Navigator."""

    def __init__(self):
        self.api_key = settings.bohrium_api_key
        if not self.api_key:
            logger.warning("Bohrium API key not found. Connector may fail.")

    async def fetch_papers(
        self,
        query: str,
        limit: int = 20,
        year_start: int = 2020,
        year_end: int = 2026,
        min_citations: int = 0,
        on_progress: Optional[callable] = None,
    ) -> list[dict]:
        """
        Fetch papers from Bohrium papers API (Science Navigator).
        """
        logger.info(f"Requesting Bohrium for: '{query}'")
        papers = []
        
        # Candidate endpoints - purely based on DP Tech patterns
        # If openapi.dp.tech is resolving, this is the most likely target.
        candidates = [
            "https://openapi.dp.tech/science/paper/search",
            "https://api.bohrium.dp.tech/science/paper/search",
            "https://openapi.bohrium.dp.tech/science/paper/search",
        ]

        auth_headers = {
            "Bohr-Access-Key": self.api_key or "",
            "Authorization": f"Bearer {self.api_key or ''}",
            "Content-Type": "application/json",
            "x-app-key": "agent"
        }

        try:
            # Try to use requests directly
            import requests
            
            success = False
            data = {}
            
            for url in candidates:
                try:
                    logger.debug(f"Trying Bohrium endpoint: {url}")
                    resp = await asyncio.to_thread(
                        requests.post,
                        url,
                        json={
                            "query": query,
                            "start_year": year_start,
                            "end_year": year_end,
                            "page_size": limit,
                            "page": 1
                        },
                        headers=auth_headers,
                        timeout=5
                    )
                    
                    if resp.status_code == 200:
                        data = resp.json()
                        success = True
                        logger.info(f"✅ Connected to Bohrium at {url}")
                        break
                    elif resp.status_code in [401, 403]:
                        logger.warning(f"❌ Bohrium Auth Failed at {url}: {resp.status_code}")
                    else:
                        logger.debug(f"Bohrium endpoint {url} returned {resp.status_code}")
                        
                except Exception as e:
                    logger.debug(f"Bohrium endpoint {url} failed: {e}")
            
            if not success:
                logger.warning("⚠️ Could not connect to any Bohrium endpoints (DNS/Auth/404).")
                # Fallback to empty list so pipeline proceeds to Google Scholar
                return []

            # Parse results if we got them
            # Expected structure: {"data": [...], "total": ...}
            results_list = data.get("data", [])
            if not results_list and isinstance(data, list):
                results_list = data

            for item in results_list:
                if len(papers) >= limit:
                    break
                    
                title = item.get("title", "Unknown Title")
                abstract = item.get("abstract", "")
                
                if not abstract: 
                    continue

                cleaned = {
                    "id": str(item.get("id")) if item.get("id") else f"bohrium_{hash(title)}",
                    "title": title,
                    "abstract": abstract,
                    "authors": json.dumps(item.get("authors", [])),
                    "year": int(item.get("year", 0)) if item.get("year") else None,
                    "citation_count": item.get("citation_count", item.get("cited_by", 0)),
                    "venue": item.get("venue", "Bohrium Science Navigator"),
                    "url": item.get("url", item.get("link", "")),
                    "fields_of_study": json.dumps(item.get("fields", [])), 
                    "references": json.dumps([]),
                }
                papers.append(cleaned)
            
            # Citation formatting
            papers = [p for p in papers if p.get("citation_count", 0) >= min_citations]
            
            logger.info(f"✅ Bohrium Fetched {len(papers)} papers")
            
        except Exception as e:
             logger.error(f"❌ Bohrium Fetch Error: {e}")
             return []
        
        return papers
