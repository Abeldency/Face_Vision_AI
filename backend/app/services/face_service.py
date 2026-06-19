"""
Face detection & recognition service using InsightFace (ArcFace + RetinaFace).
Initialises lazily on first use and falls back gracefully if the model cannot
be loaded (e.g., first run before models are downloaded or on resource-limited
machines).
"""
from __future__ import annotations

import io
import os
from typing import List, Optional, Tuple

import cv2
import numpy as np
from loguru import logger

# ---------------------------------------------------------------------------
# Lazy singleton
# ---------------------------------------------------------------------------
_face_app = None
_initialized: bool = False
_init_error: Optional[str] = None


def _get_app():
    """Return the InsightFace FaceAnalysis app, initialising it on first call."""
    global _face_app, _initialized, _init_error
    if _initialized:
        return _face_app
    _initialized = True
    try:
        from insightface.app import FaceAnalysis  # type: ignore

        app = FaceAnalysis(
            name="buffalo_l",
            providers=["CUDAExecutionProvider", "CPUExecutionProvider"],
        )
        app.prepare(ctx_id=0, det_size=(640, 640))
        _face_app = app
        logger.info("✅ InsightFace (buffalo_l) initialized successfully.")
    except Exception as exc:
        _init_error = str(exc)
        logger.warning(
            f"⚠️  InsightFace not available – face recognition disabled. Error: {exc}"
        )
        _face_app = None
    return _face_app


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def is_available() -> bool:
    """Return True if the InsightFace model is loaded and ready."""
    return _get_app() is not None


def extract_embeddings(image_bytes: bytes) -> List[np.ndarray]:
    """
    Extract 512-dim ArcFace embeddings from raw image bytes.

    Parameters
    ----------
    image_bytes : bytes
        Raw bytes of the image (JPEG / PNG / …).

    Returns
    -------
    list of np.ndarray
        One 512-dim float32 array per detected face.
        Returns an empty list if no faces are detected or the service is
        unavailable.
    """
    app = _get_app()
    if app is None:
        return []
    try:
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            logger.warning("extract_embeddings: failed to decode image bytes.")
            return []
        faces = app.get(img)
        embeddings: List[np.ndarray] = []
        for face in faces:
            if face.embedding is not None:
                embeddings.append(face.embedding.astype(np.float32))
        logger.debug(f"extract_embeddings: detected {len(faces)} face(s), extracted {len(embeddings)} embedding(s).")
        return embeddings
    except Exception as exc:
        logger.error(f"extract_embeddings error: {exc}")
        return []


def recognize_faces(
    image_bytes: bytes,
    enrolled: List[Tuple[int, str, List[float]]],
    threshold: float = 0.40,
) -> List[dict]:
    """
    Detect faces in *image_bytes* and match each against *enrolled* embeddings.

    Parameters
    ----------
    image_bytes : bytes
        Raw bytes of the query image.
    enrolled : list of (person_id, person_name, embedding_vector)
        All enrolled face embeddings from the database.
    threshold : float
        Cosine similarity threshold for a positive match (0–1).

    Returns
    -------
    list of dict
        Each dict has keys: ``name``, ``person_id``, ``confidence``, ``bbox``.
        ``name`` and ``person_id`` are None when no match exceeds *threshold*.
    """
    app = _get_app()
    if app is None:
        logger.warning("recognize_faces: InsightFace not available.")
        return []

    if not enrolled:
        logger.info("recognize_faces: no enrolled embeddings to match against.")
        return []

    try:
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            logger.warning("recognize_faces: failed to decode query image.")
            return []

        faces = app.get(img)
        results: List[dict] = []

        # Pre-normalise all enrolled embeddings once
        enrolled_normalised: List[Tuple[int, str, np.ndarray]] = []
        for pid, pname, vec in enrolled:
            arr = np.array(vec, dtype=np.float32)
            norm = np.linalg.norm(arr)
            if norm > 0:
                arr = arr / norm
            enrolled_normalised.append((pid, pname, arr))

        for face in faces:
            if face.embedding is None:
                continue

            query = face.embedding.astype(np.float32)
            q_norm = np.linalg.norm(query)
            if q_norm > 0:
                query = query / q_norm

            best_pid: Optional[int] = None
            best_name: Optional[str] = None
            best_score: float = -1.0

            for pid, pname, db_emb in enrolled_normalised:
                score = float(np.dot(query, db_emb))
                if score > best_score:
                    best_score = score
                    best_pid = pid
                    best_name = pname

            bbox = face.bbox.tolist() if face.bbox is not None else []

            results.append(
                {
                    "person_id": best_pid if best_score >= threshold else None,
                    "name": best_name if best_score >= threshold else None,
                    "confidence": round(float(best_score), 4),
                    "bbox": [int(x) for x in bbox],
                }
            )

        logger.info(
            f"recognize_faces: detected {len(faces)} face(s), "
            f"{sum(1 for r in results if r['name'])} matched."
        )
        return results

    except Exception as exc:
        logger.error(f"recognize_faces error: {exc}")
        return []
