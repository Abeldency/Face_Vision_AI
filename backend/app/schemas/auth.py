from pydantic import BaseModel, Field
from typing import Optional

class Token(BaseModel):
    """Access token returned after successful authentication."""
    access_token: str = Field(..., description="JWT access token")
    token_type: str = Field(default="bearer", description="Token type, usually 'bearer'")

class TokenData(BaseModel):
    """Payload extracted from the JWT. Used for dependency injection."""
    username: Optional[str] = None
    is_admin: Optional[bool] = False

class UserCreate(BaseModel):
    """Schema for user registration."""
    username: str = Field(..., min_length=3, max_length=30)
    password: str = Field(..., min_length=6)
    is_admin: bool = Field(default=False, description="Set true for admin accounts")

class UserRead(BaseModel):
    """Public representation of a user (no password)."""
    id: int
    username: str
    is_admin: bool

class UserLogin(BaseModel):
    """Schema for login payload."""
    username: str
    password: str
