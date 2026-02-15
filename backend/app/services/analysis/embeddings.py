"""
Embedding generator using sentence-transformers + sklearn cosine similarity.
"""

from typing import Optional
import numpy as np
from loguru import logger


# Global cache for the model to prevent reloading from disk on every request
_GLOBAL_MODEL_CACHE = {}

class EmbeddingService:
    """Generate and manage text embeddings with sklearn for similarity search."""

    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        self.model_name = model_name
        self._embeddings: Optional[np.ndarray] = None
        self._texts: list[str] = []

    @property
    def model(self):
        """Lazy-load the sentence transformer model (cached globally)."""
        if self.model_name not in _GLOBAL_MODEL_CACHE:
            from sentence_transformers import SentenceTransformer
            logger.info(f"Loading embedding model: {self.model_name} (First time only)")
            _GLOBAL_MODEL_CACHE[self.model_name] = SentenceTransformer(self.model_name)
            logger.info("✅ Embedding model loaded")
        
        return _GLOBAL_MODEL_CACHE[self.model_name]

    def encode(self, texts: list[str], batch_size: int = 64, show_progress: bool = True) -> np.ndarray:
        """
        Generate embeddings for a list of texts.

        Args:
            texts: List of text strings (abstracts, descriptions)
            batch_size: Encoding batch size
            show_progress: Show progress bar

        Returns:
            numpy array of shape (len(texts), embedding_dim)
        """
        logger.info(f"Encoding {len(texts)} texts...")
        embeddings = self.model.encode(
            texts,
            batch_size=batch_size,
            show_progress_bar=show_progress,
            convert_to_numpy=True,
            normalize_embeddings=True,
        )
        logger.info(f"✅ Generated embeddings: shape {embeddings.shape}")
        return embeddings

    def build_index(self, embeddings: np.ndarray, texts: Optional[list[str]] = None):
        """
        Store embeddings for similarity search (replaces FAISS).

        Args:
            embeddings: numpy array of embeddings  
            texts: Optional original texts (for retrieval)
        """
        self._embeddings = embeddings.astype(np.float32)
        if texts:
            self._texts = texts
        logger.info(f"✅ Embedding index built with {len(self._embeddings)} vectors")

    def search(self, query_text: str, top_k: int = 10) -> list[dict]:
        """
        Search for similar texts using cosine similarity.

        Args:
            query_text: Query string
            top_k: Number of results

        Returns:
            List of {index, score, text} dicts
        """
        if self._embeddings is None:
            raise ValueError("Index not built. Call build_index() first.")

        query_embedding = self.encode([query_text], show_progress=False)
        # Cosine similarity (embeddings are already normalized)
        scores = np.dot(self._embeddings, query_embedding.T).flatten()
        top_indices = np.argsort(scores)[-top_k:][::-1]

        results = []
        for idx in top_indices:
            result = {"index": int(idx), "score": float(scores[idx])}
            if self._texts and idx < len(self._texts):
                result["text"] = self._texts[idx]
            results.append(result)

        return results
