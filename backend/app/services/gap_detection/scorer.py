"""
Gap scoring algorithm — quantifies opportunity value of each gap (0-10).
"""

import numpy as np
from loguru import logger


class GapScorer:
    """Score gaps on a 0-10 scale based on novelty, feasibility, impact, and demand."""

    def __init__(
        self,
        w_novelty: float = 0.30,
        w_feasibility: float = 0.20,
        w_impact: float = 0.30,
        w_demand: float = 0.20,
    ):
        """
        Args:
            w_novelty: Weight for novelty score
            w_feasibility: Weight for feasibility score
            w_impact: Weight for impact score
            w_demand: Weight for demand/interest score
        """
        self.w_novelty = w_novelty
        self.w_feasibility = w_feasibility
        self.w_impact = w_impact
        self.w_demand = w_demand

    def score_gaps(self, gaps: list[dict], all_topics: list[dict] = None) -> list[dict]:
        """
        Score all gaps and return them sorted by score.

        Args:
            gaps: List of gap dicts from GapDetector
            all_topics: All topics for normalization context

        Returns:
            Gaps with gap_score, novelty_score, feasibility_score, impact_score, demand_score
        """
        if not gaps:
            return gaps

        logger.info(f"Scoring {len(gaps)} gaps...")

        # Compute normalization bounds from all topics
        max_papers = max(
            (t.get("paper_count", 0) for t in (all_topics or [])), default=100
        )
        max_citations = max(
            (t.get("avg_citations", 0) for t in (all_topics or [])), default=100
        )

        for gap in gaps:
            novelty = self._calc_novelty(gap, max_papers)
            feasibility = self._calc_feasibility(gap, max_papers)
            impact = self._calc_impact(gap, max_citations)
            demand = self._calc_demand(gap)

            gap_score = (
                self.w_novelty * novelty
                + self.w_feasibility * feasibility
                + self.w_impact * impact
                + self.w_demand * demand
            )

            gap["novelty_score"] = round(novelty, 2)
            gap["feasibility_score"] = round(feasibility, 2)
            gap["impact_score"] = round(impact, 2)
            gap["demand_score"] = round(demand, 2)
            gap["gap_score"] = round(gap_score, 2)

        gaps.sort(key=lambda g: g["gap_score"], reverse=True)
        logger.info(f"✅ Gaps scored. Top score: {gaps[0]['gap_score']}")
        return gaps

    def _calc_novelty(self, gap: dict, max_papers: int) -> float:
        """
        Novelty: inverse of research density.
        Fewer papers = more novel = higher score.
        """
        paper_count = gap.get("paper_count", 0)

        if gap["gap_type"] == "research":
            # Research gaps are novel by nature
            return min(10, 10 * (1 - paper_count / max(max_papers, 1)))
        elif gap["gap_type"] == "implementation":
            # Implementation gaps: novelty comes from lack of code
            repo_count = gap.get("repo_count", 0)
            return min(10, max(3, 10 - repo_count * 2))
        elif gap["gap_type"] == "cross_domain":
            # Cross-domain: overlap papers indicate novelty
            overlap = gap.get("paper_count", 0)  # overlap count for cross-domain
            return min(10, max(5, 10 - overlap * 2))
        return 5.0

    def _calc_feasibility(self, gap: dict, max_papers: int) -> float:
        """
        Feasibility: can someone actually pursue this gap?
        Higher when related work exists (foundation to build on).
        """
        if gap["gap_type"] == "implementation":
            # More papers = easier to implement (more reference material)
            paper_count = gap.get("paper_count", 0)
            return min(10, paper_count / max(max_papers / 10, 1) * 10)
        elif gap["gap_type"] == "research":
            # Some existing work = more feasible than completely new field
            paper_count = gap.get("paper_count", 0)
            if paper_count >= 5:
                return 7.0
            elif paper_count >= 2:
                return 5.0
            else:
                return 3.0
        elif gap["gap_type"] == "cross_domain":
            # Both parent topics have papers = methods available
            return 7.0
        return 5.0

    def _calc_impact(self, gap: dict, max_citations: float) -> float:
        """
        Impact: how important is this gap?
        Based on citation trajectory and growth.
        """
        growth_rate = gap.get("growth_rate", 0.0)
        avg_citations = gap.get("avg_citations", 0.0)
        trend = gap.get("trend", "unknown")

        score = 5.0  # Base score

        # Growth bonus
        if trend == "emerging":
            score += 3.0
        elif trend == "growing":
            score += 2.0
        elif trend == "declining":
            score -= 2.0

        # Citation bonus (normalized)
        if max_citations > 0:
            citation_bonus = (avg_citations / max_citations) * 3.0
            score += citation_bonus

        return min(10, max(0, score))

    def _calc_demand(self, gap: dict) -> float:
        """
        Demand: how much interest is there?
        Based on implementation signals, stars, and growth.
        """
        if gap["gap_type"] == "implementation":
            # High demand if papers have many citations but few repos
            paper_count = gap.get("paper_count", 0)
            total_stars = gap.get("total_stars", 0)

            demand = min(10, paper_count / 5)  # More papers = more demand
            if total_stars > 0:
                demand = min(10, demand + total_stars / 100)
            return demand

        elif gap["gap_type"] == "research":
            # Demand based on growth and trend
            growth = gap.get("growth_rate", 0.0)
            if growth > 50:
                return 8.0
            elif growth > 20:
                return 6.0
            return 4.0

        elif gap["gap_type"] == "cross_domain":
            # Demand based on parent topic sizes
            evidence = gap.get("evidence", {})
            t1_papers = evidence.get("topic_1_papers", 0)
            t2_papers = evidence.get("topic_2_papers", 0)
            return min(10, (t1_papers + t2_papers) / 20)

        return 5.0
