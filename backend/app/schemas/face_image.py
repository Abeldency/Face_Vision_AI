from typing import Optional
from pydantic import BaseModel, Field, ConfigDict

class FaceImageBase(BaseModel):
    file_path: str = Field(..., description="Relative path to the stored image file")
    quality_score: float = Field(..., ge=0.0, le=1.0, description="Quality score between 0 and 1")

class FaceImageCreate(FaceImageBase):
    person_id: int = Field(..., description="ID of the Person this image belongs to")

class FaceImageResponse(FaceImageBase):
    id: int
    uploaded_at: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class FaceImageRead(FaceImageResponse):
    pass

