from sqlalchemy import Column, Integer, String, DateTime, func
from sqlalchemy.orm import relationship
from app.core.database import Base

class Person(Base):
    __tablename__ = "person"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, unique=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # One‑to‑many relationships
    images = relationship("FaceImage", back_populates="person", cascade="all, delete-orphan")
    embeddings = relationship("Embedding", back_populates="person", cascade="all, delete-orphan")
