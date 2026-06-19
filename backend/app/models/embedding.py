from sqlalchemy import Column, Integer, Float, ForeignKey, DateTime, func, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class Embedding(Base):
    __tablename__ = "embedding"

    id = Column(Integer, primary_key=True, index=True)
    person_id = Column(Integer, ForeignKey("person.id", ondelete="CASCADE"), nullable=False, index=True)
    vector = Column(JSON, nullable=False)  # Store as JSON list of floats (FAISS will handle conversion)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    person = relationship("Person", back_populates="embeddings")

    def to_list(self) -> list[float]:
        """Return the embedding as a plain Python list (useful for FAISS)."""
        # Assuming the ORM stores the vector as a JSON‑serializable list.
        return list(self.vector) if isinstance(self.vector, (list, tuple)) else []
