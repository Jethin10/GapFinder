"""
Topic extraction via UMAP dimensionality reduction + HDBSCAN clustering + TF-IDF labeling.
"""

from collections import Counter
from typing import Optional

import numpy as np
from loguru import logger
from sklearn.feature_extraction.text import TfidfVectorizer
from app.services.question_gen.llm_generator import QuestionGenerator


class TopicExtractor:
    """Extract coherent topics from paper embeddings using clustering."""

    def __init__(self, min_cluster_size: int = 10, min_samples: int = 5):
        self.min_cluster_size = min_cluster_size
        self.min_samples = min_samples

    async def extract_topics(
        self,
        embeddings: np.ndarray,
        texts: list[str],
        paper_data: list[dict],
        n_components: int = 15,
    ) -> list[dict]:
        """
        Extract topics from embeddings.

        Args:
            embeddings: Paper embeddings (n_papers, dim)
            texts: Paper abstracts
            paper_data: Full paper dictionaries
            n_components: UMAP target dimensions

        Returns:
            List of topic dicts with label, keywords, papers, stats
        """
        import umap
        from sklearn.cluster import HDBSCAN

        logger.info(f"Extracting topics from {len(texts)} papers...")
        
        # Initialize LLM for labeling
        llm_gen = QuestionGenerator()

        # Step 1: Dimensionality reduction with UMAP
        n_samples = embeddings.shape[0]
        # UMAP needs n_components < n_samples - 2 roughly for spectral init
        # or just n_components < n_samples. Safe bet is min(n_components, n_samples - 2)
        # If samples are very small, UMAP might fail with spectral.
        
        safe_components = min(n_components, n_samples - 2)
        if safe_components < 2:
            safe_components = 2 # Minimum for 2D visualization if possible, or just 1?
            # actually if n_samples < 5, UMAP is overkill.
            
        logger.info("Running UMAP dimensionality reduction...")
        
        if n_samples < 5:
             logger.warning("Too few samples for UMAP. Skipping reduction.")
             reduced = embeddings # No reduction possible really
        else:
            try:
                # UMAP is CPU heavy, run in thread if blocking, but here we are already async
                # better to wrap in thread? Yes.
                import asyncio
                reducer = umap.UMAP(
                    n_components=safe_components,
                    metric="cosine",
                    n_neighbors=min(15, n_samples - 1),
                    min_dist=0.1,
                    random_state=42,
                    init="random" if n_samples < 20 else "spectral" # spectral crashes on small N
                )
                reduced = await asyncio.to_thread(reducer.fit_transform, embeddings)
                logger.info(f"UMAP: {embeddings.shape} → {reduced.shape}")
            except Exception as e:
                logger.error(f"UMAP failed: {e}. Using raw embeddings (truncated).")
                reduced = embeddings[:, :n_components]

        # Step 2: Cluster with HDBSCAN (sklearn built-in)
        logger.info("Running HDBSCAN clustering...")
        clusterer = HDBSCAN(
            min_cluster_size=self.min_cluster_size,
            min_samples=self.min_samples,
            metric="euclidean",
        )
        labels = clusterer.fit_predict(reduced)

        # Calculate n_clusters from HDBSCAN labels
        n_clusters = len(set(labels)) - (1 if -1 in labels else 0)
        noise_count = (labels == -1).sum()
        logger.info(f"HDBSCAN Found {n_clusters} clusters, {noise_count} noise points")

        if n_clusters < 1:
            logger.warning("HDBSCAN found no clusters. Falling back to K-Means...")
            from sklearn.cluster import KMeans
            
            # Simple fallback: K-Means with k=min(5, n_samples)
            n_clusters_target = min(5, n_samples)
            if n_clusters_target < 2:
                n_clusters_target = 1
                
            kmeans = KMeans(n_clusters=n_clusters_target, random_state=42, n_init=10)
            labels = kmeans.fit_predict(reduced)
            unique_labels = sorted(set(labels))
            logger.info(f"K-Means found {len(unique_labels)} clusters")
        else:
             unique_labels = sorted(set(labels))

        # Step 3: Extract keywords per cluster using TF-IDF
        topics = []
        
        for cluster_id in unique_labels:
            if cluster_id == -1:
                # noise point treatment: usually skipped, but if ONLY noise exists, we naturally fell back to KMeans above
                # If mixed, skip noise
                continue

            # Get papers in this cluster
            cluster_mask = labels == cluster_id
            cluster_indices = np.where(cluster_mask)[0]
            if len(cluster_indices) == 0:
                continue

            cluster_texts = [texts[i] for i in cluster_indices]
            cluster_papers = [paper_data[i] for i in cluster_indices]

            # Extract keywords via TF-IDF
            keywords = self._extract_keywords(cluster_texts, top_n=8)

            # Generate label via LLM (with fallback to keywords)
            label = await llm_gen.generate_topic_label(keywords, cluster_papers)
            logger.info(f"Cluster {cluster_id}: {label}")

            # Calculate stats
            years = [p.get("year", 0) for p in cluster_papers if p.get("year")]
            citations = [p.get("citation_count", 0) for p in cluster_papers]

            topic = {
                "cluster_id": int(cluster_id),
                "label": label,
                "keywords": keywords,
                "paper_count": len(cluster_papers),
                "paper_indices": [int(i) for i in cluster_indices],
                "papers": cluster_papers,
                "avg_citations": float(np.mean(citations)) if citations else 0.0,
                "total_citations": int(sum(citations)),
                "year_distribution": dict(Counter(years)),
                "min_year": min(years) if years else None,
                "max_year": max(years) if years else None,
            }
            topics.append(topic)
        
        # Final Safety Net: If somehow we still have 0 topics (e.g. all noise and fallback didn't trigger correctly?), force one
        if not topics and n_samples > 0:
             logger.warning("Still no topics found. Creating aggregate topic.")
             keywords = self._extract_keywords(texts, top_n=5)
             label = "General Overview"
             years = [p.get("year", 0) for p in paper_data if p.get("year")]
             citations = [p.get("citation_count", 0) for p in paper_data]
             
             topics.append({
                "cluster_id": 0,
                "label": label,
                "keywords": keywords,
                "paper_count": len(paper_data),
                "paper_indices": list(range(len(paper_data))),
                "papers": paper_data,
                "avg_citations": float(np.mean(citations)) if citations else 0.0,
                "total_citations": int(sum(citations)),
                "year_distribution": dict(Counter(years)),
                "min_year": min(years) if years else None,
                "max_year": max(years) if years else None,
             })

        # Sort by paper count descending
        topics.sort(key=lambda t: t["paper_count"], reverse=True)
        logger.info(f"✅ Extracted {len(topics)} topics")

        return topics

    def _extract_keywords(self, texts: list[str], top_n: int = 8) -> list[str]:
        """Extract top keywords from cluster texts using TF-IDF."""
        if not texts or len(texts) < 2:
            return []

        try:
            # Use 1-3 grams to capture phrases like "Graph Neural Networks"
            vectorizer = TfidfVectorizer(
                max_features=500,
                stop_words="english",
                ngram_range=(1, 3),
                min_df=1, # Allow unique terms in small clusters
                max_df=0.9,
            )
            tfidf_matrix = vectorizer.fit_transform(texts)
            feature_names = vectorizer.get_feature_names_out()

            # Average TF-IDF scores across all docs in cluster
            avg_scores = tfidf_matrix.mean(axis=0).A1
            top_indices = avg_scores.argsort()[-top_n*2:][::-1] # Get more candidates to filter
            candidates = [feature_names[i] for i in top_indices]
            
            # Deduplicate (e.g. remove "networks" if "neural networks" is present)
            final_keywords = []
            seen_tokens = set()
            
            for kw in candidates:
                # Remove special chars/numbers
                clean_kw = "".join([c for c in kw if c.isalpha() or c.isspace()])
                if len(clean_kw) < 3: 
                    continue
                    
                # Check for sub-string overlap with already selected longer phrases
                # But prefer longer phrases? No, TFIDF usually ranks specific phrases high.
                # Let's simple-dedup: check if similar word root exists
                tokens = set(clean_kw.split())
                overlap = len(tokens & seen_tokens)
                
                if overlap == 0:
                    final_keywords.append(clean_kw.title())
                    seen_tokens.update(tokens)
                
                if len(final_keywords) >= top_n:
                    break

            return final_keywords
        except Exception as e:
            logger.warning(f"Keyword extraction failed: {e}")
            return []
