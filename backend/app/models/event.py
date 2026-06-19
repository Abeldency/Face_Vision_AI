from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base

class RecognitionEvent(Base):
    __tablename__ = "recognition_event"

    id = Column(Integer, primary_key=True, index=True)
    person_id = Column(Integer, ForeignKey("person.id", ondelete="SET NULL"), nullable=True)
    source_type = Column(String, nullable=False)  # e.g., "image", "video", "webcam"
    source_path = Column(String, nullable=True)  # filename or stream identifier
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    confidence = Column(Float, nullable=False, default=0.0)
    # Optional extra info (e.g., frame number for video)
    event_metadata = Column(String, nullable=True)

    person = relationship("Person", backref="recognition_events")
