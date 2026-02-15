"""
GitHub API connector — fetches ML-related repositories.
"""

import asyncio
import base64
import json
from datetime import datetime, timedelta
from typing import Optional

import httpx
from loguru import logger

from app.config import settings

BASE_URL = "https://api.github.com"


class GitHubConnector:
    """Fetch repositories from GitHub API with authentication and filtering."""

    def __init__(self):
        self.headers = {
            "Accept": "application/vnd.github.v3+json",
        }
        if settings.github_token:
            self.headers["Authorization"] = f"token {settings.github_token}"

    async def fetch_repos(
        self,
        query: str,
        min_stars: int = 10,
        limit: int = 1000,
        on_progress: Optional[callable] = None,
    ) -> list[dict]:
        """
        Fetch relevant GitHub repositories.

        Args:
            query: Search query
            min_stars: Minimum star count
            limit: Max repos to fetch
            on_progress: Optional callback(fetched, total)

        Returns:
            List of repository dictionaries
        """
        repos = []
        page = 1
        per_page = 100

        # Build search query with ML-specific filters
        search_query = (
            f"{query} topic:machine-learning language:python stars:>={min_stars}"
        )

        # Only repos updated in last 2 years
        two_years_ago = (datetime.now() - timedelta(days=730)).strftime("%Y-%m-%d")
        search_query += f" pushed:>{two_years_ago}"

        async with httpx.AsyncClient(timeout=30.0) as client:
            while len(repos) < limit:
                try:
                    response = await client.get(
                        f"{BASE_URL}/search/repositories",
                        params={
                            "q": search_query,
                            "sort": "stars",
                            "order": "desc",
                            "per_page": per_page,
                            "page": page,
                        },
                        headers=self.headers,
                    )

                    if response.status_code == 403:
                        # Rate limit — check reset time
                        reset_time = int(
                            response.headers.get("X-RateLimit-Reset", 0)
                        )
                        wait_time = max(0, reset_time - int(datetime.now().timestamp()))
                        logger.warning(
                            f"GitHub rate limited. Waiting {wait_time}s..."
                        )
                        await asyncio.sleep(wait_time + 1)
                        continue

                    response.raise_for_status()
                    data = response.json()

                    items = data.get("items", [])
                    total = min(data.get("total_count", 0), limit)

                    if not items:
                        break

                    for repo in items:
                        cleaned = {
                            "id": str(repo["id"]),
                            "name": repo["name"],
                            "full_name": repo["full_name"],
                            "description": repo.get("description", ""),
                            "stars": repo.get("stargazers_count", 0),
                            "forks": repo.get("forks_count", 0),
                            "language": repo.get("language", ""),
                            "topics": json.dumps(repo.get("topics", [])),
                            "last_updated": repo.get("pushed_at"),
                            "repo_created_at": repo.get("created_at"),
                            "url": repo.get("html_url", ""),
                        }
                        repos.append(cleaned)

                    page += 1

                    if on_progress:
                        on_progress(len(repos), total)

                    logger.info(f"Fetched {len(repos)}/{total} repos (page={page})")

                    # Rate-limit: GitHub allows 10 search req/min for authenticated
                    await asyncio.sleep(2.0)

                except httpx.TimeoutException:
                    logger.warning(f"Timeout on page {page}, retrying...")
                    await asyncio.sleep(5)
                    continue
                except Exception as e:
                    logger.error(f"Error fetching repos: {e}")
                    break

        # Fetch README for each repo (top N only, to save API calls)
        readme_limit = min(len(repos), 200)
        logger.info(f"Fetching READMEs for top {readme_limit} repos...")

        async with httpx.AsyncClient(timeout=15.0) as client:
            for i, repo in enumerate(repos[:readme_limit]):
                try:
                    response = await client.get(
                        f"{BASE_URL}/repos/{repo['full_name']}/readme",
                        headers=self.headers,
                    )
                    if response.status_code == 200:
                        content = response.json().get("content", "")
                        encoding = response.json().get("encoding", "")
                        if encoding == "base64" and content:
                            decoded = base64.b64decode(content).decode(
                                "utf-8", errors="ignore"
                            )
                            # Truncate long READMEs
                            repo["readme_content"] = decoded[:5000]
                        else:
                            repo["readme_content"] = ""
                    else:
                        repo["readme_content"] = ""

                    await asyncio.sleep(0.5)
                except Exception:
                    repo["readme_content"] = ""

        logger.info(f"✅ Fetched total {len(repos)} repos for query: '{query}'")
        return repos[:limit]
