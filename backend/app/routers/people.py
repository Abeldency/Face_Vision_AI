from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from typing import List
import os
import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.person import Person
from app.models.face_image import FaceImage
from app.models.embedding import Embedding
from app.schemas.person import PersonCreate, PersonResponse
from app.schemas.face_image import FaceImageResponse
from app.services import face_service
from loguru import logger

router = APIRouter()


@router.post("/", response_model=PersonResponse, status_code=status.HTTP_201_CREATED)
async def create_person(
    person_in: PersonCreate,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
):
    """Enroll a new named person (no photos yet)."""
    result = await db.execute(
        text("SELECT id FROM person WHERE name=:name"), {"name": person_in.name}
    )
    if result.fetchone():
        raise HTTPException(status_code=400, detail="Person with this name already exists")
    new_person = Person(name=person_in.name)
    db.add(new_person)
    await db.commit()
    await db.refresh(new_person)
    return PersonResponse(
        id=new_person.id,
        name=new_person.name,
        created_at=str(new_person.created_at) if new_person.created_at else None,
        updated_at=str(new_person.updated_at) if new_person.updated_at else None,
        image_count=0,
        embedding_count=0,
    )


@router.get("/", response_model=List[PersonResponse])
async def list_people(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
):
    """List all enrolled persons with image & embedding counts."""
    result = await db.execute(
        text("SELECT * FROM person ORDER BY id LIMIT :limit OFFSET :skip"),
        {"skip": skip, "limit": limit},
    )
    persons = result.fetchall()
    response = []
    for row in persons:
        p_dict = row._asdict()
        person_id = p_dict["id"]
        img_result = await db.execute(
            text("SELECT COUNT(*) FROM face_image WHERE person_id=:pid"), {"pid": person_id}
        )
        emb_result = await db.execute(
            text("SELECT COUNT(*) FROM embedding WHERE person_id=:pid"), {"pid": person_id}
        )
        response.append(
            PersonResponse(
                id=p_dict["id"],
                name=p_dict["name"],
                created_at=str(p_dict["created_at"]) if p_dict.get("created_at") else None,
                updated_at=str(p_dict["updated_at"]) if p_dict.get("updated_at") else None,
                image_count=img_result.scalar() or 0,
                embedding_count=emb_result.scalar() or 0,
            )
        )
    return response


@router.get("/{person_id}", response_model=PersonResponse)
async def get_person(
    person_id: int,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
):
    """Get a single person by ID."""
    result = await db.execute(text("SELECT * FROM person WHERE id=:id"), {"id": person_id})
    row = result.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Person not found")
    p_dict = row._asdict()
    img_result = await db.execute(
        text("SELECT COUNT(*) FROM face_image WHERE person_id=:pid"), {"pid": person_id}
    )
    emb_result = await db.execute(
        text("SELECT COUNT(*) FROM embedding WHERE person_id=:pid"), {"pid": person_id}
    )
    return PersonResponse(
        id=p_dict["id"],
        name=p_dict["name"],
        created_at=str(p_dict["created_at"]) if p_dict.get("created_at") else None,
        updated_at=str(p_dict["updated_at"]) if p_dict.get("updated_at") else None,
        image_count=img_result.scalar() or 0,
        embedding_count=emb_result.scalar() or 0,
    )


@router.delete("/{person_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_person(
    person_id: int,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
):
    """Delete a person and all associated images / embeddings (CASCADE)."""
    result = await db.execute(text("SELECT * FROM person WHERE id=:id"), {"id": person_id})
    if not result.fetchone():
        raise HTTPException(status_code=404, detail="Person not found")
    await db.execute(text("DELETE FROM person WHERE id=:id"), {"id": person_id})
    await db.commit()
    return None


@router.post("/{person_id}/photos", response_model=List[FaceImageResponse])
async def upload_photos(
    person_id: int,
    files: List[UploadFile] = File(...),
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
):
    """
    Upload one or more face photos for a person.
    Each photo is saved to disk, and any detected face embeddings are stored
    in the database so the person can be recognised later.
    """
    # Verify person exists
    result = await db.execute(text("SELECT * FROM person WHERE id=:id"), {"id": person_id})
    person_row = result.fetchone()
    if not person_row:
        raise HTTPException(status_code=404, detail="Person not found")

    saved_images: List[FaceImageResponse] = []
    base_dir = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "../../../../data/people")
    )
    person_dir = os.path.join(base_dir, str(person_id))
    os.makedirs(person_dir, exist_ok=True)

    for upload in files:
        contents = await upload.read()
        if not contents:
            logger.warning(f"Skipping empty file upload for person {person_id}")
            continue

        safe_filename = upload.filename or "photo.jpg"
        filename = f"{uuid.uuid4().hex}_{safe_filename}"
        file_path = os.path.join(person_dir, filename)

        # Persist the image to disk
        with open(file_path, "wb") as f:
            f.write(contents)

        # Extract face embeddings from the uploaded image
        embeddings = face_service.extract_embeddings(contents)
        embedding_count = len(embeddings)

        # quality_score: 1.0 if exactly one face found, 0.5 for multiple, 0.0 for none
        if embedding_count == 1:
            quality_score = 1.0
        elif embedding_count > 1:
            quality_score = 0.5
        else:
            quality_score = 0.0

        if embedding_count == 0:
            logger.warning(
                f"No face detected in uploaded photo '{safe_filename}' for person {person_id}. "
                "Image saved but no embeddings generated."
            )

        # Create face image DB record
        face_img = FaceImage(
            person_id=person_id,
            file_path=file_path,
            quality_score=quality_score,
        )
        db.add(face_img)
        await db.flush()  # get assigned id

        # Store each embedding vector
        for emb_array in embeddings:
            emb_record = Embedding(
                person_id=person_id,
                vector=emb_array.tolist(),
            )
            db.add(emb_record)

        saved_images.append(
            FaceImageResponse(
                id=face_img.id,
                file_path=file_path,
                quality_score=quality_score,
                uploaded_at=str(face_img.created_at) if face_img.created_at else None,
            )
        )

        logger.info(
            f"Person {person_id}: saved photo '{filename}', "
            f"extracted {embedding_count} embedding(s)."
        )

    if not saved_images:
        raise HTTPException(status_code=400, detail="No valid image files were uploaded.")

    await db.commit()
    return saved_images
