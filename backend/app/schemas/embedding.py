from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict

class EmbeddingRead(BaseModel):
    id: int
    person_id: int
    vector: List[float] = Field(..., description="512‑dimensional embedding vector")
    created_at: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
