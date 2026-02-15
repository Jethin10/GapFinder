"""
Citation network analysis using NetworkX.
"""

import json
from collections import Counter
from typing import Optional

import networkx as nx
import numpy as np
from loguru import logger


class CitationNetworkAnalyzer:
    """Build and analyze citation networks from paper data."""

    def __init__(self):
        self.graph: Optional[nx.DiGraph] = None

    def build_network(self, papers: list[dict]) -> nx.DiGraph:
        """
        Build a directed citation graph.

        Nodes = papers, Edges = citations (A → B means A cites B).

        Args:
            papers: List of paper dicts with 'id' and 'references'

        Returns:
            NetworkX DiGraph
        """
        logger.info(f"Building citation network from {len(papers)} papers...")

        self.graph = nx.DiGraph()

        # Create a set of all paper IDs in our dataset for fast lookup
        paper_ids = {p["id"] for p in papers}

        # Add nodes
        for paper in papers:
            self.graph.add_node(
                paper["id"],
                title=paper.get("title", ""),
                year=paper.get("year", 0),
                citations=paper.get("citation_count", 0),
                topic_id=paper.get("topic_id"),
            )

        # Add edges (only between papers in our dataset)
        edge_count = 0
        for paper in papers:
            refs_str = paper.get("references", "[]")
            if isinstance(refs_str, str):
                try:
                    refs = json.loads(refs_str)
                except (json.JSONDecodeError, TypeError):
                    refs = []
            else:
                refs = refs_str or []

            for ref_id in refs:
                if ref_id in paper_ids:
                    self.graph.add_edge(paper["id"], ref_id)
                    edge_count += 1

        logger.info(
            f"✅ Citation network: {self.graph.number_of_nodes()} nodes, "
            f"{edge_count} edges"
        )
        return self.graph

    def calculate_metrics(self) -> dict:
        """
        Calculate network metrics.

        Returns:
            Dictionary of metric name → {node_id: score}
        """
        if self.graph is None or self.graph.number_of_nodes() == 0:
            return {}

        logger.info("Calculating network metrics...")

        metrics = {}

        # In-degree (citation count within dataset)
        metrics["in_degree"] = dict(self.graph.in_degree())

        # Out-degree (reference count within dataset)
        metrics["out_degree"] = dict(self.graph.out_degree())

        # PageRank (influence score)
        try:
            metrics["pagerank"] = nx.pagerank(self.graph, alpha=0.85, max_iter=100)
        except Exception:
            metrics["pagerank"] = {}

        # Betweenness centrality (bridge papers)
        if self.graph.number_of_nodes() < 5000:
            try:
                metrics["betweenness"] = nx.betweenness_centrality(self.graph)
            except Exception:
                metrics["betweenness"] = {}
        else:
            # Approximate for large networks
            try:
                metrics["betweenness"] = nx.betweenness_centrality(
                    self.graph, k=min(500, self.graph.number_of_nodes())
                )
            except Exception:
                metrics["betweenness"] = {}

        logger.info("✅ Network metrics calculated")
        return metrics

    def find_communities(self) -> dict[str, int]:
        """
        Detect communities using Louvain method.

        Returns:
            {node_id: community_id}
        """
        if self.graph is None:
            return {}

        try:
            import community as community_louvain

            # Convert to undirected for community detection
            undirected = self.graph.to_undirected()
            partition = community_louvain.best_partition(undirected)
            n_communities = len(set(partition.values()))
            logger.info(f"✅ Found {n_communities} communities")
            return partition
        except Exception as e:
            logger.warning(f"Community detection failed: {e}")
            return {}

    def get_foundational_papers(self, top_n: int = 10) -> list[str]:
        """Get the most influential (highest PageRank) papers."""
        if self.graph is None:
            return []

        try:
            pagerank = nx.pagerank(self.graph, alpha=0.85)
            sorted_papers = sorted(pagerank.items(), key=lambda x: x[1], reverse=True)
            return [paper_id for paper_id, _ in sorted_papers[:top_n]]
        except Exception:
            # Fallback to in-degree
            in_deg = dict(self.graph.in_degree())
            sorted_papers = sorted(in_deg.items(), key=lambda x: x[1], reverse=True)
            return [paper_id for paper_id, _ in sorted_papers[:top_n]]

    def get_isolated_papers(self) -> list[str]:
        """Get papers with no citations within the dataset (degree 0)."""
        if self.graph is None:
            return []

        return [
            node
            for node in self.graph.nodes()
            if self.graph.degree(node) == 0
        ]

    def get_visualization_data(self, topics: list[dict] = None) -> dict:
        """
        Generate visualization-friendly data for D3.js.

        Returns:
            {nodes: [...], edges: [...]}
        """
        if self.graph is None:
            return {"nodes": [], "edges": []}

        # Build topic lookup
        paper_topic = {}
        if topics:
            for i, topic in enumerate(topics):
                for idx in topic.get("paper_indices", []):
                    # We need paper_id, not index — the caller should map this
                    pass

        nodes = []
        for node_id in self.graph.nodes():
            data = self.graph.nodes[node_id]
            nodes.append({
                "id": node_id,
                "label": (data.get("title", "")[:60] + "...") if len(data.get("title", "")) > 60 else data.get("title", ""),
                "year": data.get("year", 0),
                "citations": data.get("citations", 0),
                "in_degree": self.graph.in_degree(node_id),
                "topic_id": data.get("topic_id"),
            })

        edges = []
        for source, target in self.graph.edges():
            edges.append({"source": source, "target": target})

        return {"nodes": nodes, "edges": edges}
