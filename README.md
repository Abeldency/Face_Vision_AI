# FaceVision AI 🎯

> A production-ready **face recognition platform** built with FastAPI, React, FAISS, RetinaFace, and InsightFace.

![License](https://img.shields.io/badge/license-MIT-blue)
![Python](https://img.shields.io/badge/python-3.11+-green)
![React](https://img.shields.io/badge/react-18-61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688)

---

## 📖 Overview

FaceVision AI is a full-stack, real-time face recognition system that lets you:

- **Enroll people** by uploading one or more reference photos
- **Recognize faces** in uploaded images with similarity scores
- **View recognition history** with timestamped event logs
- **Authenticate** via JWT-secured login
- **Scale** with FAISS-powered vector similarity search

### Architecture

```
React (Vite) ──REST/WS──▶ FastAPI ──▶ SQLite / PostgreSQL
                                  ├──▶ FAISS Index (embeddings)
                                  └──▶ RetinaFace + InsightFace (face pipeline)
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, TypeScript, Vite, MUI (Material UI) |
| **Backend** | Python 3.11+, FastAPI, SQLAlchemy (async), Uvicorn |
| **Face AI** | RetinaFace (detection), InsightFace (embeddings) |
| **Search** | FAISS (vector similarity, cosine distance) |
| **Auth** | JWT (python-jose + bcrypt) |
| **Database** | SQLite (dev) / PostgreSQL (prod via Docker) |
| **Containerization** | Docker + Docker Compose |

---

## 🚀 Quick Start

### Option A — Docker Compose (Recommended)

```bash
# 1. Clone the repo
git clone https://github.com/Abeldency/FaceVisionAI.git
cd FaceVisionAI

# 2. Copy and configure environment variables
cp .env.example .env

# 3. Build and run everything
docker compose up -d --build
```

- **UI**: http://localhost:3000
- **API Docs (Swagger)**: http://localhost:8000/docs

---

### Option B — Local Development

#### Backend

```bash
cd backend

# Create a virtual environment and install dependencies
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux

pip install -e .

# Start the API server
uvicorn app.main:app --reload --port 8000
```

#### Frontend

```bash
cd frontend

npm install
npm run dev
```

The app will be available at **http://localhost:5173**

---

## 📁 Project Structure

```
FaceVisionAI/
├── backend/
│   ├── app/
│   │   ├── core/          # Config, DB engine, security (JWT)
│   │   ├── models/        # SQLAlchemy ORM models
│   │   ├── schemas/       # Pydantic request/response schemas
│   │   ├── routers/       # API route handlers (auth, people, recognition, history)
│   │   ├── services/      # Face pipeline & FAISS index service
│   │   └── main.py        # FastAPI app factory
│   ├── requirements.txt
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── context/       # React context (Auth)
│   │   ├── pages/         # Page-level components
│   │   ├── App.tsx        # Root component & routing
│   │   └── theme.ts       # MUI theme configuration
│   ├── index.html
│   └── vite.config.ts
├── docker/                # Docker Compose & Nginx config
├── data/                  # FAISS index & model weights (git-ignored)
├── .env.example
└── README.md
```

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description |
|----------|-------------|
| `POSTGRES_USER` | PostgreSQL username |
| `POSTGRES_PASSWORD` | PostgreSQL password |
| `POSTGRES_DB` | Database name |
| `DATABASE_URL` | Full async DB connection string |
| `SECRET_KEY` | JWT signing secret (auto-generated in dev if unset) |

---

## 📡 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/auth/login` | Obtain JWT token |
| `GET` | `/people` | List enrolled people |
| `POST` | `/people` | Enroll a new person |
| `POST` | `/people/{id}/images` | Upload face images for a person |
| `POST` | `/recognize` | Run face recognition on an image |
| `GET` | `/history` | Fetch recognition event history |
| `GET` | `/health` | Service health check |

Full interactive docs at `/docs` (Swagger UI).

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

---

## 📄 License

[MIT](LICENSE)
