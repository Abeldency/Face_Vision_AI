from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status, WebSocket, WebSocketDisconnect
from typing import List, Dict, Any, Optional
import json

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.event import RecognitionEvent
from app.services import face_service
from loguru import logger

router = APIRouter()


# ---------------------------------------------------------------------------
# Helper: load all enrolled embeddings from DB
# ---------------------------------------------------------------------------
async def _load_enrolled(db: AsyncSession):
    """
    Return all enrolled (person_id, person_name, vector) tuples from the DB.
    """
    result = await db.execute(
        text(
            "SELECT e.person_id, p.name, e.vector "
            "FROM embedding e "
            "JOIN person p ON e.person_id = p.id"
        )
    )
    rows = result.fetchall()
    enrolled = []
    for row in rows:
        pid, pname, vec = row[0], row[1], row[2]
        # Handle case where vector might be a raw JSON string
        if isinstance(vec, str):
            try:
                vec = json.loads(vec)
            except (ValueError, TypeError):
                logger.warning(f"Failed to parse vector string for person {pid}")
                continue
        
        if isinstance(vec, list) and len(vec) > 0:
            enrolled.append((pid, pname, vec))
    return enrolled


async def _save_event(db: AsyncSession, person_id: Optional[int], source_type: str,
                      confidence: float, source_path: Optional[str] = None):
    """Persist a recognition event to history."""
    try:
        event = RecognitionEvent(
            person_id=person_id,
            source_type=source_type,
            source_path=source_path,
            confidence=confidence,
        )
        db.add(event)
        await db.commit()
    except Exception as exc:
        logger.warning(f"Failed to save recognition event: {exc}")


# ---------------------------------------------------------------------------
# POST /image  – recognise faces in a static image
# ---------------------------------------------------------------------------
@router.post("/image", status_code=status.HTTP_200_OK)
async def recognize_image_endpoint(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
) -> List[Dict[str, Any]]:
    """
    Accept an image file, detect faces, match each face against enrolled
    embeddings and return a list of ``{name, person_id, confidence, bbox}``.
    """
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    enrolled = await _load_enrolled(db)

    if not enrolled:
        results = face_service.extract_embeddings(image_bytes)
        return [
            {
                "name": None,
                "person_id": None,
                "confidence": 0.0,
                "bbox": [],
                "message": "No enrolled people in the database yet.",
            }
        ] if results else []

    try:
        results = face_service.recognize_faces(image_bytes, enrolled, threshold=0.3)
    except Exception as exc:
        logger.error(f"Error during face recognition: {exc}")
        raise HTTPException(status_code=500, detail="Recognition service failure.")

    if not results:
        logger.info("recognize_image_endpoint: no faces detected or service unavailable.")
        return []

    for res in results:
        await _save_event(
            db,
            person_id=res.get("person_id"),
            source_type="image",
            confidence=res.get("confidence", 0.0),
            source_path=file.filename,
        )

    return results


# ---------------------------------------------------------------------------
# POST /video  – async video job (stub, real processing is future work)
# ---------------------------------------------------------------------------
@router.post("/video", status_code=status.HTTP_202_ACCEPTED)
async def recognize_video_endpoint(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
) -> Dict[str, Any]:
    """Accept a video file and queue it for asynchronous processing."""
    import uuid
    job_id = uuid.uuid4().hex
    logger.info(f"Video job queued: {job_id}")
    return {"job_id": job_id, "status": "queued"}


@router.get("/video/{job_id}", status_code=status.HTTP_200_OK)
async def get_video_result(
    job_id: str,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
):
    raise HTTPException(status_code=404, detail="Job not found or not completed yet.")


# ---------------------------------------------------------------------------
# POST /search  – single-face image search (best match)
# ---------------------------------------------------------------------------
@router.post("/search", status_code=status.HTTP_200_OK)
async def face_search_endpoint(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _: object = Depends(get_current_active_user),
) -> Dict[str, Any]:
    """Upload a face image and return the single best matching person."""
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    enrolled = await _load_enrolled(db)
    if not enrolled:
        return {"match": None, "confidence": 0.0, "message": "No enrolled people."}

    try:
        results = face_service.recognize_faces(image_bytes, enrolled, threshold=0.3)
    except Exception as exc:
        logger.error(f"Error during search recognition: {exc}")
        raise HTTPException(status_code=500, detail="Recognition service failure.")

    if not results:
        return {"match": None, "confidence": 0.0}

    best = max(results, key=lambda r: r["confidence"])
    return {
        "match": best.get("name"),
        "person_id": best.get("person_id"),
        "confidence": best.get("confidence", 0.0),
        "bbox": best.get("bbox", []),
    }


# ---------------------------------------------------------------------------
# WS /ws/live  – real-time webcam recognition
# ---------------------------------------------------------------------------
@router.websocket("/ws/live")
async def websocket_live_recognition(websocket: WebSocket):
    """
    WebSocket endpoint for real-time webcam recognition.
    The client sends base64-encoded JPEG frames; the server replies with
    ``{results: [{name, person_id, confidence, bbox}, …]}``.
    """
    await websocket.accept()
    
    from app.core.database import async_session
    try:
        async with async_session() as db:
            enrolled = await _load_enrolled(db)
    except Exception as exc:
        logger.error(f"Failed to load enrolled list on WebSocket connection: {exc}")
        enrolled = []

    frame_count = 0
    try:
        while True:
            data = await websocket.receive_text()
            frame_count += 1

            if frame_count % 50 == 0:
                try:
                    async with async_session() as db:
                        enrolled = await _load_enrolled(db)
                except Exception as exc:
                    logger.warning(f"Failed to refresh enrolled list in WebSocket: {exc}")

            import base64
            try:
                image_bytes = base64.b64decode(data)
            except Exception:
                await websocket.send_json({"results": [], "error": "Invalid base64 data."})
                continue

            try:
                results = face_service.recognize_faces(image_bytes, enrolled, threshold=0.5)
            except Exception as exc:
                logger.error(f"Error in live recognition: {exc}")
                results = []
            
            await websocket.send_json({"results": results})

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected from live stream.")
