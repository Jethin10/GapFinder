"""
Gap detection — identifies research, implementation, and cross-domain gaps.
"""

import json
from collections import Counter
from typing import Optional

import numpy as np
from loguru import logger


class GapDetector:
    """Identify different types of research gaps from analyzed topics."""

    def detect_gaps(
        self,
        topics: list[dict],
        repos: list[dict],
        papers: list[dict],
    ) -> list[dict]:
        """
        Detect research and implementation gaps.

        Gap types:
            - research: Few papers + few repos + growing trend
            - implementation: Many papers + few repos
            - cross_domain: Under-explored topic combinations
            - documentation: Papers + repos exist but poor discoverability

        Args:
            topics: Analyzed topics with trends
            repos: Repository data
            papers: Paper data

        Returns:
            List of gap dicts sorted by score
        """
        logger.info(f"Detecting gaps from {len(topics)} topics...")

        gaps = []

        # 1. Implementation gaps — well-researched but unimplemented
        impl_gaps = self._detect_implementation_gaps(topics, repos)
        gaps.extend(impl_gaps)

        # 2. Research gaps — under-studied but emerging
        research_gaps = self._detect_research_gaps(topics)
        gaps.extend(research_gaps)

        # 3. Cross-domain gaps — under-explored topic combinations
        cross_gaps = self._detect_cross_domain_gaps(topics)
        gaps.extend(cross_gaps)

        # Sort by score descending
        gaps.sort(key=lambda g: g["gap_score"], reverse=True)

        logger.info(f"✅ Detected {len(gaps)} gaps "
                     f"({len(impl_gaps)} implementation, "
                     f"{len(research_gaps)} research, "
                     f"{len(cross_gaps)} cross-domain)")

        return gaps

    def _detect_implementation_gaps(
        self, topics: list[dict], repos: list[dict]
    ) -> list[dict]:
        """Find topics with many papers but few implementations."""
        gaps = []

        # Build keyword → repo mapping for matching
        repo_keywords = []
        for repo in repos:
            keywords = set()
            if repo.get("description"):
                keywords.update(repo["description"].lower().split())
            topics_list = repo.get("topics", "[]")
            if isinstance(topics_list, str):
                try:
                    topics_list = json.loads(topics_list)
                except (json.JSONDecodeError, TypeError):
                    topics_list = []
            keywords.update(t.lower() for t in topics_list)
            if repo.get("readme_content"):
                keywords.update(repo["readme_content"].lower().split()[:200])
            repo_keywords.append(keywords)

        for topic in topics:
            paper_count = topic.get("paper_count", 0)
            keywords = [k.lower() for k in topic.get("keywords", [])]

            if paper_count < 15:
                continue  # Need enough papers to call it "well-researched"

            # Match repos to this topic
            matched_repos = 0
            total_stars = 0
            for i, rk in enumerate(repo_keywords):
                # Check if any topic keyword appears in the repo
                if any(kw in rk for kw in keywords):
                    matched_repos += 1
                    total_stars += repos[i].get("stars", 0)

            # Implementation gap: many papers, few repos
            if matched_repos < 5:
                gap = {
                    "gap_type": "implementation",
                    "title": f"{topic['label']}",
                    "description": (
                        f"Well-researched area with {paper_count} papers "
                        f"but only {matched_repos} implementations found. "
                        f"High opportunity for building production-ready tools."
                    ),
                    "paper_count": paper_count,
                    "repo_count": matched_repos,
                    "total_stars": total_stars,
                    "keywords": keywords,
                    "topic_id": topic.get("cluster_id"),
                    "trend": topic.get("trend", "unknown"),
                    "growth_rate": topic.get("growth_rate", 0.0),
                    "avg_citations": topic.get("avg_citations", 0.0),
                    "evidence": {
                        "paper_count": paper_count,
                        "repo_count": matched_repos,
                        "total_stars": total_stars,
                        "trend": topic.get("trend"),
                        "growth_rate": topic.get("growth_rate"),
                        "avg_citations": topic.get("avg_citations"),
                        "top_keywords": keywords[:5],
                    },
                }
                gap["gap_score"] = 0.0  # Will be scored by GapScorer
                gaps.append(gap)

        return gaps

    def _detect_research_gaps(self, topics: list[dict]) -> list[dict]:
        """Find emerging or under-studied research areas."""
        gaps = []

        for topic in topics:
            paper_count = topic.get("paper_count", 0)
            trend = topic.get("trend", "unknown")
            growth_rate = topic.get("growth_rate", 0.0)

            # Research gap: few papers but growing or emerging
            if paper_count < 15 and trend in ("emerging", "growing"):
                gap = {
                    "gap_type": "research",
                    "title": f"{topic['label']}",
                    "description": (
                        f"Emerging research area with only {paper_count} papers "
                        f"but {growth_rate:.0f}% growth rate. "
                        f"High potential for novel contributions."
                    ),
                    "paper_count": paper_count,
                    "repo_count": 0,
                    "keywords": topic.get("keywords", []),
                    "topic_id": topic.get("cluster_id"),
                    "trend": trend,
                    "growth_rate": growth_rate,
                    "avg_citations": topic.get("avg_citations", 0.0),
                    "evidence": {
                        "paper_count": paper_count,
                        "trend": trend,
                        "growth_rate": growth_rate,
                        "avg_citations": topic.get("avg_citations"),
                        "year_distribution": topic.get("year_distribution", {}),
                    },
                    "gap_score": 0.0,
                }
                gaps.append(gap)

        return gaps

    def _detect_cross_domain_gaps(self, topics: list[dict]) -> list[dict]:
        """Find under-explored topic combinations."""
        gaps = []

        if len(topics) < 3:
            return gaps

        # Pick the top topics by paper count
        top_topics = sorted(topics, key=lambda t: t["paper_count"], reverse=True)[:10]

        # Check all pairs for potential cross-domain opportunities
        for i in range(len(top_topics)):
            for j in range(i + 1, len(top_topics)):
                t1 = top_topics[i]
                t2 = top_topics[j]

                # Check if papers overlap (few papers combining both topics)
                idx_set1 = set(t1.get("paper_indices", []))
                idx_set2 = set(t2.get("paper_indices", []))
                overlap = len(idx_set1 & idx_set2)
                combined = len(idx_set1 | idx_set2)

                # Cross-domain gap: two big topics with minimal overlap
                if (
                    combined > 30
                    and overlap < 3
                    and t1["paper_count"] > 10
                    and t2["paper_count"] > 10
                ):
                    gap = {
                        "gap_type": "cross_domain",
                        "title": f"{t1['label']} × {t2['label']}",
                        "description": (
                            f"Two well-studied topics ({t1['paper_count']} and "
                            f"{t2['paper_count']} papers) with only {overlap} "
                            f"papers combining both. Potential for transfer methods."
                        ),
                        "paper_count": overlap,
                        "repo_count": 0,
                        "keywords": (t1.get("keywords", [])[:3] +
                                     t2.get("keywords", [])[:3]),
                        "topic_id": None,
                        "trend": "potential",
                        "growth_rate": 0.0,
                        "evidence": {
                            "topic_1": t1["label"],
                            "topic_1_papers": t1["paper_count"],
                            "topic_2": t2["label"],
                            "topic_2_papers": t2["paper_count"],
                            "overlap_papers": overlap,
                        },
                        "gap_score": 0.0,
                    }
                    gaps.append(gap)

        # Limit cross-domain gaps to top 5
        return gaps[:5]
