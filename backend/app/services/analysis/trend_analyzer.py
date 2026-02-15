"""
Temporal trend analysis — identifies emerging, growing, stable, and declining topics.
"""

from collections import Counter, defaultdict

import numpy as np
from loguru import logger


class TrendAnalyzer:
    """Analyze temporal trends in research topics."""

    def analyze_trends(self, topics: list[dict]) -> list[dict]:
        """
        For each topic, calculate growth rate and classify its trend.

        Args:
            topics: List of topic dicts (from TopicExtractor) with year_distribution

        Returns:
            Updated topics with 'growth_rate' and 'trend' fields
        """
        logger.info(f"Analyzing trends for {len(topics)} topics...")

        for topic in topics:
            year_dist = topic.get("year_distribution", {})
            if not year_dist:
                topic["growth_rate"] = 0.0
                topic["trend"] = "unknown"
                continue

            # Convert string keys to int
            year_dist = {int(k): v for k, v in year_dist.items()}

            growth_rate = self._calculate_growth_rate(year_dist)
            trend = self._classify_trend(year_dist, growth_rate)

            topic["growth_rate"] = round(growth_rate, 2)
            topic["trend"] = trend

        logger.info("✅ Trend analysis complete")
        return topics

    def _calculate_growth_rate(self, year_dist: dict[int, int]) -> float:
        """
        Calculate year-over-year growth rate.

        Uses the last 3 years vs the 3 years before that.
        """
        if not year_dist:
            return 0.0

        years = sorted(year_dist.keys())
        if len(years) < 2:
            return 0.0

        max_year = max(years)

        # Recent period: last 2 years
        recent = sum(year_dist.get(y, 0) for y in range(max_year - 1, max_year + 1))

        # Earlier period: 2 years before that
        earlier = sum(year_dist.get(y, 0) for y in range(max_year - 3, max_year - 1))

        if earlier == 0:
            return 100.0 if recent > 0 else 0.0

        return ((recent - earlier) / earlier) * 100

    def _classify_trend(self, year_dist: dict[int, int], growth_rate: float) -> str:
        """
        Classify a topic's trend.

        Categories:
            - emerging: Few papers but accelerating growth (new topic)
            - growing: >30% YoY increase
            - stable: -30% to +30% change
            - declining: >30% decrease
        """
        total_papers = sum(year_dist.values())
        years = sorted(year_dist.keys())

        if not years:
            return "unknown"

        max_year = max(years)

        # Check if it's emerging (mostly recent papers)
        recent_papers = sum(year_dist.get(y, 0) for y in range(max_year - 1, max_year + 1))
        recent_ratio = recent_papers / total_papers if total_papers > 0 else 0

        if total_papers < 15 and recent_ratio > 0.6 and growth_rate > 0:
            return "emerging"
        elif growth_rate > 30:
            return "growing"
        elif growth_rate < -30:
            return "declining"
        else:
            return "stable"

    def get_trend_data(self, topics: list[dict]) -> dict:
        """
        Generate trend visualization data.

        Returns:
            {
                topic_label: {year: count, ...},
                ...
            }
        """
        trend_data = {}
        for topic in topics:
            year_dist = topic.get("year_distribution", {})
            if year_dist:
                trend_data[topic["label"]] = {
                    "year_distribution": year_dist,
                    "growth_rate": topic.get("growth_rate", 0),
                    "trend": topic.get("trend", "unknown"),
                    "paper_count": topic.get("paper_count", 0),
                }
        return trend_data
