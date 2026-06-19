FROM python:3.11-slim

# Install system dependencies needed for building C/C++ extensions (insightface) and image/video operations
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    cmake \
    libglib2.0-0 \
    libgl1-mesa-glx \
    g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Pre-install CPU versions of torch and torchvision to save space/time and download size
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu

# Copy pyproject.toml
COPY pyproject.toml .

# Install dependencies. We explicitly install opencv-python-headless to prevent dependency on X11 graphics libs in Docker
RUN pip install --no-cache-dir opencv-python-headless && \
    pip install --no-cache-dir fastapi uvicorn sqlalchemy alembic pydantic python-jose bcrypt retinaface-pytorch insightface faiss-cpu loguru python-multipart

# Copy backend source
COPY . .

# Expose FastAPI default port
EXPOSE 8000

# Start command
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
