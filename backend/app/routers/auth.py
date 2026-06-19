from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from datetime import timedelta

from app.core.database import get_db
from app.core.security import get_password_hash, verify_password, create_access_token
from app.models.user import User
from app.schemas.auth import UserCreate, UserRead, Token

router = APIRouter()

@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def register_user(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    # Check if username already exists
    result = await db.execute(text("SELECT id FROM user WHERE username=:username"), {"username": user_in.username})
    if result.fetchone():
        raise HTTPException(status_code=400, detail="Username already taken")
    # Create user
    hashed_pw = get_password_hash(user_in.password)
    new_user = User(
        username=user_in.username,
        hashed_password=hashed_pw,
        is_active=True,
        is_admin=user_in.is_admin,
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return UserRead(id=new_user.id, username=new_user.username, is_admin=new_user.is_admin)

@router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    # Fetch user
    result = await db.execute(text("SELECT * FROM user WHERE username=:username"), {"username": form_data.username})
    user_row = result.fetchone()
    if not user_row:
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    user = User(**user_row._asdict())
    if not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    access_token_expires = timedelta(minutes=60 * 24)  # 1 day
    access_token = create_access_token(data={"sub": user.username, "is_admin": user.is_admin}, expires_delta=access_token_expires)
    return Token(access_token=access_token, token_type="bearer")

