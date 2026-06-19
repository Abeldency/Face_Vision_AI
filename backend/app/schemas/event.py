from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional

class RecognitionEventBase(BaseModel):
    person_id: Optional[int] = Field(None, description="ID of the recognized person, or null if unknown")
    source_type: str = Field(..., description="Source type, e.g., 'image', 'video', 'webcam'")
    source_path: Optional[str] = Field(None, description="Path or identifier of the source frame/video")
    confidence: float = Field(..., description="Recognition confidence score")
    event_metadata: Optional[str] = Field(None, description="Optional metadata or frame numbers")

class RecognitionEventCreate(RecognitionEventBase):
    pass

class RecognitionEventRead(RecognitionEventBase):
    id: int
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)
