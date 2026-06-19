from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict

class PersonBase(BaseModel):
    name: str = Field(..., description="Full name of the person to register")

class PersonCreate(PersonBase):
    pass

class PersonResponse(PersonBase):
    id: int
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    image_count: int = 0
    embedding_count: int = 0

    model_config = ConfigDict(from_attributes=True)

class PersonRead(PersonResponse):
    pass

class PersonUpdate(BaseModel):
    name: Optional[str] = None

