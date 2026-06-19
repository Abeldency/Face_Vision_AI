from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import engine, Base
from app.routers import auth, people, recognition, history


def create_app() -> FastAPI:
    app = FastAPI(
        title="FaceVision AI Backend",
        description="Async FastAPI service for face enrollment & recognition",
        version="0.1.0",
        openapi_url="/openapi.json",
        docs_url="/docs",
        # NOTE: redirect_slashes=False has been removed.
        # With it set to False, a trailing slash on a URL that doesn't have
        # one in the route definition causes a 404 instead of a redirect.
        # Removing it restores FastAPI's default behaviour (auto-redirect).
    )

    # ---------------------------------------------------------------------------
    # CORS – allow the Vite dev server and any other origin in development.
    # In production, replace ["*"] with the exact frontend origin(s).
    # NOTE: allow_credentials=True with allow_origins=["*"] is rejected by the
    # CORS spec; Starlette handles it by reflecting the request Origin instead
    # of returning "*", which keeps things working in practice.
    # ---------------------------------------------------------------------------
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
    )

    # Register routers
    app.include_router(auth.router, prefix="/auth", tags=["auth"])
    app.include_router(people.router, prefix="/people", tags=["people"])
    app.include_router(recognition.router, prefix="/recognize", tags=["recognition"])
    app.include_router(history.router, prefix="/history", tags=["history"])

    @app.on_event("startup")
    async def startup():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

    @app.get("/health", tags=["meta"])
    async def health_check():
        from app.services import face_service
        return {
            "status": "ok",
            "face_recognition": "available" if face_service.is_available() else "unavailable (models not downloaded)",
        }

    return app


app = create_app()
