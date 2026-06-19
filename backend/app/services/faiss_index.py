import os
import numpy as np
import faiss
from typing import List, Tuple, Optional
from pathlib import Path

INDEX_FILE = Path(__file__).resolve().parents[2] / "faiss_index.bin"

class FaissIndex:
    """Wrapper around a FAISS index for 512‑dimensional face embeddings.
    Provides add, search, and persistence capabilities.
    """

    def __init__(self, dim: int = 512, index_path: Optional[Path] = None):
        self.dim = dim
        self.index_path = index_path or INDEX_FILE
        self.index = self._load_or_create()

    def _load_or_create(self) -> faiss.IndexFlatIP:
        """Load an existing index from disk or create a new one.
        Uses inner‑product (IP) distance – compatible with cosine similarity
        after normalising vectors.
        """
        if self.index_path.exists():
            index = faiss.read_index(str(self.index_path))
        else:
            index = faiss.IndexFlatIP(self.dim)
        return index

    def add_embeddings(self, vectors: np.ndarray) -> None:
        """Add a batch of embeddings to the index.
        Vectors are expected to be (N, dim) and will be L2‑normalised
        so that inner‑product equals cosine similarity.
        """
        if vectors.ndim != 2 or vectors.shape[1] != self.dim:
            raise ValueError(f"Embeddings must be of shape (N, {self.dim})")
        # Normalise to unit length
        faiss.normalize_L2(vectors)
        self.index.add(vectors.astype(np.float32))

    def search(self, query: np.ndarray, k: int = 5) -> Tuple[np.ndarray, np.ndarray]:
        """Return the top‑k nearest neighbor indices and similarity scores.
        `query` can be a single vector (1‑d) or a batch (N, dim).
        """
        if query.ndim == 1:
            query = query.reshape(1, -1)
        faiss.normalize_L2(query)
        distances, indices = self.index.search(query.astype(np.float32), k)
        return distances, indices

    def save(self) -> None:
        """Persist the FAISS index to disk."""
        os.makedirs(self.index_path.parent, exist_ok=True)
        faiss.write_index(self.index, str(self.index_path))

    def reset(self) -> None:
        """Clear all vectors from the index (useful for testing)."""
        self.index.reset()

# Global singleton for FastAPI dependency injection
faiss_index = FaissIndex()
