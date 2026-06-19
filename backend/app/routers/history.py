from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from typing import List

from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.event import RecognitionEvent
from app.schemas.event import RecognitionEventCreate, RecognitionEventRead

router = APIRouter()

@router.get("/", response_model=List[RecognitionEventRead])
async def list_events(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user)
):
    result = await db.execute(
        text("SELECT * FROM recognition_event ORDER BY id DESC LIMIT :limit OFFSET :skip"),
        {"limit": limit, "skip": skip}
    )
    rows = result.fetchall()
    events = []
    for row in rows:
        row_dict = row._asdict()
        events.append(RecognitionEventRead(**row_dict))
    return events

@router.post("/", response_model=RecognitionEventRead, status_code=status.HTTP_201_CREATED)
async def create_event(
    event_in: RecognitionEventCreate,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user)
):
    new_event = RecognitionEvent(
        person_id=event_in.person_id,
        source_type=event_in.source_type,
        source_path=event_in.source_path,
        confidence=event_in.confidence,
        event_metadata=event_in.event_metadata
    )
    db.add(new_event)
    await db.commit()
    await db.refresh(new_event)
    return new_event

@router.get("/{event_id}", response_model=RecognitionEventRead)
async def get_event(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user)
):
    result = await db.execute(
        text("SELECT * FROM recognition_event WHERE id = :id"),
        {"id": event_id}
    )
    row = result.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Event not found")
    return RecognitionEventRead(**row._asdict())

@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user)
):
    result = await db.execute(
        text("SELECT id FROM recognition_event WHERE id = :id"),
        {"id": event_id}
    )
    if not result.fetchone():
        raise HTTPException(status_code=404, detail="Event not found")
    await db.execute(
        text("DELETE FROM recognition_event WHERE id = :id"),
        {"id": event_id}
    )
    await db.commit()
    return None
